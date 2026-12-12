# The Red Flag

Enter a name, age and birthday to reveal a zodiac sign. Add gender, attraction and relationship, review an optional photo, then complete the three-part dating assessment.

## Local setup

Use Node 22.18+ or 24. Run `npm ci` and `npm run dev`, then open <http://localhost:3000>. For verification use `npm test`, `npm run lint`, `npm run build` and `npm run typecheck`. Run `npm start` after a successful production build.

## Try the photo step

After the relationship question, choose Studio session or Sunday plans on Upload image. Review the visible details, continue to the editable profile, then start the assessment. Photos are optional. The summary includes separate poster previews, PNG export and replay.

Without credentials, two hash-pinned synthetic images use labeled, authored observations. To run live vision on these same images, set `OPENAI_API_KEY` in ignored `.env.local` and restart. See [.env.example](.env.example). The server uses [image input](https://developers.openai.com/api/docs/guides/images-vision) with [structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs). The vision request excludes questionnaire answers. A failed live request never substitutes a demo answer.

The separate Wrapped text route uses the same key and defaults to `gpt-4.1-mini`. Set `OPENAI_WRAPPED_MODEL` to override it. It sends the date partner’s pronouns and the three selected scenarios for a closing line. Playback uses a local ending if the key is missing or the request fails.

**Personal uploads are opt-in.** Set `PUBLIC_IMAGE_UPLOADS_ENABLED=true` alongside `OPENAI_API_KEY` in `.env.local` and restart. After consent, each [valid still](redflag-vault/features/photo-analysis/CONTEXT.md) goes to OpenAI as a PNG with metadata removed. The app does no local content screening. Report UI bugs without attaching photos or personal information.

[Specification](SPEC.md) · [Observed checks](redflag-vault/runs/ACCEPTANCE.md) · [Project index](redflag-vault/_INDEX.md)
