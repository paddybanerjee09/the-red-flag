# The Red Flag

The Red Flag is a satire site about a fictional scoring system that takes photos way too seriously.

## Local setup

Use Node.js 22 or newer and npm. With a lockfile present, run `npm ci`, then `npm run dev` and open <http://localhost:3000>. If the lockfile is missing, run `npm install` first.

Run `npm run lint`, `npm run typecheck`, and `npm run build` for verification. After a successful build, `npm start` serves the production build. The scaffold requires no credentials. A future server-side report integration will use the placeholder in [.env.example](.env.example).

## Current scope

Enter a first name and press Enter or use the arrow to begin Cheater Wrapped. Answer five questions, review the editable profile and play the Cheater Wrapped. Answers and one to five required photos stay in memory in this tab. [SPEC.md](SPEC.md) describes the planned playback, analysis and reporting features. See [observed checks](redflag-vault/runs/ACCEPTANCE.md) and the [project index](redflag-vault/_INDEX.md).
