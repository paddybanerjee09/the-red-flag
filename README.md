# The Red Flag

The Red Flag is a satire site about a fictional scoring system that takes photos way too seriously.

## Local setup

Use Node.js 22.18+ or 24 and npm. Run `npm ci`, then `npm run dev` and open <http://localhost:3000>.

Run `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build` for verification. After a successful build, `npm start` serves the production build. The scaffold requires no credentials. A future server-side report integration will use the placeholder in [.env.example](.env.example).

## Local vision lab

Open [/vision-test](http://localhost:3000/vision-test) during development. Choose or drop up to five still JPEG, PNG or WebP files. The local worker loads MediaPipe on demand. Use a modern browser with WebGL and OffscreenCanvas. No network services or model downloads are required once the local assets are present. The route returns 404 in production.

- Zoom with the wheel, pinch or +/−. Drag or use the arrow keys to pan. Press 0 to reset. Toggle each layer under the image.
- Select a measurement to see its anchors. The table compares this photo with the median and count of valid observations across the analysed photos.
- Hover, tap or enter a point index under Points. Two points give a pixel distance, three give the angle at the second point. Select the same point again to deselect it.
- Model shows inference times, transforms, coefficients and an in-memory raw view. Clear all releases the photos and worker. The lab performs no scoring.

See [measurement conventions](redflag-vault/features/photo-analysis/MEASUREMENTS.md) and [worker lifetime](redflag-vault/decisions/2026-12-12-vision-worker.md).

## Current scope

Enter a first name and press Enter or use the arrow to begin Cheater Wrapped. Answer four questions and review the editable profile. Answers and one to five required photos stay in memory in this tab. [SPEC.md](SPEC.md) describes the planned playback, analysis and reporting features. See [observed checks](redflag-vault/runs/ACCEPTANCE.md) and the [project index](redflag-vault/_INDEX.md).
