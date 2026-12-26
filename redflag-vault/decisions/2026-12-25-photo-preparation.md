---
id: photo-preparation
date: 2026-12-25
status: accepted
decision_key: wrapped-local-photo-preparation
tags: [photos, local, privacy, validation]
---

# Preparing camera photos for private reports

## Context

The owner requested adaptive PNG compression, precise error messages and offline verification of five supplied images together and individually. A small JPEG can become a much larger lossless PNG. A current phone can also capture a JPEG above the original 16 MP decoder limit.

## Decision

The [consumer still update](2026-12-26-consumer-stills.md) changes the picker limits, local copy thresholds and manual selection policy below. The normalization limits and timeout recovery remain in effect.

Retain the [local subject checks](2026-12-25-person-check.md), [private report controls](2026-12-25-repeat-luna.md) and existing stored-cost limits. Keep the full frame, orientation and contents of the approved preview. Only the owner initiates real transfers. No personal files, test identifiers, raw replies, private credentials or new public service belong in this change.

## Implementation choices for review

- Accept stills up to 12 MiB and 8,192 pixels on either side. Keep the 16 MP processing limit. For camera JPEGs only, the picker can accept up to 50 MP. Validate the encoded dimensions before native decoding and check again after orientation. Above 16 MP the picker prepares a smaller local PNG with the same aspect ratio, at most 2,048 pixels on the long edge and roughly 3.15 MP. Show the copy notice and dimensions. The original on disk is untouched. No other image is reduced.
- Use the same reviewed file throughout detection, subject selection, the manifest, playback and export. The server independently enforces input limits. Convert the reviewed file with adaptive PNG filtering and compression level 3. Strip metadata and preserve the oriented pixels after flattening transparency. No resizing after selection.
- Distinguish a PNG larger than 20,000,000 bytes from a combined set over 60 MiB. A single oversized image needs replacement or removal. A batch failure can be resolved by removing or replacing any contributing photo. Retain other valid checks. Changing a marker cannot reduce file size.
- A full-resolution conversion exceeded the earlier 12-second timeout under contention. Allow an individual private conversion up to 30 seconds within the existing 60 seconds for the whole batch. Show an explicit timeout before any provider request. Preserve selections and require fresh permission. Keep the independent generation deadline, cancellation and no automatic retries.
- Share immutable data URL strings between the SDK request snapshots. Keep editable request containers separate. A proven count-only failure releases its reservation. Preserve the hold on any unconfirmed generation outcome. Constrain generated arrangements to the eight usable entries per photo while validating and ranking older replies separately.

## Consequences

The camera copy reduces resolution only for JPEGs that exceeded the original pixel limit. A higher compressed byte count can still block a file. The local permission checks, grant declaration and estimates remain necessary. A successful offline run does not verify live provider acceptance or the returned writing.

## Affected files

[Picker](../../app/portrait.tsx), [container validation](../../lib/vision/still.ts), [decoder](../../lib/photo/decode.mjs), [normalizer](../../lib/photo/normalize.ts), [private service](../../lib/photo/service.ts), [photo recovery](../../app/PhotoStep.tsx), [provider adapter](../../lib/photo/personal-luna.ts), [observations](../../lib/photo/observations.ts) and [acceptance](../runs/ACCEPTANCE.md).
