# The Red Flag

Enter a name, age and birthday to reveal a zodiac sign. Add gender, attraction and relationship, review an optional photo, then complete the three-part dating assessment.

## Local setup

Use Node 22.18+ or 24. Run `npm ci` and `npm run dev`, then open <http://localhost:3000>. For verification use `npm test`, `npm run lint`, `npm run build` and `npm run typecheck`. Run `npm start` after a successful production build.

## Try the photo step

After the relationship question, select or drop up to five [still images](redflag-vault/features/photo-analysis/CONTEXT.md). Review the local previews and confirm permission to send the selection to Google Gemini. Choose **Analyze photos** to submit. Changing the selection clears permission. Studio session, Sunday plans and Skip photos remain available without a personal photo.

Copy the blank [.env.example](.env.example) to ignored `.env.local`, set `GEMINI_API_KEY` there and restart. One server key enables photo analysis and Wrapped captions. Both default to `gemini-3.6-flash`. Override them independently with `GEMINI_VISION_MODEL` and `GEMINI_WRAPPED_MODEL`. Without a key, local previews, reviewed sample descriptions and the authored ending still work.

The server strips metadata and sends uploaded images to Gemini as PNGs using [image input](https://ai.google.dev/gemini-api/docs/image-understanding) and [structured outputs](https://ai.google.dev/gemini-api/docs/structured-output). Questionnaire answers stay out of the image request. The caption request contains only the date partner’s pronouns and three authored scenarios with the selected answers. The assessment uses its local ending if a caption is unavailable.

Report UI bugs without attaching photos or personal information.

[Specification](SPEC.md) · [Observed checks](redflag-vault/runs/ACCEPTANCE.md) · [Project index](redflag-vault/_INDEX.md)
