# The Red Flag

The Red Flag is a satire site about a fictional scoring system that takes photos way too seriously.

## Local setup

Use Node.js 22 or newer and npm. With a lockfile present, run `npm ci`, then `npm run dev` and open <http://localhost:3000>. If the lockfile is missing, run `npm install` first.

Run `npm run lint`, `npm run typecheck`, and `npm run build` for verification. After a successful build, `npm start` serves the production build. The scaffold requires no credentials. A future server-side report integration will use the placeholder in [.env.example](.env.example).

## Current scope

The home page introduces the satire with the supplied logo, slogan and a disabled question button. [SPEC.md](SPEC.md) defines the planned Player, Wrapped, photo analysis, and report generation. See [observed checks](redflag-vault/runs/ACCEPTANCE.md) and the [project index](redflag-vault/_INDEX.md).
