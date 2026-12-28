---
id: wrapped-performance
date: 2026-12-26
status: active
tags: [wrapped, playback, performance, testing]
---

# Wrapped playback performance

## Context

Repeated taps through an existing Wrapped produced visible pauses on desktop. The test separates playback from the photo review and report request. A production Chrome session used five generated 2,048 × 2,048 PNGs, the normal player and a simulated report. All seven answers were revealed once with reduced motion. With motion restored, the test pressed Previous nine times and Next nine times at 350 ms intervals, then allowed 850 ms to settle. It checked the order of all 18 destinations.

## Decision

Keep the nine cards, reveals, sounds, controls, source photos and export quality. Reduce work in the time between a press and the next painted frame.

### Where the time went

- **Palette changes.** The old player animated two inherited CSS colour properties over 900 ms. That repeatedly changed the inputs to text, SVG, borders, blended backgrounds and both cards. In the same throttled comparison, disabling only those transitions raised animation callbacks from 7.7 to 22.8 per second. Hiding the outgoing copy alone yielded 7.8, hiding the marquee 5.6 and disabling the blur 6.5. Timing varies, but the inherited animation was the clearest individual cost. The replacement resolves each palette once and fades a plain layer of the previous colour.
- **Forced layout.** In a separate throttled run after the first fixes, a page scroll reset took 17–178 ms per card. Suppressing that reset alone transferred the work to immediate focus, which took up to 149 ms. The diagnostic with both calls suppressed cut layouts from 38 to 20. The player now resets the page on entry, lets each card own its scroll and moves focus after a paint if the user hasn't moved it elsewhere.
- **Overlapping animation.** A new copy of the departing card used to restart all its animations. Now the copy is inert and still inside, and an interrupted transition drops the copy entirely. A return visit skips the answer animation. At widths up to 600 px or heights up to 510 px, a step back or return to a revealed answer uses the lighter transition even after a pause. During rapid changes the card moves for 200 ms. The decorative portrait fades back in when the user settles on a card. The player also avoids two large animated blurs, the grain overlay and animation of large corner radii. The progress meter scales and the puzzle piece translates without changing layout on each pointer move.
- **Photo reuse.** The same five files produced 18 distinct image URLs during a measured cycle. A player-local map keeps five through replay and the conclusion, then revokes them on close. This reduces duplicate resource requests. The browser decides when to decode and evict pixels. The source viewer and opt-in export retain the original reviewed data.
- **Background work.** The selection workers finish before playback. The card navigator never requests another report. The share canvas is created only when the composer mounts. Removing those capabilities would not address these measured navigation costs.

## Consequences

| Playback profile | Avg. frame callbacks/s | 95th percentile gap | Gaps above 50 ms | Worst gap | Style recalculation |
| --- | ---: | ---: | ---: | ---: | ---: |
| Desktop 1440 × 900, before | 24.6 | 131.9 ms | 27 | 479.2 ms | 1,639 ms |
| Desktop 1440 × 900, optimized | 121.9 | 7.3 ms | 4 | 215.0 ms | 393 ms |
| Phone 390 × 844, before | 9.5 | 229.2 ms | 54 | 409.7 ms | 4,208 ms |
| Phone 390 × 844, optimized | 85.9 | 20.7 ms | 19 | 222.3 ms | 1,938 ms |

These are individual runs. In an intermediate build the first step back from the summary still took as long as 486 ms on the phone profile. A separate slower run showed the scroll-position read and DOM copy themselves usually took under 10 ms. Disabling that read did not improve the result. A Chrome trace showed long style, layout and painting tasks as the scene changed. The compact return path reduces the work of rendering the entire extra scene. The final measured worst gap was 222.3 ms. Some changes still missed several frames. No single event accounted for all remaining delays.

A second check on the optimized build left 1,050 ms between presses. Desktop had a 7.2 ms 95th percentile and a 430.6 ms maximum. The throttled phone profile had a 20.9 ms 95th percentile and a 374.9 ms maximum. This longer run included 15 desktop and 28 phone gaps over 50 ms. Longer pauses between inputs give each transition time to run its full sequence. Counts from different durations are not directly comparable.

Frame intervals come from requestAnimationFrame in headless Chrome. Lower is better. The 95th percentile is the interval at or below which 95% of samples fell. The second profile uses a phone viewport, 2× pixel ratio and Chrome's 4× CPU slowdown. It does not simulate a particular mobile GPU, memory limit or thermal state. Browser callbacks can exceed the actual display refresh rate. The results describe this test machine and workload.

### Further options

If a physical phone still stalls, record a cold first reveal and a repeat visit separately. Check for image decoding or GPU memory pressure before introducing smaller decorative thumbnails. Keep original files for the source viewer and opt-in export. If painting the backdrop dominates, compare a stationary backdrop during the full reveal with the same timing and controls. The current changes preserve the moving first reveal.

### Reproduce

1. Run `npm run build` and start the production server on loopback with `npm start -- -H 127.0.0.1`.
2. In a second terminal set `$env:BASE_URL='http://127.0.0.1:3000'` and run `npm run test:wrapped-perf`. Add `-- --details` for Chrome long-frame entries or `-- --settled` for 1,050 ms between presses. Use a quiet machine and the same Chrome channel on both builds.
3. For interaction coverage run `npm run test:browser` against the ordinary production server. Keep CPU-intensive tools out of timing runs. The browser suite also checks the first reveals, pause, keyboard, touch, replay, source photos and sharing.

## Affected files

[Player](../../../app/wrapped.tsx), [motion styles](../../../app/wrapped.css), [portrait resource lifetime](../../../app/portrait.tsx), [timing harness](../../../tests/wrapped.performance.mjs), [browser harness](../../../tests/wrapped.browser.mjs) and [verification record](../../runs/ACCEPTANCE.md).
