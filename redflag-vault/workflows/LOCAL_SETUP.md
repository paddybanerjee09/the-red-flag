---
id: setup
date: 2026-12-25
status: active
tags: [workflow, setup, verification]
---

# Local environment and checks

## Context

Development runs locally with Node.js and npm.

## Decision

Use Node 22.18+ or 24 and the commands in [README.md](../../README.md). The app supports previews and [on-device review](../decisions/2026-12-25-local-mediapipe.md) on loopback. Other hosts remain preview-only. The ordinary Next route reads no provider credentials, even if they are configured. Do not supply credentials for these checks.

Use synthetic stills for the simulated browser suite. For the bundled Face and person models, run `npm run test:mediapipe` with the optional approved sample described in the README. Keep it outside Git. The real checks use that sample, a covered-face variant, blank frames and blocked model requests. The browser suite checks local review and public preview first, then simulates eligibility, suggested and manual subject selection, per-photo recovery and reporting. Use a loopback server. The production route never enables these mocks. Only the Chrome harness provides the loopback challenge. [Service tests](../../tests/admission.test.ts) inject shared in-memory controls, a reserved test origin, simulated credits and token bounds. No external verifier, database or credentials are needed. Service tests exercise the real local decoder with injected screening decisions, a region detector and a single simulated Luna response. No external model calls are needed.

### Owner-only personal run

The [separate launcher](../decisions/2026-12-25-repeat-luna.md) is the only application process that can send a count and generate a report. Never point a tunnel, reverse proxy or public server at it.

1. Use the Luna worktree root and Node.js 24 with built-in SQLite. Build with `npm run build`. The local launcher runs without Python. The optional Python comparison below applies to fixtures only.
2. Use a private folder outside Git. On Windows the launcher uses the existing access-restricted `C:\RedFlagReviews` directory. On other systems set `PERSONAL_STATE_PARENT` to an existing private absolute directory. Keep this directory stable across launches.
3. Use a server-only project key in this worktree’s ignored `.env.local` under `OPENAI_API_KEY`. A server environment variable is also accepted. Different values fail closed. Never put the key in the web form, a command, chat, screenshots or browser variables. The server rechecks availability without a restart.
4. Run `npm run start:personal`. Open the printed IPv4 loopback URL on the trusted computer. The default port is 4173. Access to that computer now suffices to use the demo. No code is required.
5. Choose one to five permitted adult photos and use **Check photos on this device**. Confirm the subject of each image. Confirm the answers and every visible person’s permission for both transfers. Verify the correct project has access, standard rates without surcharge, at least US$0.02 available in grant credits through the run, no competing usage, purchased balance, automatic recharge or billed fallback. The server does not look up balances. Leave Generate alone if uncertain.
6. Only the owner may explicitly choose **Generate**. Each click permits one input count and at most one generation. A new report requires fresh confirmations. The local spending record in `red-flag-personal/spend.sqlite` carries unresolved reservations across restarts. Keep the database and prior `claimed` marker intact. The daily estimate resets at midnight UTC. The cycle balance carries forward until the owner confirms renewal. No reset control is exposed.
7. For errors, follow the message above the selections. Checking availability never resends the photos. Stop a foreground server with Ctrl+C. A stop cannot recall data already sent.

For a completely offline test, run `node --experimental-strip-types tests/personal-loopback.mjs` after building with `MEDIAPIPE_SAMPLE` set to the verified public sample. This creates its own temporary server with a fake key, isolated test state and an injected provider. It exercises two deliberate submissions in the same session. Run `npm run test:personal` with the sample and `BASE_URL` pointing to the normal disabled loopback build to exercise recovery. The harness checks the disabled response first and intercepts all browser submissions. Run real-model suites separately.

### Offline Luna rehearsal

Run from the repository root with installed dependencies. Pick a private, existing local folder outside **every** Git working tree, including any repository containing the home folder. No server, key or personal photos are needed.

```sh
npm run rehearse:luna -- "<absolute path to the folder>"
npm run test:luna-review -- "<absolute path to the generated review.html>"
```

The first command prints the HTML path in a fresh subdirectory. Omitting the folder uses the OS temporary directory if it is outside Git. Each run uses only the [four synthetic cases](../decisions/2026-12-25-offline-rehearsal.md). An automatic failure stops the sequence, prints the partial page path and exits nonzero. If the writer refuses the destination, choose a directory outside Git. No file is created there on refusal.

Open the generated page locally. Switch cases, use numbered sources to inspect photos and expand the request or story details. Automatic checks are separate from the six writing questions. Answer all six on each case. Choices live only in the open tab. Reload clears them. The optional second command uses installed Chrome offline to test a complete page on desktop and phone.

### Standalone Wrapped playback

The [review decisions](../decisions/2026-12-25-luna-workshop.md) distinguish local playback, the optional Codex authoring step and a future server integration. The commands below accept only the four fixed synthetic cases. They do not call any provider, upload a photo, or read API credentials.

```sh
npm run rehearse:player -- "<private output folder>"
npm run test:luna-player -- "<absolute path to the printed review.html>"
npm run rehearse:counts
```

The first command validates the handwritten examples through the fake service and builds a standalone player in a fresh private folder. Open the file directly to choose a case, navigate nine cards, inspect citations, save PNGs and replay. Leave previous files untouched. The browser command tests phone, landscape and desktop with networking disabled. The count command exercises boundary values with a fake SDK transport. The amounts printed are simulations.

### Writing with Luna in Codex

Only use the approved synthetic cases. Running a Codex agent involves model processing and may consume plan usage. It is a separate authoring step outside the website. The application does not call Codex. Do not supply actual user uploads, camera frames, private answers or account details.

1. Run `npm run rehearse:packets -- "<private output folder>"`. The command prints a fresh packet root. Each numbered directory contains only the exact writing instructions, context, schema and one or five PNGs. It contains no answer key.
2. Give a fresh `gpt-6-luna` writer only that case's files. Ask it to inspect all frames, follow the instructions and return one JSON object matching the schema. Review case 1 before proceeding to cases 2 through 4. Do not tell the writer what changed in the fourth case.
3. Pipe a draft as UTF-8 JSON on standard input to `node --experimental-strip-types tests/luna-draft.ts 1` to check it. Adding the absolute path of that case directory after the number saves an accepted reply once as `reply.json`. No programmatic rewrites or retries. A new writing run should use a new folder. Keep all writer output outside Git.
4. Run `npm run rehearse:player -- "<private output folder>" "<packet root>" 1 2 3 4` for all four accepted reports, or specify a subset of ready case numbers. A failed validation stops that build. There is no switch to fill missing agent replies with fixture copy. The player compares what the writer received with the current synthetic request and validates the supplied reply through both parsers. Changes to instructions, schema, images or context require a new matching packet.
5. Review the writing separately from parser checks. Require at least two specific captions, an excuse or venue callback, scores consistent with the invented operation and accurate, safe visual claims. A missing watch citation makes the comparison inconclusive. These checks do not establish that every detail is visible or that the API will behave the same way.

No external challenge is configured. The [widget](../../app/turnstile.ts) and [verifier](../../lib/photo/turnstile.ts) are disconnected from the route. Keep any future challenge configuration in the deployment environment. Any future deployment must verify the hostname allowlist, challenge keys and action, server-only secrets, grant and operator controls separately.

### Optional isolated Python comparison

Run the production server on loopback as described in the README. Set `MEDIAPIPE_SAMPLE` to the approved public fixture outside Git. These additional PowerShell commands use an external virtual environment. Use a fresh directory when creating it. The tested direct dependency versions appear below.

```powershell
$envDir = Join-Path $env:LOCALAPPDATA "RedFlag-Face-Evaluation"
py -3.13 -m venv $envDir
$env:FACE_RECHECK_PYTHON = Join-Path $envDir "Scripts\python.exe"
& $env:FACE_RECHECK_PYTHON -I -m pip install --only-binary=:all: mediapipe==1.5.0 Pillow==13.0.0 numpy==2.5.5
& $env:FACE_RECHECK_PYTHON -I -m pip check
& $env:FACE_RECHECK_PYTHON -I -B tests/test_face_recheck.py
npm run test:mediapipe
Remove-Item Env:FACE_RECHECK_PYTHON
```

Reusing the environment needs only the interpreter and sample variables and the tests. The [comparison](../decisions/2026-12-25-face-recheck-evaluation.md) requires the approved fixture hash. It disables optional screenshots, blocks remote browser traffic and supplies normalized fixtures from the test driver to Python through a pipe. It prints aggregate comparisons and separate preparation and face-check times. Leave `FACE_RECHECK_PYTHON` unset for the ordinary Chrome-only suite. This test variable has no application effect.

### Isolated face-to-service check

Set the existing comparison variables above and set `FACE_RECHECK_SERVICE=1` with `FACE_RECHECK_STARTUP` unset. Run `npm run test:mediapipe` separately from builds or other test suites. Chrome closes after its on-device checks. Node exercises the [service bridge](../../tests/face-service.mjs) using the compact selections, approved test frames, a real local Python subprocess, fake screening, and an in-memory SDK responder. A timeout, ambiguous selection or blocked image stops that case. No report is requested by the site. Clear the test variables after the run.

### Timed startup comparison

With the same production server, approved sample and virtual environment, set `MEDIAPIPE_SAMPLE` and `FACE_RECHECK_PYTHON` as above. Run the following opt-in comparison separately from other test suites. Allow several minutes.

```powershell
& $env:FACE_RECHECK_PYTHON -I -B tests/test_face_recheck.py
$env:FACE_RECHECK_STARTUP = "1"
try {
  npm run test:mediapipe
} finally {
  Remove-Item Env:FACE_RECHECK_STARTUP
}
```

This replaces the ordinary six-case Python comparison for that invocation. Chrome closes before the paired timing tests start. The [comparison plan](../decisions/2026-12-25-face-startup-comparison.md) specifies the 36 launches, failure checks and one-second acceptance threshold. Read the D190 result separately from the script exit status. A valid experiment can miss the timing threshold.

## Consequences

Record commands, outcomes and blockers in [acceptance evidence](../runs/ACCEPTANCE.md).

## Affected files

README.md, package.json and tests/
