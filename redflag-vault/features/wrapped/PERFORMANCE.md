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

Keep the ten cards, reveals, sounds, controls, source photos and export quality. Reduce work in the time between a press and the next painted frame.

### First pass through release 4aa62ca

- Animating two inherited CSS colours over 900 ms forced the browser to repeatedly restyle the text, SVG, borders and background of two cards. Disabling just those transitions raised frame callbacks from 7.7 to 22.8 per second under CPU throttling. Hiding the outgoing copy alone yielded 7.8, hiding the marquee 5.6 and disabling the blur 6.5. The first pass resolved each palette once and faded a plain layer of the previous colour.
- A page scroll reset cost 17–178 ms per card. Suppressing only that reset transferred the delay to immediate focus (up to 149 ms). Suppressing both reduced layout count from 38 to 20. Resetting page scroll on entry, letting each card own its scroll and deferring focus removed the synchronous work.
- An outgoing copy replayed all its animations. The first pass stopped those animations and skipped the copy entirely on rapid changes and compact return visits. It also eliminated animated blurs and corner radii, switched puzzle dragging to transforms and avoided replaying answers.
- A player-local map cut the number of distinct image URLs from 18 to five per cycle. It releases the URLs when playback closes. The browser controls decoding and eviction. The source viewer and opt-in export retain the original reviewed data.
- Selection workers finish before playback. Navigation never requests another report. Only the share composer needs an export canvas.

## Consequences

| Playback profile | 95th percentile gap | Gaps above 50 ms | Worst gap | Style recalculation |
| --- | ---: | ---: | ---: | ---: |
| Desktop 1440 × 900, original | 131.9 ms | 27 | 479.2 ms | 1,639 ms |
| Desktop, first pass | 7.3 ms | 4 | 215.0 ms | 393 ms |
| Phone 390 × 844, 4× CPU slowdown, original | 229.2 ms | 54 | 409.7 ms | 4,208 ms |
| Phone, 4× CPU slowdown, first pass | 20.7 ms | 19 | 222.3 ms | 1,938 ms |

With 1,050 ms between presses in the first pass, desktop recorded 15 gaps above 50 ms (7.2 ms p95, 430.6 ms maximum), and the throttled phone profile recorded 28 (20.9 ms p95, 374.9 ms maximum). Only compare counts across equal test durations.

### Follow-up on the 19 long gaps

A gap is a delay between browser animation callbacks. Multiple gaps can happen on one card. The updated test also counts missed 60 Hz budgets (16.67 ms with 0.1 ms tolerance for rounding), identifies the worst gap after each input and counts how many presses had a gap over 50 ms. A 95th percentile dominated by quiet frames can hide one bad frame on every press.

| Evidence from the phone profile | Change |
| --- | --- |
| A timeline trace of the initial release recorded 37 layouts. The longest tasks included 49–98 ms of layout and one 155 ms major garbage collection. Disabling every animation still left 9 gaps over 50 ms in a separate run. | Retain completed cards, their rendered text and their own palettes for at most ten cards. Memoize the contents. Drop unfinished games and clear retained results on replay, exit and conclusion. |
| Retaining the DOM alone left 21 long gaps in one test. A trace with motion off still showed style updates as long as 114 ms. Applying `inert` to whole slides propagated style changes to text and SVG descendants. | Move inactive cards outside the clipped stage. Hide them from assistive technology and remove only their controls from Tab order. Move focus before hiding a focused slide. Only keyboard navigation requests focus in the new card. |
| Chrome reported 36 layout invalidations each for the backdrop and the counter spans as visibility changed in 18 steps. The sibling selector for nearby cards also invalidated earlier sections. | Pre-layout the counter and use a fixed palette on each backdrop. Identify neighbors directly. Request layers for the current and adjacent scenes. Announce the position through the progress indicator. |
| Even with navigation blocked, the global press transform caused 36 layouts in 18 touchscreen taps. Blocking just the press styling and enabling touch manipulation brought the control to zero layouts. | Remove navigation button scaling on press. Keep swipe, hold, keyboard, touch and scrolling. |
| Disabling navigation sound gave no consistent improvement. | Keep sound. On compact screens, cut directly to the new card, stop background motion, omit the scrolling lettering and skip decorative shards. Keep the game timeline and first result reveal. Larger screens retain a short entrance. End ambient animations once a completed scene is left. |

These comparisons are diagnostic runs on the same harness. Their counts vary with host load. Chrome also recorded gaps when a touch was intercepted before navigation, so the harness and the host contribute timing noise. No claim of sustained physical-device frame rate follows from synthetic averages.

### Follow-up verification

The first two rows repeat the earlier button-click benchmark. The next two use Playwright touchscreen taps at the control centres. The phone viewport uses 2× pixel density. CPU slowdown does not simulate the bandwidth, thermal limits or GPU of a handset.

| Profile, 18 changes | 95th percentile | Gaps over budget / intervals | Gaps above 50 ms | Worst gap | Layouts | Style recalculation |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Desktop, click | 7.2 ms | 14 / 935 | 4 | 146.0 ms | 1 | 179.4 ms |
| Phone, click, 4× slowdown | 7.1 ms | 17 / 954 | 8 | 76.5 ms | 0 | 155.2 ms |
| Phone, touch, normal CPU | 7.2 ms | 8 / 950 | 4 | 173.5 ms | 0 | 50.1 ms |
| Phone, touch, 4× slowdown | 13.9 ms | 26 / 854 | 9 | 201.5 ms | 0 | 164.7 ms |

The 4× click run spent 92% less time recalculating styles than the first pass. Its eight long gaps occurred across eight inputs. At 4× slowdown, 26 intervals in the touch run exceeded the 60 Hz budget. The worst touch gap followed the move back to the excuse card. All profiles reused the five local image URLs.

### Remaining delays

- Chrome's GPU trace on desktop showed a 236 ms raster flush on the GPU thread. The longest renderer main-thread task in that trace took 26 ms. An immediate second cycle in another desktop trace had no gaps over 50 ms. The initial drawing cost varied strongly between sessions.
- A throttled phone trace still captured a 104 ms task involving painting and style work and an 81 ms timer task that included click dispatch. A second cycle still had six long gaps. Removing portrait filters, shadows and blur, stacking hidden slides in place or combining both changes yielded 6, 7 and 7 long gaps in one comparison. The normal build had 3 in that comparison. There was no consistent case for removing those graphics.
- The intervals measure browser animation callbacks in headless Chrome on a high-refresh host. They include idle time and automation overhead. Verify frame delivery on a physical phone before claiming a sustained 60 fps. Trace a first playthrough as well as a repeat cycle on that device before allocating additional full-screen layers. Retaining a texture for every slide could increase memory pressure on phones.

### Repeat run and input latency

After the browser suite, the same build produced 7 desktop and 21 throttled phone gaps over 50 ms using scripted clicks. On the phone profile all 18 changes had at least one such gap. The worst reached 368.1 ms. Layout stayed at zero, style recalculation rose to 475.9 ms and script time rose from 466.7 to 1,397.3 ms. Other applications were using several CPU cores when checked afterwards. Host load was uncontrolled, so the long-gap count should not serve as a fixed performance threshold.

The touchscreen repeat produced 4 long gaps at normal speed and 16 at 4×. Chrome Event Timing recorded all 18 clicks in each profile. At normal speed median input delay was 12 ms, event processing 3 ms and the remaining time to presentation about 35 ms. The slowest click, entering the location card, took 264 ms with about 240 ms after the handler. At 4× the respective medians were 41, 14 and 58.5 ms. Chrome rounds durations and reports only events at or above the 16 ms threshold in this test. The remainder includes browser work, scheduling and waiting for display. It cannot be attributed entirely to the GPU.

In a separate 4× click comparison, intercepting the clicks before navigation produced zero long gaps at both ends of the run. The first active cycle had 6 long gaps (152.7 ms maximum). Suppressing the card and backdrop entirely while changing slides produced 2 (97.1 ms maximum). The repeat with graphics restored had 2 (62.6 ms maximum). The controls implicate the work of changing scenes. The spread between runs also shows why the initial reduction from 19 to 8 is not a guarantee.

### Reproduce

1. Run `npm run build` and start the production server on loopback with `npm start -- -H 127.0.0.1`.
2. In a second terminal set `$env:BASE_URL='http://127.0.0.1:3000'` and run `npm run test:wrapped-perf`. Use `-- --details` for long-frame entries and per-step worst gaps, `-- --settled` for 1,050 ms between presses, or `-- --touch --details` for touchscreen input and click timing at the phone viewport with 1× and 4× CPU profiles. Use a quiet machine and the same Chrome channel on both builds.
3. For interaction coverage run `npm run test:browser` against the ordinary production server. Keep CPU-intensive tools out of timing runs. The browser suite also checks the first reveals, pause, keyboard, touch, replay, source photos and sharing.

## Affected files

[Player](../../../app/wrapped.tsx), [motion styles](../../../app/wrapped.css), [portrait resource lifetime](../../../app/portrait.tsx), [timing harness](../../../tests/wrapped.performance.mjs), [browser harness](../../../tests/wrapped.browser.mjs) and [verification record](../../runs/ACCEPTANCE.md).
