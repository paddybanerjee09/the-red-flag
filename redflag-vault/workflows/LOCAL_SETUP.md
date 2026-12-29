---
id: setup
date: 2026-12-29
status: active
tags: [workflow, setup, verification]
---

# Local environment and checks

## Context

Development runs locally with Node.js and npm.

## Decision

Use Node.js 24 with SQLite for all checks. The regular Next preview also supports Node 22.18+. Run `npm ci` at the repository root. Use a private temporary directory outside Git for test output. On Windows, set both `TEMP` and `TMP` in the test shell if the home directory is tracked. Run the checks in [README.md](../../README.md) one at a time so competing decoders do not exhaust the per-image deadline. Production Next ignores provider credentials and rejects uploads. Loopback allows [local review](../decisions/2026-12-25-local-mediapipe.md). Other hosts offer previews only.

### Browser and service checks

Run `npm run build`, then `npm start -- --hostname 127.0.0.1`. From a second PowerShell terminal use installed Chrome or set `BROWSER_CHANNEL=chromium` for an installed Playwright Chromium. Use the approved public sample described in the README, outside Git. These commands never need a provider key.

```powershell
$env:BASE_URL = 'http://127.0.0.1:3000'
npm run test:browser
npm run test:wrapped-perf
$env:MEDIAPIPE_SAMPLE = Read-Host 'Absolute path to the approved public sample'
npm run test:mediapipe
npm run test:personal
node --experimental-strip-types tests/personal-loopback.mjs
```

The first two commands exercise synthetic photos and both branches. MediaPipe checks blank frames and manual selection without a sample. The sample extends coverage to real face suggestions, covered faces and blocked model requests. The personal suite requires IPv4 loopback and refuses an enabled route. It intercepts every submission. The final command starts an isolated local server with a fake key, in-memory budget and injected SDK responder. It verifies two deliberate submissions in one session. [Service tests](../../tests/admission.test.ts) cover the local decoder, admission, simulated screening and settlement. The deployed route enables none of these test doubles.

### Owner-only personal run

1. Use the repository root. Build with `npm run build`. Keep the [private launcher](../../personal-server.mjs) on the trusted machine without a proxy, public listener or tunnel. Python is optional for the independent checks below.
2. Use a stable, access-restricted directory outside Git. On Windows use `C:\RedFlagReviews`. Elsewhere set `PERSONAL_STATE_PARENT` to an existing private absolute directory. Preserve `red-flag-personal/spend.sqlite` and any prior `claimed` marker.
3. Use the authorized server-only project key under `OPENAI_API_KEY` in the ignored `.env.local` or the server environment. Conflicting values fail closed. Never put the key in a command, screenshot, form, browser variable or repository note.
4. Complete [operator setup](../decisions/2026-12-29-private-limits.md#operator-setup) in the launch shell, leaving the job ID blank for the launcher. The account owner must verify access to Luna, remaining exclusive grant funding, applicable Standard rates, no competing use and no paid fallback or recharge. A key cannot verify these facts. Without coverage, run only local checks.
5. Run `npm run start:personal` and use the printed IPv4 loopback URL. The default port is 4173. Review the adult declarations, permission, photos, answers and intended person after **Check photos on this device**. Enlarge any frame to correct the selection. Confirm permission for full transfers and verify the separate operator declaration before each explicit **Generate**.
6. This authorizes one [reviewed report](../decisions/2026-12-29-reviewed-stories.md). The writer count and generation receive normalized frames, framing, brightness, optional group or manual positions and answers. The editor count and generation use the validated draft, observations and questionnaire as text. Both generations use `gpt-6-luna`, `xhigh` and a count-dependent ceiling of 40,000 to 65,536 output tokens. The ledger reserves US$0.05 per pass. No automatic retries. A withheld report can still incur charges.
7. Checking availability never resends photos. Each new report requires fresh confirmations. Ctrl+C stops the foreground server. A stop cannot recall data already sent. Clear the declaration with `Remove-Item Env:REDFLAG_VERIFIED_GRANT_JSON` when finished.

The [shared ledger](../decisions/2026-12-29-private-limits.md) reserves US$0.10 before the first transfer and settles each pass once. Keep unresolved amounts reserved. Limits are US$10 per UTC day and US$30 per grant cycle, subject to actual funding. Rolling limits are 25 attempts per session per 30 minutes, 50 per private network per hour and 100 across all processes per 24 hours. The cycle total survives restarts. Never reset the ledger or rotate sessions to increase capacity.

### Folder evaluation

Run from the repository root using Node.js 24, installed dependencies and Chrome. No running web server is required. Use only an authorized, adult, consent-verified folder for this evaluation. Keep originals, marker maps, plans, reports, HTML, screenshots and exports private outside Git. Never use a browser submission to initiate unattended evaluation.

Use one directory per person, with one to five valid stills. A case suffix of `_HIGH` means an expected 50–100. A suffix of `_LOW` means 0–49. A HIGH or LOW parent containing per-person folders works too. Labels are case-insensitive. Unlabelled groups can check writing and layout. The runner sorts photos by filename in numeric order and uses a neutral synthetic adult profile by default. It checks the files with the on-device pipeline, quarantines duplicates and close visual matches and flags conflicting labels, unreadable files, incorrect counts or unresolved selections. Do not guess who to select.

Optionally add `review.json` in a case folder with `profile`, `points` or both. Supply the exact [questionnaire fields](../../lib/photo/context.ts) for a profile. For points use one entry per ordered image, either null for automatic selection or an object containing x and y from 0 to 1 relative to the upright image’s top left. For a separate `--points` JSON map, use lowercase SHA-256 digests of the original files as keys. A null in this map marks the target unresolved. Avoid specifying the same marker twice. No labels, filenames, digests, paths or detector IDs enter the provider requests.

#### Dry run and freeze

The following PowerShell commands store only the aggregate plan outside Git. Supply an existing marker map when needed or leave its path blank. Keep the same arguments and folder for the live stages.

```powershell
$caseRoot = Read-Host 'Absolute path to the evaluation folder'
$markerFile = Read-Host 'Optional absolute path to the point map'
$private = Read-Host 'Existing private output directory outside Git'
$dryRun = if ($markerFile) {
  npm run evaluate:luna -- "$caseRoot" --points "$markerFile" --dry-run
} else {
  npm run evaluate:luna -- "$caseRoot" --dry-run
}
if ($LASTEXITCODE -ne 0) { throw 'Dry run failed' }
$summary = $dryRun | Where-Object { $_ -match '^\{' } | Select-Object -First 1 | ConvertFrom-Json
if ($summary.jobId -notmatch '^[0-9a-f]{64}$') { throw 'Invalid plan' }
$planFile = Join-Path $private ("plan-" + [guid]::NewGuid().ToString() + ".json")
$summary | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $planFile -Encoding utf8
$summary | Format-List
```

Inspect the usable counts, issues, class split, maximum attempts and spend. Resolve any intended corrections before freezing. A dry run makes zero provider requests or reservations and produces no predictions. The split reserves about one fifth per labelled class when each has at least two usable people. Otherwise the comparison is exploratory.

#### Explicit live stages

Use the same stable state folder and project as the launcher. Follow [operator setup](../decisions/2026-12-29-private-limits.md#operator-setup) in PowerShell 7 using the saved plan’s `jobId`. Set `REDFLAG_VERIFIED_GRANT_JSON` only after checking the real account. Its project fingerprint, expiry, grant-only confirmation, job ID and verified absolute cycle ceiling must cover this job. The ceiling includes prior local debits and holds plus the new exclusive allocation. Do not change billing or purchase credits.

The evaluator alone supports `REDFLAG_PROJECT_ENV` as an optional path to the authorized server key file. When using it, replace `".env.local"` in the operator fingerprint command with `process.env.REDFLAG_PROJECT_ENV`. On non-Windows systems use `process.env.PERSONAL_STATE_PARENT` in place of the Windows path in that command.

Run this block only for an authorized stage. Each stage can send the eligible cases to OpenAI. Use the original `$caseRoot`, `$markerFile` and `$planFile` from the dry run.

```powershell
$saved = Get-Content -Raw -LiteralPath $planFile | ConvertFrom-Json
$planId = $saved.approvalId
$grant = $env:REDFLAG_VERIFIED_GRANT_JSON | ConvertFrom-Json
if ($planId -notmatch '^[0-9a-f]{64}$' -or $grant.jobId -cne $saved.jobId) { throw 'Plan not authorized' }
$stage = Read-Host 'Authorized stage, starting with dev1'
if ($stage -cnotmatch '^(dev[1-5]|holdout)$') { throw 'Invalid stage' }
if ($markerFile) {
  npm run evaluate:luna -- "$caseRoot" --points "$markerFile" --live "$planId" "$stage"
} else {
  npm run evaluate:luna -- "$caseRoot" --live "$planId" "$stage"
}
if ($LASTEXITCODE -ne 0) { throw 'Stage stopped. Inspect private state before proceeding.' }
```

Start with `dev1`. For each useful prompt revision run only the next stage through `dev5`, preserving capacity for the final holdout. Freeze the final prompts and run `holdout` once if the split supports it. The pre-overhaul score measured ambition. Keep any separately authorized historical comparison distinct from these reviewed stages. No automatic baseline or reroll occurs.

The evaluator permits one report at a time and 100 attempts per job across revisions. It shares the rolling and financial limits above, checks headroom for the final split and waits on short rolling windows. Keep existing stage locks intact. The saved jobId links all revisions to the same spending limits. The separate approvalId also binds the eligible cases, exact reviewed selections and partition. After an interruption, check the ledger, stop any active process for that stage and recheck coverage. Use the same arguments with `--resume` in place of `--live`. Reuse only the identical stage, prompts and manifest. An ordinal already started without a verified result remains uncertain and is never submitted again. A completed holdout cannot reopen.

#### Development work after a closed holdout

Read `generations.writer` and `generations.editor` in new round summaries for verified calls, refusals, incomplete responses, other rejections and byte counts for token-limited output. The byte totals exclude hidden reasoning. A count failure may have no generation event. Check `uncertain` separately and reconcile holds against the private ledger before continuing. Never use a missing generation event as a reason to repeat a started case.

With fresh authorization to investigate failures, retain the original grant ceiling, job, approval ID, reviewed selections, ledger and stage history. Verify remaining grant coverage and expiry before dispatch. Use `followup1`, `followup2` and `followup3` in sequence for independently revised requests. Each stage requires a new contract or instructions. These stages are development-only. They cannot regenerate a holdout result or provide a new independent accuracy estimate. A previous holdout score applies only to the version tested at the time.

The one-time `ceiling` comparison requires a completed `followup3`, a new contract and the original four-case `followup1` probe. It selects the identical first four development cases in the same order. Use `npm run evaluate:luna -- "$caseRoot" --points "$markerFile" --live "$planId" ceiling` for an eligible frozen study. Only a verified token-limit stop in the immediately preceding sealed comparison permits a higher limit on the same four people. Use `ceiling2` and, if still required, `ceiling3` in sequence. Each requires a changed contract. Stop when the previous comparison has no such stop. Use `--resume` only after checking the provider and ledger. A resume preserves prior starts, including any uncertain charges.

To limit the first pass, use the original dry run variables and marker map. This example selects the first four cases in the original content-sorted development partition. Omit the marker option if there was no map. Reuse the same probe size with `--resume`. Later stages take the full development partition without the probe option.

```powershell
npm run evaluate:luna -- "$caseRoot" --points "$markerFile" --live "$planId" followup1 --probe 4
```

A verified call can carry its stage, branch when available and a fixed validation category with an application-defined field. These codes stay in the private checkpoint. Never log draft text, refusal messages, API responses or arbitrary field names.

Under the private state parent, the evaluation folder contains stage summaries, private per-ordinal score and usage checkpoints, locks and individual HTML players with embedded images. Check writing and visible evidence without labels. Compare class matches, evaluated denominators, confusion counts, score ranges, medians and balanced accuracy separately for development and holdout. Record invalid and refused results alongside dry-run skips. Timing, usage and local cost estimates do not establish a provider invoice. Folder agreement measures requested story direction only. Clear the operator environment when done.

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

The first command validates the handwritten examples through the fake service and builds a standalone player in a fresh private folder. Open the file directly to choose a case, navigate the six results and summary, inspect citations, save PNGs and replay. Leave previous files untouched. The browser command tests phone, landscape and desktop with networking disabled. The count command tests the writer and editor input boundaries with a fake SDK transport. The amounts printed are simulations.

### Writing with Luna in Codex

Only use the approved synthetic cases. Running a Codex agent involves model processing and may consume plan usage. It is a separate authoring step outside the website. The application does not call Codex. Do not supply actual user uploads, camera frames, private answers or account details.

1. Run `npm run rehearse:packets -- "<private output folder>"`. The command prints a fresh packet root. Each numbered directory contains only the exact writing instructions, context, schema and one or five PNGs. It contains no answer key.
2. Give a fresh `gpt-6-luna` writer only that case's files. Ask it to inspect all frames, follow the instructions and return one JSON object matching the schema. Review case 1 before proceeding to cases 2 through 4. Do not tell the writer what changed in the fourth case.
3. Pipe a draft as UTF-8 JSON on standard input to `node --experimental-strip-types tests/luna-draft.ts 1` to check it. Adding the absolute path of that case directory after the number saves an accepted reply once as `reply.json`. No programmatic rewrites or retries. A new writing run should use a new folder. Keep all writer output outside Git.
4. Run `npm run rehearse:player -- "<private output folder>" "<packet root>" 1 2 3 4` for all four accepted reports, or specify a subset of ready case numbers. A failed validation stops that build. There is no switch to fill missing agent replies with fixture copy. The player compares what the writer received with the current synthetic request and validates the supplied reply through both parsers. Changes to instructions, schema, images or context require a new matching packet.
5. Review the writing separately from parser checks. Require at least two specific captions, a callback grounded in an earlier reveal, consistent statistics and accurate, safe visual claims. A missing watch citation makes the comparison inconclusive. These checks do not establish that every detail is visible or that the API will behave the same way.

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

README.md, package.json, evaluation/, lib/photo/ and tests/
