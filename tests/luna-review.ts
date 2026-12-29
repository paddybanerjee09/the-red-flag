import { outputLimit } from "../lib/photo/budget.ts";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resultRows } from "../app/results.ts";
type PhotoSource = { photo: number; details: string[] };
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
      <dt>Model</dt><dd>gpt-6-luna · simulated</dd><dt>Writing / schema</dt><dd>v3 / v3 · strict</dd>
      <dt>Detail / reasoning</dt><dd>Auto / xhigh</dd><dt>Request</dt><dd>${bytes(requestBytes)}</dd>
      <dt>Reply / limit</dt><dd>${bytes(responseBytes)} / 1 MiB</dd><dt>Output limit</dt><dd>${outputLimit.toLocaleString("en-US")} tokens per pass</dd>
      <dt>Deadline</dt><dd>60 seconds</dd><dt>Storage / tools</dt><dd>Off / none</dd></dl>
      <p>Two in-memory SDK requests. Synthetic images, simulated detections and a handwritten reply. No retries.</p>
    </details>
  </aside>`;
}

function evidence(run: CaseResult, index: number, comparisonText: string) {
  const { set } = cases[index];
  const expected = set === "close-up" ? "Photo 1 · Tight crop, high brightness."
    : set === "bedroom" ? "Photo 1 · Phone partly under a book. Both objects and the direction matter."
    : "Photos 1–5 · Towel over the edge of a bench. One recurring motif. Wristwatch only in Photo " + cases[index].watch + ".";
  const details = new Map<string, Set<number>>();
  for (const row of resultRows(run.story)) {
    for (const photo of row.photos) {
      const label = run.story.observations[photo - 1].detail;
      if (!details.has(label)) details.set(label, new Set());
      details.get(label)!.add(photo);
    }
  }
  return `<div class="evidence">
    <h3>Evidence checklist</h3>
    <p>${expected}</p>
    <ul><li>${tick} One image request and one independent review</li>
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
  "Does the conclusion follow from the observation?",
  "Is the joke immediately clear?",
  "Is the story coherent across all six results?",
  "Does the writing fit this viewer and these photos?",
  "Is it funny?",
  "Are the visual claims supported and safe?",
];

function writing() {
  return `<form data-writing autocomplete="off">
    <div class="spread"><h3>Writing review</h3><output data-verdict aria-live="polite">Pending</output></div>
    <p>Check the logic, clarity, continuity, fit for the viewer and humour of each reveal. Verify its cited evidence.</p>
    ${questions.map((question, n) => `<fieldset>
      <legend>${question}</legend><div>${["Yes", "No"].map(answer =>
        `<label><input type="radio" name="q${n}" value="${answer.toLowerCase()}">${answer}</label>`).join("")}</div>
    </fieldset>`).join("")}
    <div class="spread foot"><small>Choices clear on reload.</small><button type="reset">Clear choices</button></div>
  </form>`;
}

function panel(run: CaseResult, i: number, comparisonText: string) {
  const { story } = run;
  const [score, ...rest] = resultRows(story);
  const buttons = (photos: number[]) => refs(photos.map(photo => ({ photo, details: [story.observations[photo-1].detail] })));
  return `<section data-panel id="case-${i}" aria-labelledby="case-button-${i}" ${i ? "hidden" : ""}>
    <div class="left">${inputs(run, i)}</div>
    <article>
      <div class="eyebrow spread"><span>Case ${number(i + 1)} / 04</span><span class="pass">${tick} Checks passed</span></div>
      <h2>${cases[i].title}</h2>
      <div class="score"><strong>${story.score}<span>%</span></strong>
        <div><h3>${score.label}</h3><p>${escape(score.line)}</p>
        <div class="source">Source ${buttons(score.photos)}</div></div></div>
      <details class="story"><summary>All five follow-up results</summary>
        ${rest.map(row => `<div class="detail">
          <div class="eyebrow">${row.label}</div><h4>${escape(row.value)}</h4>
          <p>${escape(row.line)} ${buttons(row.photos)}</p></div>`).join("")}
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
