---
id: photo-context
date: 2026-12-25
status: accepted
decision_key: wrapped-photo-context
tags: [feature, reports, privacy, testing]
---

# Checked composition and object arrangements

## Context

D122 compared a close-up, five gym photos and a bedroom. Orientation alone cannot establish a close crop. Two props in one frame do not establish where they are in relation to each other. D123–D129 extend the local report mock. All detections are synthetic.

## Decision

- D123 adds a checked tight crop independently of portrait, square or landscape orientation. A close crop requires a subject clearly filling the frame with little surrounding scene.
- D124 and D127 group a repeated arrangement once across two or more distinct photos in the current batch. Include only supporting photo numbers in final order. The group establishes a recurring arrangement. It cannot establish the same individual objects, precise placement or capture times. Repetition carries no extra score weight.
- D125 and D126 add phone, towel and bench to the existing features. Use only physical objects as endpoints for the four relations `on`, `beside`, `partly under` and `hanging over the edge of`. A phone can be partly under a book. The reverse describes a different arrangement. Only `beside` is symmetric.
- D128 requires an adequate photo and a present observation with at least 0.80 visibility for each accepted feature. Both objects and their arrangement must separately pass in the same photo. Omit uncertain details independently. Reject invalid fields, unknown IDs, duplicate relationships and invalid confidence values. Discard evidence text.
- D129 validates every proposed arrangement before ranking. Keep up to eight supported arrangements per photo in descending order of the arrangement’s visibility confidence. Break ties by the formatted label in ascending order. Keep every qualifying individual feature. Omission does not establish absence.

## Consequences

The [observation schema](../../lib/photo/observations.ts) supports 31 individual features and a structured arrangements list. Each arrangement names the item, relationship, anchor and visibility confidence. Format qualifying labels locally after checking the whole list. An empty list is valid.

[D138](2026-12-25-luna-batch.md) moves observations into the same reply as the report. Validate the available source labels against each numbered photo. Repetition is one motif across the supporting photos. Custom nouns may participate under the same endpoint and relationship checks. The [writing instructions](2026-12-25-luna-writing-prompt.md) and version 2 report now adapt to the requested partner count.

The mock cannot verify real photographs, assess the quality of the resulting copy or prove the writer has used every relevant source. Use the [batch limits](2026-12-25-luna-batch.md) and keep the preview-only production route. Live uploads and generation remain disabled.

## Affected files

[Analysis and labels](../../lib/photo/calibration.ts), [photo edition](../../lib/photo/edition.ts), [report](../../lib/photo/report.ts), [instructions](../../lib/photo/luna-prompt.ts), [sources](../../lib/photo/references.ts), [roles](../../app/roles.ts), [scenes](../../app/scene.ts), [story](../../app/story.ts) and offline tests.
