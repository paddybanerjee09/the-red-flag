# The Red Flag

Enter a first name, then answer five questions covering age, gender, attraction, relationship and photos. Adults can preview one to five photos in the browser. The regular Next.js site disables uploads and generation. A [separate personal launcher](#private-localhost-reports) supports repeated reports on this computer. The browser tests exercise the nine-card Cheater Wrapped with simulated services.

## Local setup

Use Node 22.18+ or 24. Run `npm ci`, then `npm run dev` and open <http://localhost:3000>. No credentials are needed. The photo route ignores any configured provider credentials.

On localhost, 127.0.0.1 or [::1], confirm permission and choose **Check photos on this device**. MediaPipe Face suggests faces and EfficientDet-Lite0 checks for people on the device. Review [each selection](redflag-vault/decisions/2026-12-25-person-check.md) on the full image. Choose a numbered face or tap the intended person anywhere in the photo. A missed detection still allows a manual selection. Review the same subject across all photos, particularly in groups. Replace or remove blank images. Retry a technical failure. Use the arrow keys for fine adjustments. The flow stops there. Other hosts offer previews only. The separate Wrapped test harness supplies synthetic workers and intercepts submissions.

For verification use `npm test`, `npm run lint`, `npm run typecheck` and `npm run build`. Run `npm start` after a successful production build. In another terminal, run `npm run test:browser` with Chrome installed. The browser suite uses synthetic photos and simulates the eligibility check, frame worker, one combined observation and report response, and device share targets. Set `BASE_URL` for another local port, or `BROWSER_CHANNEL=chromium` to use an installed Playwright Chromium.

For a [real Face and person check](redflag-vault/decisions/2026-12-25-person-check.md), run `npm run test:mediapipe` against the same loopback server. By default this exercises blank frames and manual selection on a dim, distant subject. Set `MEDIAPIPE_SAMPLE` to a local copy of [Google’s public example](https://github.com/google-ai-edge/mediapipe-samples/blob/main/examples/face_landmarker/python/face_landmarker.py) (`business-person.png`) outside the repository for the full test. The script verifies the fixture hash, blocks external requests and never downloads samples. No personal images are needed.

For an optional [independent face recheck](redflag-vault/workflows/LOCAL_SETUP.md#optional-isolated-python-comparison), set `FACE_RECHECK_PYTHON` to the absolute path of the isolated environment’s interpreter and supply the approved sample. The same test command then compares Chrome and Python using one process per batch. The application does not require Python. To compare starting the face process before and after the last simulated safety check, use the [optional timing procedure](redflag-vault/workflows/LOCAL_SETUP.md#timed-startup-comparison).

## Private localhost reports

From the Luna worktree, follow [owner-only setup](redflag-vault/workflows/LOCAL_SETUP.md#owner-only-personal-run). Use `npm run build`, set up a private state folder, then run `npm run start:personal`. Use Node.js 24 with built-in SQLite. The launcher binds only to `127.0.0.1`. Keep the server key in this worktree’s ignored `.env.local` under `OPENAI_API_KEY`. Leave the example file blank.

Select your photos, confirm permission and choose **Check photos on this device**. Every retained photo needs a valid subject selection. Review the full photos and answers, confirm permission to share and verify grant coverage before each **Generate** click. No owner code is required. Keep the computer and port private.

OpenAI receives the full normalized images, questionnaire, framing, brightness and any selected group or manual positions for counting, then again for one report if the estimate fits US$0.02. The [local spending record](redflag-vault/decisions/2026-12-25-repeat-luna.md) caps estimated use at US$0.50 per UTC day and US$10 until a new credit cycle is confirmed. The launcher cannot independently verify the grant or prevent provider billing if the account permits paid fallback. Stop if uncertain. No automatic retries.

## Try the photo step

Enter the subject’s age in whole years from 18 through 125. After the relationship question, confirm that you are 18 or older. Back or Escape preserves your answers. Declaring that you are under 18 ends the run and clears the answers.

Select or drop [still images](redflag-vault/features/photo-analysis/CONTEXT.md). On localhost or HTTPS, choose **Take a photo** and allow camera access. Use **Flip** to switch cameras when available, then **Capture** to add a local preview. Camera shots and selected files share the five-photo limit. Choose stills up to 64 MiB, 72 MP and 16,384 pixels on either side. The picker preserves JPG, PNG and WebP through 4 MP, 12 MiB and 8,192 pixels per side. Larger files, single-frame GIFs, common BMPs and browser-supported AVIF, HEIC or HEIF images use an upright [full-frame PNG copy](redflag-vault/decisions/2026-12-26-consumer-stills.md) made locally before review. Check its dimensions before sending. If the browser cannot read a format, export a still JPG or PNG. After conversion, the private server accepts up to 20,000,000 bytes per PNG and 60 MiB across all PNGs.

## Offline Luna rehearsal

Run `npm run rehearse:luna -- "<existing folder outside Git>"` to generate a self-contained four-case review. Open the printed HTML path in a browser. It uses synthetic drawings and handwritten replies with no network transport. See the [local rehearsal instructions](redflag-vault/workflows/LOCAL_SETUP.md#offline-luna-rehearsal) for the evidence and writing checks.

## Play the synthetic reports

Run `npm run rehearse:player -- "<existing private folder outside Git>"` and open the printed HTML file for nine-card playback with the handwritten examples. [Local playback instructions](redflag-vault/workflows/LOCAL_SETUP.md#standalone-wrapped-playback) also cover a separate Codex writing review using the same synthetic inputs. Generated pages and replies stay outside Git. A local file supports PNG downloads and has no public result URL.

## Simulated Wrapped flow

In browser tests, a [short explanation](redflag-vault/decisions/2026-12-25-mock-disclosure.md) above the checkbox describes what would be sent in a live version. Expand **What happens to my information?** to review the details. Opening this panel does not submit anything or grant permission.

**Analyze photos** requires permission and a successful [age check](redflag-vault/decisions/2026-12-24-adult-photo-eligibility.md). The [per-photo review](redflag-vault/decisions/2026-12-24-photo-selection.md) stays on the picker. Confirm or change the selection with a ring, a numbered button or a manual point. Each remaining photo must be ready before **Continue**. A new selection requires fresh permission and approval. The test suite uses synthetic photos, injected detections and simulated server checks. This checks how the app handles suggestions.

After review, the harness submits the ordered manifest and a fresh simulated challenge for a [one-use upload grant](redflag-vault/decisions/2026-12-25-mock-admission.md). Separate offline tests exercise competing workers, shared quotas, spending limits and unresolved charges. The daily bandwidth limit depends on the future host. The harness sends one [bounded batch](redflag-vault/decisions/2026-12-25-luna-batch.md). Service tests simulate screening the original files and the full normalized frames, then send one mock request with all photos, framing, brightness, any required subject points, first name, exact age, gender, attraction and relationship. Neither credentials nor real photos are needed. Up to five custom labels per image can support citations. For example, “Cake topper on pizza box” needs evidence for each object and the arrangement on that photo.

The [simulated report](redflag-vault/decisions/2026-12-24-contextual-wrapped.md) provides Cheater Score, odds of getting caught and Alibi Credibility with one original line each. Incomplete replies stop the report. [Checked photo context](redflag-vault/decisions/2026-12-25-photo-context.md) includes tight crops and spatial relationships verified against the individual objects on each photo. Repetition is one motif with its supporting photo numbers. The local tests check the [Luna writing instructions](lib/photo/luna-prompt.ts) sent to the mock. Fixtures supply the returned values and wording. No live model runs.

The same mock response includes a [cheater type and partner roles](redflag-vault/decisions/2026-12-24-custom-roles.md). A role can have a new title and an original description, an existing title with a new description or a weak match using the existing line. Each candidate supplies a [separate reply and check-in](redflag-vault/decisions/2026-12-24-candidate-scenes.md) with a read receipt, reaction, venue, time, alibi, payoff and checked sources. Male or Female requests one matching candidate. Both or Other requests two complete candidates and a preferred choice. The browser validates the entire response and keeps the chosen story. Changing that answer requires a new submission.

Wrapped opens directly. Tap a card, press Space or use the right arrow or **Next** to reveal, then repeat to advance. Try a range estimate on the first two statistics. Reveal Alibi Credibility with one tap or **Next**. Zoom into the illustrated destination. The building and pin are local artwork. On the next card drag the missing piece into place. You can also select the piece and then its outline with a tap or keyboard. Forward controls also connect the puzzle. Hold the card background to pause motion. The left edge, left arrow and **Previous** revisit earlier answers. Escape returns to the profile.

After a result appears, select a [numbered photo label](redflag-vault/decisions/2026-12-24-wrapped-photo-references.md) to pause Wrapped and see the full local photo with the details used for that text. Close or press Escape to continue on the same card. The labels appear only during playback.

Choose **Share this story** for a cover or an individual result. **See everything & share** opens the final results, profile and summary poster. The photos appear in the player and conclusion. **Show name** starts on and **Show photo** starts off for every new share composer. Opting in adds a square crop of the first photo. Check the name and preview before sharing. Recipients can keep copies. **Copy link** copies the site address. Replay clears interactions and reuses the completed report. Changing a submitted answer requires fresh permission and a new report.

Report UI bugs without attaching photos or personal information.

[Specification](SPEC.md) · [Observed checks](redflag-vault/runs/ACCEPTANCE.md) · [Project index](redflag-vault/_INDEX.md)
