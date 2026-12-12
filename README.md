# The Red Flag

Enter a name, age and birthday to reveal a zodiac sign. Add gender, attraction and relationship, then take or upload one to five photos. Wrapped opens directly after Gemini analyzes the entire selection.

## Local setup

Use Node 22.18+ or 24. Run `npm ci` and `npm run dev`, then open <http://localhost:3000>. For verification use `npm test`, `npm run lint`, `npm run build` and `npm run typecheck`. Run `npm start` after a successful production build.

## Try the photo step

On localhost or HTTPS, choose **Take a photo** and allow camera access. Use **Flip** to switch cameras when available, then **Capture** to add a local preview. Camera shots and selected files share the five-photo limit.

After the relationship question, select or drop one to five [still images](redflag-vault/features/photo-analysis/CONTEXT.md). Review the local previews and confirm permission to send the selection to Google Gemini. Choose **Analyze photos** to submit. Changing the selection clears permission. Use **Summary** to edit the profile, replay the results or share a card.

Copy the blank [.env.example](.env.example) to ignored `.env.local`, set `GEMINI_API_KEY` there and restart. The model defaults to `gemini-3.6-flash`. Override it with `GEMINI_VISION_MODEL`. Local previews work without a key. Results require a successful Gemini response for every submitted photo.

The server strips metadata and sends uploaded images to Gemini as PNGs using [image input](https://ai.google.dev/gemini-api/docs/image-understanding) and [structured outputs](https://ai.google.dev/gemini-api/docs/structured-output). Questionnaire answers stay out of the image request. The server maps validated visual observations to card text and photo style points. Replaying and exporting reuse the completed results.

Report UI bugs without attaching photos or personal information.

[Specification](SPEC.md) · [Observed checks](redflag-vault/runs/ACCEPTANCE.md) · [Project index](redflag-vault/_INDEX.md)
