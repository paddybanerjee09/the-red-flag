# The Red Flag

Enter a name, age and birthday to reveal a zodiac sign. Add gender, attraction and relationship, then take or upload one to five photos. Gemini uses the photo findings, local MediaPipe summaries and quiz answers to prepare a ten-card Cheater Wrapped.

## Local setup

Use Node 22.18+ or 24. Run `npm ci`, copy the blank [.env.example](.env.example) to ignored `.env.local` and set `GEMINI_API_KEY` there. The server defaults to `gemini-3.6-flash`. Use `GEMINI_VISION_MODEL` to override it. Start with `npm run dev` and open <http://localhost:3000>. Restart after changing the environment.

Use a browser with Web Workers, OffscreenCanvas and WebGL. Serve the bundled MediaPipe models and runtime from `/models` and `/wasm`. Local previews work without a key. Completing Wrapped requires both local processing and successful Gemini responses.

For verification use `npm test`, `npm run lint`, `npm run typecheck` and `npm run build`. Run `npm start` after a successful production build. In another terminal, run `npm run test:browser` with Chrome installed. It uses synthetic photos, a simulated frame worker, photo responses and device share targets. It needs no credentials. Set `BASE_URL` for another local port, or `BROWSER_CHANNEL=chromium` to use an installed Playwright Chromium.

## Try the photo step

On localhost or HTTPS, choose **Take a photo** and allow camera access. Use **Flip** to switch cameras when available, then **Capture** to add a local preview. Camera shots and selected files share the five-photo limit.

After the relationship question, select or drop [still images](redflag-vault/features/photo-analysis/CONTEXT.md). Review the previews, confirm permission and choose **Analyze photos**. Changing the selection clears permission.

The server sends each photo to Gemini as a PNG with metadata removed. A final request combines visible details with framing, brightness, face and pose counts, age range, zodiac sign, gender, attraction and relationship. The entered name, exact age, birthday and landmark coordinates stay out of those requests. See [how the report is generated](redflag-vault/features/report-generation/CONTEXT.md).

Wrapped opens directly. Tap a card, press Space or use the right arrow or **Next** to reveal, then repeat to advance. Try a range estimate, clear the six lavender patches, zoom into the destination and drag the missing piece into place. You can also select the piece and then its outline with a tap or keyboard. Forward controls clear one patch at a time or connect the puzzle. Hold the card background to pause motion. The left edge, left arrow and **Previous** revisit earlier answers. Escape returns to the profile.

Choose **Share this story** for a cover or an individual result. **See everything & share** opens the final results, profile and summary poster. The photos appear in the player and conclusion. **Show name** starts on and **Show photo** starts off for every new share composer. Opting in adds the first photo to the preview. **Copy link** copies the site address. Replay clears interactions and reuses the completed report. Changing submitted context requires a new permission and report.

Report UI bugs without attaching photos or personal information.

[Specification](SPEC.md) · [Observed checks](redflag-vault/runs/ACCEPTANCE.md) · [Project index](redflag-vault/_INDEX.md)
