# The Red Flag

Enter a first name, answer four questions and review one to five photos. The ordinary Next.js app ends at local review. The [private launcher](#private-localhost-reports) generates a reviewed Wrapped on this computer. To see both storylines without a key or photos, [play the synthetic reports](#play-the-synthetic-reports).

## Local setup

Use Node.js 24 with built-in SQLite for all commands. The regular Next.js preview also supports Node 22.18+. From the repository root run `npm ci`, then `npm run dev` and open <http://localhost:3000>. The ordinary photo route ignores provider credentials and rejects uploads.

On localhost, 127.0.0.1 or [::1], confirm permission and choose **Check photos on this device**. MediaPipe suggests faces and EfficientDet-Lite0 checks for people locally. Other hosts offer previews only. See [local checks](redflag-vault/workflows/LOCAL_SETUP.md) for commands and prerequisites.

### Verification

Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` separately. Use a private temporary directory outside Git. After building, run `npm start -- --hostname 127.0.0.1`. In another terminal, set `BASE_URL` to `http://127.0.0.1:3000` and run `npm run test:browser` and `npm run test:wrapped-perf` one at a time. The suites exercise synthetic photos, simulated eligibility, local review, both branches, previews and downloads. Use installed Chrome or set `BROWSER_CHANNEL` to `chromium` for an installed Playwright Chromium.

For a [real Face and person check](redflag-vault/decisions/2026-12-25-person-check.md), run `npm run test:mediapipe` against the same loopback server. By default this exercises blank frames and manual selection on a dim, distant subject. Set `MEDIAPIPE_SAMPLE` to a local copy of [Google’s public example](https://github.com/google-ai-edge/mediapipe-samples/blob/main/examples/face_landmarker/python/face_landmarker.py) (`business-person.png`) outside the repository for the full test. The script verifies the fixture hash, blocks external requests and never downloads samples. No personal images are needed.

For an optional [independent face recheck](redflag-vault/workflows/LOCAL_SETUP.md#optional-isolated-python-comparison), set `FACE_RECHECK_PYTHON` to the absolute path of the isolated environment’s interpreter and supply the approved sample. The same test command then compares Chrome and Python using one process per batch. The application does not require Python. To compare starting the face process before and after the last simulated safety check, use the [optional timing procedure](redflag-vault/workflows/LOCAL_SETUP.md#timed-startup-comparison).

## Private localhost reports

Follow [owner-only setup](redflag-vault/workflows/LOCAL_SETUP.md#owner-only-personal-run) for the private state folder, server key, verified grant declaration and operator checks. Build the site, then run `npm run start:personal`. The process listens on IPv4 loopback only. Keep the computer and port private.

After checking the photos, review the full images, answers and selections. Confirm permission and grant coverage for each **Generate** action. The writer count and generation receive full normalized images, framing, brightness, answers and positions for manual or group selections. The independent editor count and generation receive the validated draft, numbered observations and questionnaire as text. Only the final [reviewed report](redflag-vault/decisions/2026-12-29-reviewed-stories.md) opens Wrapped. Failed requests are never retried automatically.

The launcher and evaluator share [private limits](redflag-vault/decisions/2026-12-29-private-limits.md). Reserve US$0.10 per report across both passes. Spend is capped at US$10 per UTC day and US$30 per grant cycle, subject to verified funding. Shared usage limits are 25 attempts per session per rolling 30 minutes, 50 per network per rolling hour and 100 overall per rolling 24 hours. No payment or account settings are changed by these commands.

## Folder evaluation

Use one subfolder per verified adult case with one to five stills. Terminal `_HIGH` and `_LOW` suffixes or HIGH and LOW parent directories are optional and case-insensitive. Keep the originals and all evaluation artifacts outside Git. For a private inventory and local MediaPipe checks, run the following from PowerShell.

```powershell
$caseRoot = Read-Host 'Absolute path to the evaluation folder'
npm run evaluate:luna -- "$caseRoot" --dry-run
```

A dry run generates no scores, transfers or charges. The [evaluation procedure](redflag-vault/workflows/LOCAL_SETUP.md#folder-evaluation) covers optional markers, freezing the split, verified grants, explicit live stages and private results. Each job permits up to 100 attempts across all revisions with one report at a time. Only use images authorized for this evaluation.

## Try the photo step

Enter the subject’s age in whole years from 18 through 125. After the relationship question, confirm that you are 18 or older. Back or Escape preserves your answers. Declaring that you are under 18 ends the run and clears the answers.

Select or drop [still images](redflag-vault/features/photo-analysis/CONTEXT.md). On localhost or HTTPS, choose **Take a photo** and allow camera access. Use **Flip** to switch cameras when available, then **Capture** to add a local preview. Camera shots and selected files share the five-photo limit. Choose stills up to 64 MiB, 72 MP and 16,384 pixels on either side. The picker preserves JPG, PNG and WebP through 4 MP, 12 MiB and 8,192 pixels per side. Larger files, single-frame GIFs, common BMPs and browser-supported AVIF, HEIC or HEIF images use an upright [full-frame PNG copy](redflag-vault/decisions/2026-12-26-consumer-stills.md) made locally before review. Check its dimensions before sending. If the browser cannot read a format, export a still JPG or PNG. After conversion, the private server accepts up to 20,000,000 bytes per PNG and 60 MiB across all PNGs.

At five images the review uses three across the top and two beneath the gaps. Check the same person in each frame. Enlarge an image for precise correction. Use a numbered face or place a manual marker anywhere on the upright photo. Arrow keys fine-tune the position. Retry technical failures, replace or remove blank frames and reconfirm permission after changes. See [selection details](redflag-vault/decisions/2026-12-25-person-check.md).

## Offline Luna rehearsal

Run `npm run rehearse:luna -- "<existing folder outside Git>"` to generate a self-contained four-case review. Open the printed HTML path. Synthetic drawings, handwritten replies and a simulated editor exercise the shared validators. See the [rehearsal instructions](redflag-vault/workflows/LOCAL_SETUP.md#offline-luna-rehearsal) for checking the writing and sources.

## Play the synthetic reports

Run `npm run rehearse:player -- "<existing private folder outside Git>"` and open the printed HTML file. Use the [standalone player checks](redflag-vault/workflows/LOCAL_SETUP.md#standalone-wrapped-playback) to verify replay and PNG exports. The private file supports downloads and has no public result URL.

## Simulated Wrapped flow

The browser harness intercepts submissions. **Analyze photos** requires permission and a successful [age check](redflag-vault/decisions/2026-12-24-adult-photo-eligibility.md). Review each selection before **Continue**. The simulated challenge grants [one use of the exact manifest](redflag-vault/decisions/2026-12-25-mock-admission.md). Separate service tests cover local normalization, simulated screening, both Luna requests, malformed replies, cancellation and spending limits without live calls.

Each story starts with a Cheater Score. A prediction never changes the accepted result.

| Score | Following reveals |
| --- | --- |
| 50–100 | Uncover a message, assess the odds of getting caught, check the alibi, reveal the cheater type and follow two clues to the match. |
| 0–49 | Compare willingness with opportunity, check the school guest list, reveal the archetype, inspect each reason and follow the market chart. |

Tap, swipe or use the arrow keys and visible controls. Pause to inspect a reveal. Opening a cited image shows the whole frame and returns to the same moment. The summary leads to **See everything**, the full list of results and profile controls. Replay reuses the accepted report. Editing submitted answers or photos requires fresh approval and analysis.

**Share** offers a cover before a reveal, the current answer after it appears and the matching summary at the end. Preview Story, Portrait or Square locally. **Show name** starts on. Photos start off and are limited to the available citations. Review the exact preview before sharing or saving. **Copy link** copies the site address. Recipients can keep copies.

Report UI bugs without attaching photos or personal information.

[Specification](SPEC.md) · [Observed checks](redflag-vault/runs/ACCEPTANCE.md) · [Project index](redflag-vault/_INDEX.md)
