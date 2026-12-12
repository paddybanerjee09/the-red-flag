# The Red Flag

Pick a fictional lead, review an optional photo, and direct three scenes of a date. Photo style points and the fictional Cheater Index are independent.

## Local setup

Use Node 22.18+ or 24. Run `npm ci` and `npm run dev`, then open <http://localhost:3000>. For verification use `npm test`, `npm run lint`, `npm run build` and `npm run typecheck`. Run `npm start` after a successful production build.

## Try the photo step

After the relationship question, choose Studio session or Sunday plans on Upload image. Review the visible details, continue to the editable profile, then start the story. Skip photos to play just the game. The summary includes separate poster previews, PNG export and replay.

Without credentials, two hash-pinned synthetic images use labeled, authored observations. To run live vision on these same images, set `OPENAI_API_KEY` in ignored `.env.local` and restart. See [.env.example](.env.example). The server uses [image input](https://developers.openai.com/api/docs/guides/images-vision) with [structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs). It sends no quiz answers. A failed live request never substitutes a demo answer.

**Personal uploads are disabled.** A flag alone cannot enable them. There is no evaluated safety provider in this repository. See the [release prerequisites](redflag-vault/features/photo-analysis/CONTEXT.md) before integrating one. Report UI bugs without attaching photos or personal information. Never submit suspected abuse material through a public issue.

[Specification](SPEC.md) · [Observed checks](redflag-vault/runs/ACCEPTANCE.md) · [Project index](redflag-vault/_INDEX.md)
