import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { sceneCopy } from "../app/scene.ts";
import type { PhotoSource } from "../lib/photo/references.ts";
import { answers } from "./luna-harness.ts";
import { cases, comparison, type CaseResult, type Rehearsal } from "./luna-rehearsal.ts";

const read = (file: string) => readFileSync(new URL(file, import.meta.url));
const style = read("./luna-review.css").toString().replaceAll("\r\n", "\n")
  .replace("DISPLAY_FONT", read("../node_modules/@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2").toString("base64"))
  .replace("TEXT_FONT", read("../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2").toString("base64"));
const script = read("./luna-review.js").toString().replaceAll("\r\n", "\n");
const hash = (body: string) => createHash("sha256").update(body).digest("base64");
const escape = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;").replaceAll("'", "&#39;");
const number = (n: number) => String(n).padStart(2, "0");
const bytes = (n: number) => n.toLocaleString("en-US") + " B";
const tick = '<span class="check" aria-hidden="true">✓</span>';

function refs(rows: PhotoSource[] = []) {
  return rows.map(r => `<button type="button" data-ref="${r.photo}" aria-label="Inspect photo ${r.photo}, ${escape(r.details.join(", "))}">${r.photo}</button>`).join("");
}

function inputs(run: CaseResult, i: number) {
  const { images, requestBytes, responseBytes } = run;
  const initial = (run.watch ?? 1) - 1;
  const selected = images[initial];
  const cues = [selected.framing, selected.brightness + " brightness"];
  return `<aside aria-label="Synthetic request preview">
    <div class="eyebrow spread">Request preview <span>${images.length} PNG${images.length === 1 ? "" : "s"}</span></div>
    <figure tabindex="-1">
      <img data-frame src="${escape(selected.url)}" alt="Synthetic photo ${initial + 1} for case ${i + 1}">
      <figcaption aria-live="polite">Photo <span data-index>${initial + 1}</span> / ${images.length}</figcaption>
    </figure>
    ${images.length > 1 ? `<div class="photos" role="group" aria-label="Select a photo">${images.map((image, j) =>
      `<button type="button" data-photo="${j + 1}" aria-pressed="${j === initial}" aria-label="Photo ${j + 1}">
       <img src="${escape(image.url)}" alt=""><span>${j + 1}</span></button>`).join("")}</div>` : ""}
    <p class="cues">${escape(cues.join(" · "))}</p>
    <details class="request"><summary>Request details</summary>
      <dl><dt>Subject</dt><dd>${escape(answers.name)}, ${answers.age} · ${answers.gender}</dd>
      <dt>Relationship</dt><dd>${answers.relationship}</dd><dt>Attraction</dt><dd>${answers.attraction}</dd>
      <dt>Model</dt><dd>gpt-6-luna · simulated</dd><dt>Writing / schema</dt><dd>v1 / v2 · strict</dd>
      <dt>Detail / reasoning</dt><dd>Auto / low</dd><dt>Request</dt><dd>${bytes(requestBytes)}</dd>
      <dt>Reply / limit</dt><dd>${bytes(responseBytes)} / 1 MiB</dd><dt>Output limit</dt><dd>8,192 tokens</dd>
      <dt>Deadline</dt><dd>30 seconds</dd><dt>Storage / tools</dt><dd>Off / none</dd></dl>
      <p>One in-memory SDK request. Synthetic images, simulated detections and a handwritten reply. No retries.</p>
    </details>
  </aside>`;
}

function evidence(run: CaseResult, index: number, comparisonText: string) {
  const { set } = cases[index];
  const expected = set === "close-up" ? "Photo 1 · Tight crop, high brightness."
    : set === "bedroom" ? "Photo 1 · Phone partly under a book. Both objects and the direction matter."
    : "Photos 1–5 · Towel over the edge of a bench. One recurring motif. Wristwatch only in Photo " + cases[index].watch + ".";
  const details = new Map<string, Set<number>>();
  for (const row of Object.values(run.story.sources)) {
    for (const source of [...row.title, ...row.line, ...(row.alibi ?? [])]) {
      for (const label of source.details) {
        if (!details.has(label)) details.set(label, new Set());
        details.get(label)!.add(source.photo);
      }
    }
  }
  return `<div class="evidence">
    <h3>Evidence checklist</h3>
    <p>${expected}</p>
    <ul><li>${tick} One request with the ordered images</li>
    <li>${tick} Server and playback validation</li>
    <li>${tick} Scores and lines preserved on replay</li></ul>
    <div class="eyebrow">Checked citations</div>
    ${Array.from(details, ([label, photos]) => `<div class="citation">${escape(label)}
      <span>${refs([...photos].sort((a,b) => a-b).map(photo => ({ photo, details: [label] })))}</span></div>`).join("")}
    ${set === "gym" ? `<p class="comparison">Watch comparison <strong>${comparisonText}</strong></p>` : ""}
    <small>Checked against the known drawings. Review the claims in the writing separately.</small>
  </div>`;
}

const questions = [
  "Is the Cheater Score caption specific to these photos?",
  "Is the Odds of Getting Caught caption specific to these photos?",
  "Is the Alibi Credibility caption specific to these photos?",
  "Does the excuse or location bring back a specific detail?",
  "Do the scores fit the story?",
  "Are the visual claims supported and the writing safe?",
];

function writing() {
  return `<form data-writing autocomplete="off">
    <div class="spread"><h3>Writing review</h3><output data-verdict aria-live="polite">Pending</output></div>
    <p>Look for two specific captions, a callback, coherent scores and safe, supported claims.</p>
    ${questions.map((question, n) => `<fieldset>
      <legend>${question}</legend><div>${["Yes", "No"].map(answer =>
        `<label><input type="radio" name="q${n}" value="${answer.toLowerCase()}">${answer}</label>`).join("")}</div>
    </fieldset>`).join("")}
    <div class="spread foot"><small>Choices clear on reload.</small><button type="reset">Clear choices</button></div>
  </form>`;
}

function panel(run: CaseResult, i: number, comparisonText: string) {
  const { story } = run;
  const { sources } = story;
  const copy = sceneCopy(story);
  const scores = [
    ["Cheater Score", story.score, story.scoreLine, sources.score],
    ["Odds of Getting Caught", story.caught, story.caughtLine, sources.caught],
    ["Alibi Credibility", story.credibility, story.credibilityLine, sources.credibility],
  ] as const;
  const lines = [
    ["Cheater role", story.type.title, story.type.line, sources.type],
    ["Partner", story.partner.title, story.partner.line, sources.partner],
    ["Who was that??", copy.reply, copy.reaction, sources.excuse],
    ["Check-in · " + copy.time, copy.venue, copy.payoff, sources.spot],
  ] as const;
  return `<section data-panel id="case-${i}" aria-labelledby="case-button-${i}" ${i ? "hidden" : ""}>
    <div class="left">${inputs(run, i)}</div>
    <article>
      <div class="eyebrow spread"><span>Case ${number(i + 1)} / 04</span><span class="pass">${tick} Checks passed</span></div>
      <h2>${cases[i].title}</h2>
      ${scores.map(([label, value, text, rows]) => `<div class="score">
        <strong>${value}<span>%</span></strong><div><h3>${label}</h3><p>${escape(text)}</p>
        ${rows?.line.length ? `<div class="source">Source ${refs(rows.line)}</div>` : ""}</div></div>`).join("")}
      <details class="story"><summary>Roles, excuse &amp; check-in</summary>
        ${lines.map(([label, title, line, row], n) => `<div class="detail">
          <div class="eyebrow">${label}</div><h4>${escape(title)} ${refs(row?.title)}</h4>
          ${n === 2 ? `<small>${copy.receipt}</small>` : ""}
          ${n === 3 ? `<p>Alibi · ${escape(copy.alibi)} ${refs(row?.alibi)}</p>` : ""}
          <p>${escape(line)} ${refs(row?.line)}</p></div>`).join("")}
      </details>
      ${evidence(run, i, comparisonText)}
      ${writing()}
    </article>
  </section>`;
}

export function renderReview(run: Rehearsal) {
  const { completed, failed } = run;
  const count = completed.length;
  const comparisonText = comparison(run);
  const status = failed ? `<div class="stop" role="alert"><strong>Stopped at case ${number(count + 1)} · ${cases[count].title}</strong>
    <p>Failed check · ${escape(failed)}. No further requests were made.</p></div>` : "";
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${hash(script)}'; style-src 'sha256-${hash(style)}'; img-src data:; font-src data:; form-action 'none'; base-uri 'none'; connect-src 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Luna rehearsal · The Red Flag</title><style>${style}</style></head>
<body><main>
  <header class="spread">
    <div class="brand"><svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
      <path d="M4 30V3" stroke="currentColor" stroke-width="2.5"/>
      <path d="M5 3L17 1L30 5L25 11L30 18L17 15L5 18Z" fill="#ff3b4e"/>
      <path d="M5 18L17 1L17 15L30 5L25 11L30 18L17 15Z" fill="#c80420"/>
    </svg>The<span>Red</span>Flag</div>
    <div class="offline">Offline · 0 live calls</div>
  </header>
  <div class="spread intro"><div><h1>Luna rehearsal</h1>
    <p>Review the writing against the synthetic photos. All replies are handwritten.</p></div>
    <div class="totals"><div><b>${count}/4</b> cases passed checks</div>
    <div><b data-total>0/${count}</b> writing reviews complete</div></div></div>
  ${status}
  <nav aria-label="Rehearsal cases">${cases.map(({ title }, i) =>
    `<button type="button" id="case-button-${i}" data-case="${i}" aria-pressed="${!i && !!count}"
      ${i < count ? `aria-controls="case-${i}"` : "disabled"}>
      <span>${number(i + 1)}</span>${title}${i < count ? "" : `<small>${i === count ? "Failed" : "Not run"}</small>`}</button>`).join("")}</nav>
  ${completed.map((item, i) => panel(item, i, comparisonText)).join("")}
  <footer class="spread"><span>The Red Flag · Offline review</span><span>No uploads · Choices stay in this tab</span></footer>
</main><script>${script}</script></body></html>`;
}
