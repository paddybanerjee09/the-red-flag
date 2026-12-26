---
id: ui-guide
date: 2026-12-26
status: active
tags: [design, ui, accessibility, copy]
---

# TheRedFlag
## UI/UX & Art Direction Bible

**Slogan:** Don't get your hopes up.

**Design philosophy:** Controlled chaos.

**Core aesthetic:** Spotify × Spotify Wrapped × Swiss graphic design × Low-poly minimalism × Computer-vision aesthetics.

---

# 1. Creative Vision

TheRedFlag is an interactive relationship experience that transforms a short user experience into a highly personalized, visually expressive Wrapped presentation.

The interface should communicate personality before functionality. Every screen should feel intentionally designed, rather than assembled from generic UI components.

The experience should follow an emotional progression:

**Curiosity → Engagement → Anticipation → Suspense → Surprise → Humour → Sharing**

The website should feel like entering an experience, not completing a form.

## 1.1 Design pillars

- **Expressive:** Oversized typography, saturated colours, unconventional compositions and memorable graphics.
- **Fluid:** Every significant interaction should have a deliberate motion response.
- **Playful:** Humour, absurdity and unexpected reveals should permeate the experience.
- **Immersive:** Each stage should feel like a continuation of the previous stage.
- **Minimal but detailed:** Avoid unnecessary interface clutter while maintaining rich visual compositions.
- **Shareable:** The final experience should naturally produce visually appealing social content.
- **Deadpan:** Treat the premise with the seriousness of a research proposal. Let the reader notice the absurdity. Apply the voice guidance in [SPEC.md](../../SPEC.md) across every screen and export.

## 1.2 What to avoid

- Generic AI SaaS dashboards.
- Excessive glassmorphism.
- Repetitive rounded rectangular cards.
- Plain HTML-style questionnaires.
- Corporate illustrations.
- Excessive gradients without visual purpose.
- Static results pages containing paragraphs of analysis.
- Identical layouts across every Wrapped slide.
- Animations that feel disconnected from user actions.
- Fake scientific confidence indicators or unsupported behavioural predictions.

TheRedFlag should look like a creative studio designed an entertainment product, not like an AI model generated a dashboard.

---

# 2. Visual Identity

## 2.1 Logo

Use the established TheRedFlag wordmark with the low-poly red flag integrated into the capital R.

Retain the following identifying characteristics:

- Bold geometric typography.
- Red colouring for “Red.”
- Contrasting typography for “The” and “Flag.”
- Faceted red flag.
- Computer-vision-inspired corner brackets.
- Slogan: “Don't get your hopes up.”

Create four logo configurations:

1. Full wordmark with slogan.
2. Wordmark without slogan.
3. Standalone flag icon.
4. Compact flag icon with viewfinder brackets.

On dark backgrounds, change the charcoal portions of the wordmark to off-white while preserving the red elements.

The flag icon should also function as the favicon, loading indicator and recurring animated brand element.

## 2.2 Colour system

The standard website uses a dark foundation. The Wrapped introduces a substantially broader, more expressive palette.

### Foundation colours

| Token | Hex | Usage |
|---|---|---|
| Background | #090909 | Main page background |
| Surface | #141414 | Elevated sections |
| Surface Elevated | #202020 | Interactive components |
| Border | #303030 | Subtle separators |
| Primary Text | #F8F5EF | Main typography |
| Secondary Text | #A5A5A5 | Supporting information |
| Brand Red | #E60019 | Primary brand accent |
| Hot Red | #FF3B4E | Expressive graphics |

### Wrapped colours

| Colour | Hex |
|---|---|
| Electric Pink | #FF479E |
| Acid Yellow | #E5FA45 |
| Electric Purple | #8957FF |
| Burnt Orange | #FF7433 |
| Cobalt Blue | #405CFF |
| Deep Burgundy | #680D2B |
| Warm Cream | #FFF1D6 |
| Electric Mint | #56F5B2 |

## 2.3 Colour application

The website should be approximately 75% dark neutral colours, 15% typography and 10% expressive accents.

The questionnaire should progressively introduce more colour as the user advances.

The Wrapped should invert this philosophy. Every slide may have its own dominant colour, with typography and illustrations selected for maximum contrast.

Preferred combinations:

- Hot red + warm cream.
- Electric pink + burgundy.
- Acid yellow + near-black.
- Electric purple + cream.
- Cobalt blue + acid yellow.
- Orange + burgundy.
- Warm cream + brand red.

Use two or three dominant colours per composition. Do not use the entire palette simultaneously.

Use near-black text on bright backgrounds where appropriate. Verify all functional text combinations against WCAG AA contrast requirements.

---

# 3. Typography

Typography is the primary visual medium of TheRedFlag.

The app should frequently use text as an illustration rather than merely placing information inside illustrations.

## 3.1 Font families

**Primary display font: Space Grotesk**

Used for headlines, Wrapped statements, statistics and promotional typography.

**Primary interface font: Inter**

Used for buttons, descriptions, questionnaire options, navigation and supporting information.

**Experimental display font: Barlow Condensed**

Used selectively for oversized numbers, compressed headlines and particularly dramatic Wrapped reveals.

**Technical font: JetBrains Mono**

Used sparingly for section labels, progress indicators and system messages.

Do not use every font on every screen.

## 3.2 Typography scale

| Element | Desktop | Mobile |
|---|---:|---:|
| Hero display | 96–144px | 52–76px |
| Wrapped statistics | 140–220px | 88–140px |
| Wrapped headlines | 64–100px | 36–60px |
| Page headings | 48–64px | 32–44px |
| Section headings | 28–40px | 24–32px |
| Body text | 16–18px | 16px |
| Supporting text | 14px | 14px |
| Technical labels | 11–12px | 11–12px |

Use responsive fluid typography rather than relying exclusively on fixed sizes.

## 3.3 Expressive typography rules

- Headlines may extend beyond the viewport as decorative elements.
- Words may rotate, stretch, repeat, overlap or follow geometric paths.
- Individual words may be highlighted with a contrasting colour.
- Numbers should occupy substantial screen space during major reveals.
- Text may enter the screen one word or line at a time.
- Essential information must remain readable.
- Decorative text may be cropped; functional text must never be unintentionally cropped.

---

# 4. Graphic Language

TheRedFlag uses a reusable library of graphical motifs to create consistency without repeating layouts.

## 4.1 Primary motifs

### Low-poly flag

The signature graphic element.

The flag can:

- Unfold from a triangular shape.
- Wave using articulated polygon segments.
- Multiply into repeating patterns.
- Fragment into smaller geometric pieces.
- Expand into a full-screen transition.
- Collapse into the brand icon.

### Viewfinder brackets

Four angular corner brackets inspired by computer-vision interfaces.

Use them to frame illustrations, optional user-selected portraits, typography and story reveals.

They must not imply that a photograph is being scientifically assessed for trustworthiness.

### Polygon fragments

Irregular triangles, diamonds and angular shards derived from the flag.

Use them for:

- Background decoration.
- Screen transitions.
- Reveal animations.
- Accent illustrations.
- Abstract visual storytelling.

### Distorted grids

Perspective grids, coordinate lines and geometric meshes can establish a technological aesthetic.

These are decorative and should not resemble fabricated evidence.

### Repeating typography

Words such as RED FLAG, CAUGHT, PLOT TWIST and THE RECEIPTS may repeat across the background as large graphic patterns.

### Graphic stickers

Create a reusable sticker pack containing:

- Red flags.
- Broken hearts.
- Warning triangles.
- Stars and sparkles.
- Chat bubbles.
- Notification symbols.
- Eyes.
- Question marks.
- Lightning bolts.
- Comic-style stamps.

Sticker illustrations should be flat, bold, slightly irregular and occasionally faceted.

## 4.2 Textures

Use subtle grain, halftone patterns, checkerboards, diagonal stripes and paper-like textures.

Textures should add depth to flat compositions without making the interface visually noisy.

Avoid photorealistic 3D graphics as the dominant aesthetic.

---

# 5. Layout System

## 5.1 Responsive grid

Desktop:

- 12-column grid.
- Maximum standard content width of 1440px.
- Horizontal page padding of 64–96px.
- Generous section spacing.

Tablet:

- 8-column grid.
- Horizontal padding of 32px.

Mobile:

- 4-column grid.
- Horizontal padding of 20–24px.

The Wrapped should use its own full-screen composition system rather than being constrained by the standard website grid.

## 5.2 Spacing tokens

Use a consistent spacing scale:

4, 8, 12, 16, 24, 32, 48, 64, 96, 128px.

## 5.3 Shape language

- Primary buttons: fully rounded.
- Secondary buttons: fully rounded or subtly rounded.
- Interactive cards: 16–24px corner radii.
- Small elements: 8px corner radii.
- Editorial graphics: sharp angular edges.
- Wrapped backgrounds: generally full bleed.

The contrast between rounded functional elements and sharp expressive graphics is intentional.

Do not place every piece of information inside a card.

## 5.4 Desktop and mobile acceptance criteria

- At 1024 CSS px and wider, use the 12-column grid to give the homepage hero separate copy and artwork areas. Start with five columns for the headline, supporting copy and actions, and seven for the oversized flag and its surrounding graphics. Use the available content width up to the existing 1440px cap. Keep supporting copy around 45–65 characters per line. Let hero and closing-section backgrounds span the viewport, including on ultrawide monitors.
- At 768–1023 CSS px, use the eight-column tablet grid. Keep the two hero areas side by side only while the headline and actions fit comfortably. Stack them when either area becomes cramped.
- Below 768 CSS px, stack the main content in reading order using the four-column mobile grid. Keep the primary action easy to reach, scale the flag to the available width, and let the hero grow vertically when content or text scaling requires it. Use the lower end of the gutter range on the smallest screens.
- On desktop, arrange the preview posters and the three “How it works” blocks across multiple columns. On mobile, keep the swipeable preview and stack the explanatory blocks. Keep every action available by keyboard and touch, with visible focus and 44 × 44px touch targets.
- Run Wrapped full screen on every device, filling the dynamic viewport with each card's own colours. On landscape screens, split a card into the question on the left and the reveal on the right. On portrait screens, stack them. Keep controls clear of safe-area insets, and let a card scroll rather than clip when its content is taller than the screen.
- Review the homepage at 320, 390, 768, 1024, 1440 and 1920 CSS px, in phone landscape and at 200% desktop zoom. At 1440 and 1920px, verify that the flag and content occupy distinct areas of the hero and that side space contributes to the composition. At narrow widths and high zoom, verify that the copy and controls stay readable, decorative overflow creates no page-level horizontal scrolling, and every action remains reachable.

---

# 6. Motion Design System

Motion is a fundamental part of the product identity.

Animations should convey relationships between elements, direct attention, reward interactions and establish anticipation.

## 6.1 Motion characteristics

Motion should feel:

- Responsive.
- Elastic.
- Continuous.
- Rhythmic.
- Occasionally theatrical.
- Never sluggish.

The website should use subtle motion. The questionnaire should use expressive motion. The Wrapped should use cinematic motion.

## 6.2 Duration standards

| Animation | Duration |
|---|---:|
| Button hover | 120–180ms |
| Button press | 80–120ms |
| Selection feedback | 180–250ms |
| Card entrance | 250–400ms |
| Modal transition | 250–350ms |
| Questionnaire transition | 350–500ms |
| Page transition | 400–600ms |
| Wrapped slide transition | 500–800ms |
| Major reveal | 800–1500ms |
| Decorative background loop | 6–15 seconds |

## 6.3 Easing

Use ease-out curves for entrances and ease-in curves for exits.

Recommended entrance curve:

`cubic-bezier(0.22, 1, 0.36, 1)`

Recommended expressive curve:

`cubic-bezier(0.34, 1.56, 0.64, 1)`

Use spring animations for physical-feeling interactions such as answer selection, button presses and sticker movement.

## 6.4 Animation primitives

Build a reusable library containing:

- Fade.
- Slide.
- Scale.
- Text stagger.
- Character reveal.
- Number count-up.
- Polygon wipe.
- Rotational entrance.
- Mask reveal.
- Parallax.
- Shape morph.
- Sticker pop.
- Marquee.
- Progress fill.
- Shared-element transition.

Complex animations should be built from combinations of these primitives.

## 6.5 Signature transition: Flag Wipe

A small red polygon expands from the selected button or screen edge.

It unfolds across the viewport using several triangular panels, fills the screen and reveals the next scene as the panels retract.

Use this transition at major milestones:

- Homepage → experience.
- Questionnaire → intermission.
- Intermission → Wrapped.
- Wrapped → final summary.

Do not use it between every ordinary questionnaire question.

## 6.6 Motion restrictions

- Never introduce artificial delays merely to showcase animations.
- Users should be able to interrupt or skip long sequences.
- Avoid aggressive flashing and strobing.
- Never animate content at the expense of readability.
- Respect `prefers-reduced-motion`.
- Avoid unnecessary layout shifts.

---

# 7. Website Architecture

The app supports the questionnaire and local photo previews. The browser suite exercises the complete journey with simulated services.

Landing page → Start → Questionnaire → Photo analysis → Wrapped → Summary → Share or replay.

Recommended routes:

- `/` — Homepage.
- `/experience` — Interactive experience.
- `/wrapped` — Animated presentation.
- `/results` — Static summary.
- `/about` — Purpose, methodology and data handling.
- `/privacy` — Data handling and privacy information.

The questionnaire should operate as a continuous experience rather than visibly reloading between pages.

No account creation should be required for the initial experience.

---

# 8. Homepage Design

## 8.1 Navigation

Use a minimal horizontal navigation bar.

Left:

- TheRedFlag wordmark.

Right:

- How It Works.
- About.
- Start Experience button.

The navigation should initially sit against a transparent dark background and gain a solid surface when scrolling.

On mobile, prioritize the logo and primary CTA.

## 8.2 Hero section

The hero should occupy approximately one viewport.

Primary headline:

**EVERYONE'S GOT A RED FLAG.**

Supporting copy:

“Turn your suspicions into a personalized Cheater Wrapped.”

Primary CTA:

**Find my red flags**

Secondary CTA:

**See a preview**

The composition should include an oversized low-poly red flag occupying one side of the screen.

Behind the flag, incorporate viewfinder brackets, faint grids, floating polygon fragments and enormous partially cropped typography.

### Hero animation

1. The page fades in from near-black.
2. The flag assembles from several triangular fragments.
3. The headline appears line by line.
4. The supporting text fades upward.
5. The primary CTA scales smoothly into position.
6. Decorative shapes continue subtle ambient movement.

On desktop, the flag may respond slightly to pointer movement.

On mobile, use a lightweight ambient loop instead.

## 8.3 Wrapped preview section

Heading:

**Your love life. Wrapped.**

Display three or four overlapping preview cards resembling a collection of editorial posters.

Example cards:

- Your Dating Archetype.
- Your Signature Red Flag.
- Your Plot Twist Index.
- Your Romantic Era.

Each card should have a different dominant background colour, graphic treatment and typographic composition.

Hovering or focusing on a card should bring it forward and slightly straighten its rotation.

Mobile users should be able to swipe through the previews.

## 8.4 How it works

Use three large editorial blocks rather than small generic feature cards.

**01 — Make it personal**

Enter a first name.

**02 — Tell us about yourself**

Answer a short series of entertaining relationship questions.

**03 — Get wrapped**

Watch your dating storyline unfold.

Each stage should have an accompanying graphic derived from the brand motif library.

## 8.5 Closing section

Use a full-width brand-red or warm-cream background.

Oversized headline:

**STILL CURIOUS?**

Supporting line:

“Don't get your hopes up.”

CTA:

**Start my Wrapped**

Include a large flag that partially extends beyond the edges of the section.

## 8.6 Footer

The footer should be concise.

Include the wordmark and slogan. Keep About and privacy information easy to find.

Avoid a large corporate-style multi-column footer.

---

# 9. Experience Introduction & Portrait Personalization

The experience begins with a short full-screen introduction.

Suggested headline:

**Let's make this personal.**

Collect a first name on the homepage. Ask “How old is NAME?” and require whole years from 18 through 125. Block invalid ages. Back during an edit restores the saved profile. Offer Male, Female and Other for gender, then Male, Female, Both and Other for attraction. Use the supplied attraction answer in the combined mock request. Saving a changed answer requires **Update Wrapped** and renewed permission. Use the first name until “I am NAME” is selected. Apply that choice to edits, profile, scenes and summary. Require the photo edition after the relationship reply.

Before the first photo selection in a run, ask the uploader “Are you 18 or older?” in a modal. Focus the heading and leave both answers unselected. Back and Escape preserve the answers. An underage declaration clears the run. Keep the picker, drop zone and camera unavailable until the uploader confirms adulthood.

## 9.1 Portrait interface

Create a large portrait area containing:

- Four viewfinder brackets.
- File selection, drag and drop, or **Take a photo** with a live preview, Flip, Capture and Cancel.
- A geometric animated border.
- A small image-preview area.
- Retake, replace and remove controls.

When a picture is selected:

1. The viewfinder brackets contract around the image.
2. The image scales into position.
3. A decorative grid briefly sweeps across the portrait.
4. A small flag appears to confirm completion.

Label this interaction as portrait preparation, not behavioural analysis.

### On-device photo review

Show the picker limits of 64 MiB and 72 MP. Identify browser-dependent formats and explain the 16,384-pixel edge limit on error. For a [local copy](../decisions/2026-12-26-consumer-stills.md), show a full-frame PNG notice before checking and the prepared dimensions beside the numbered item at review. Keep single PNG failures on the affected item. Show combined failures above the set. Preserve unaffected checks and require new permission after a timeout.

For multiple photos, ask the uploader to check that the same person is selected in each frame. Keep the full photo in its original proportions. Overlay numbered rings on suggestions with matching numbered buttons and pressed states. Auto-select one face only when there is no evidence of another person. Otherwise require a choice. When the photo has no numbered face, show “Tap the person you mean.” Allow tapping the photo to override a suggestion. A tap inside the selected ring places a marker there. Choose the matching numbered button to restore the suggestion. Show a marker. Enter places it and the arrow keys move it by 1%, or 10% with Shift. Keep Retry for technical errors and retain Replace and Remove. See [face suggestions](../decisions/2026-12-25-face-suggestions.md).

Apply the [local person check](../decisions/2026-12-25-person-check.md) to every retained photo. Accept a marker outside the suggestions. Allow a manual choice when neither detector finds anyone. For a uniform frame show “This photo appears blank. Replace or remove it.” For a technical failure show “Photo check unavailable. Try again.” with Retry. Preserve the other selections and block submission until all photos have a selection. Keep refusal, incomplete response and validation messages distinct. Never display raw model diagnostics.

Keep the controls on the photo screen. On loopback, offer **Check photos on this device** after permission. Show the selection status beside the image. Keep the manual marker visible and announce its position. End with “Photo review complete. Report generation is unavailable.” when ready. This is the ordinary Next.js review. The [private launcher](../decisions/2026-12-25-repeat-luna.md) instead adds the reviewed answers, image details, any group or manual positions, both transfers and separate permission and grant declarations. Require both again for each new submission. After checks, keep **Generate** visible in gray while disabled. List the current photo numbers needing a subject and update the list after every change. Enable **Generate** only for a complete selection and explicit confirmations. Keep Enter from initiating a transfer. Display errors above the retained selections. Checking availability must never send the photos. In the simulated report flow only, after Analyze photos, require Continue once all displayed files have a selection. Clear permission on a target or file change and show the session-expiration message if a new approval is needed after expiry. Keep other valid reviews intact.

## 9.2 Privacy

Show [Report a problem](../decisions/2026-12-25-local-problem-form.md) beside Back only on the idle loopback photo screen. Focus the dialog heading on open. Keep the local preview notice visible above four unselected radio choices. Display the optional description with a 500-character counter and privacy guidance. Enable Test submission after a choice. On completion, focus Close and associate it with the confirmation. Restore focus to the opener on dismissal. Use two columns on wide, short screens and one on phones in portrait.

Require one to five photos from files or the camera. Explain that previews stay in this tab. The regular Next route keeps uploads and generation disabled even if credentials are configured. The uploader’s age declaration is self-reported and does not establish someone else’s permission.

In the simulated flow, show the [conditional disclosure](../decisions/2026-12-25-mock-disclosure.md) above the original permission checkbox. State that no photos are sent to OpenAI. Keep the purpose, exact age and attraction visible. Make the remaining details keyboard accessible without changing consent. Require the exact subject age from the eligibility check in the mock questionnaire. See the [eligibility decision](../decisions/2026-12-24-adult-photo-eligibility.md) for the server boundary. Clear consent on selection changes. After a [sitewide stop](../decisions/2026-12-25-mock-emergency-stop.md), keep the selections and clear permission. Show the existing unavailable or uncertain-result warning above the photos. Rechecking permission alone must never start a submission. Show progress through local processing, photo analysis and report generation. Open Wrapped directly when the report is ready. Offer Back and retry on failure.

Keep landmark coordinates out of requests. The [local mock](../decisions/2026-12-25-luna-batch.md) includes the entered first name and exact questionnaire answers. Present one report for the selection. Keep profile editing accessible from the first card and the summary. Any saved answer change requires fresh permission and an updated report.

Do not use facial geometry, body posture, perceived attractiveness or other physical characteristics to assign behavioural or personality judgments.

Do not include a portrait in exported content without explicit user selection.

---

# 10. Questionnaire Design

The questionnaire should feel like an interactive personality game rather than a survey.

## 10.1 Structure

Show five steps in order. Ask about age, gender, attraction, relationship and photos. The uploader prompt is separate from the five progress segments.

For extended questionnaire formats, target approximately 8–12 questions, completed within 1–2 minutes.

Display one question per screen.

Use a combination of:

- Multiple-choice questions.
- Illustrated answer selections.
- Two-option decisions.
- Selectable preference cards.
- Occasional short text responses.

Avoid requiring long written responses.

Include a skip option for optional or uncomfortable questions.

## 10.2 Screen anatomy

Top:

- Compact brand icon.
- Segmented progress indicator.
- Question number.
- Exit button.

Middle:

- Small category label.
- Large question headline.
- Optional decorative illustration.
- Answer choices.

Bottom:

- Back.
- Continue.
- Supporting microcopy where necessary.

On desktop, use a centred content column approximately 640–800px wide.

On mobile, make use of the full available width.

## 10.3 Question example

**Who is NAME into?**

- Male
- Female
- Both
- Other

Each option should have its own subtle icon or expressive visual treatment.

The tone should encourage self-recognition and humour without shaming users.

## 10.4 Answer card states

**Default:** Dark surface, off-white text, subtle border.

**Hover:** Surface lightens, border becomes more prominent, card scales to approximately 1.015.

**Pressed:** Card scales to approximately 0.98.

**Selected:** Saturated accent background or strong accent border, visible checkmark and spring animation.

**Unselected after selection:** Other options remain legible but become visually less prominent.

**Keyboard focused:** Visible, high-contrast focus ring.

## 10.5 Progress indicator

Use horizontally arranged progress segments.

Completed segments use brand red or the current section accent.

The active segment may gently expand or pulse once when the question changes.

Include explicit progress text, such as “Question 4 of 5.”

Do not rely exclusively on colour.

## 10.6 Question transitions

When continuing:

1. The selected answer receives confirmation feedback.
2. Current question and answers slide left while fading.
3. Background shapes subtly change orientation.
4. The next question enters from the right.
5. Its answers appear with a short stagger.

When navigating backward, reverse the directional motion and restore the previous answer.

Transitions should communicate spatial continuity.

## 10.7 Progressive visual intensity

Apply the final-question treatment to the photo step. For longer questionnaires, use the following progression.

Questions 1–3:

Minimal dark interface with subtle red accents.

Questions 4–6:

Introduce brighter accent colours and more prominent graphics.

Questions 7–9:

Increase visual energy using expressive typography and bolder compositions.

Final question:

Introduce a distinctive accent colour and a more dramatic completion interaction.

The interface should visually build toward the Wrapped.

## 10.8 Questionnaire microcopy

Use deadpan copy throughout onboarding. After relationship confirmation, show the chosen answer, a typing indicator and an incoming reply on a dedicated screen. When the reply is empty, proceed directly to the uploader prompt or, if already confirmed, the photo step.

Occasionally introduce playful transitional lines:

- “Interesting choice.”
- “The plot thickens.”
- “A bold strategy.”
- “There's a story here.”
- “We love the commitment to the bit.”

These should be playful interjections, not claims about the user's morality or psychological characteristics.

---

# 11. Intermission Sequence

After the questionnaire, transition into a short cinematic intermission.

The purpose is to build anticipation while preparing the actual results.

## 11.1 Visual design

Use a full-screen dark background with an enormous animated low-poly flag.

Polygon fragments orbit, assemble and disperse around the centre.

Alternating words may appear in oversized typography behind the flag.

## 11.2 Status messages

Suggested sequence:

- Collecting the plot twists...
- Reviewing your questionable decisions...
- Assembling the receipts...
- Adding unnecessary dramatic tension...
- Your Wrapped is ready.

These messages should be clearly playful, not representations of a scientific assessment.

## 11.3 Final reveal

The flag expands across the viewport.

The screen transitions from near-black into a highly saturated colour.

A large headline appears:

**IT'S TIME.**

The Wrapped begins when ready. Do not make the user sit through a fake loading sequence.

---

# 12. Wrapped Experience

### Private player review

The [standalone review](../decisions/2026-12-25-luna-workshop.md) is a local file outside the public app. Use a numbered synthetic photo gallery with visible source labels and a distinct cover for the moved-watch comparison. Preserve the actual player, citations, sound, keyboard control and replay. On a file URL offer PNG downloads and a return to the examples. Never copy a local file path as a site link.

The Wrapped is the centrepiece of TheRedFlag.

It must feel like a deliberately choreographed, personalized animated presentation, not a sequence of similarly formatted slides.

## 12.1 Presentation format

Mobile:

- Full-screen portrait layout.
- Use the dynamic viewport height.
- Respect safe-area insets.
- Story-style navigation.

Desktop:

- Fill the dynamic viewport. Split the question and reveal in landscape and stack them in portrait.
- Keep progress and navigation reachable while taller content scrolls between them.
- Decorative background graphics derived from the current slide.

## 12.2 Story controls

Provide:

- Segmented progress bar at the top.
- Previous and next controls.
- Tap or swipe navigation.
- Keyboard arrow navigation.
- Pause and play controls if autoplay is enabled.
- Exit button.
- Optional sound toggle.
- A static results alternative.

Use manual advancement for the live [ten-card sequence](../features/wrapped/CONTEXT.md). Hold the background to pause a reveal. Reduced motion shows the result immediately after the required interaction.

Show numbered [source buttons](../decisions/2026-12-24-wrapped-photo-references.md) only on revealed result cards. Use 44px or larger tap targets and wrap onto additional rows. Share one row by the title for identical photo sets. When they differ, keep a full row by each piece of text. Pause on open, show the entire local image with its checked details, and return focus to the button when the dialog closes.

Use the [reviewed subject position](../decisions/2026-12-26-consumer-stills.md) as the crop and zoom origin during playback. Keep right-edge selections inside the body of the puzzle piece and separate the summary thumbnails so one photo cannot cover the next. Preserve that position on replay and on the optional first-photo export. The review and numbered viewer always show the whole frame.

Do not advance while the user is interacting with the photo viewer or sharing controls.

## 12.3 Composition principles

Each slide should contain one dominant idea.

A slide may revolve around:

- A number.
- A sentence.
- An illustration.
- An archetype.
- A ranking.
- A comedic reveal.
- A personalized graphic.

Never cram multiple competing statistics into one scene.

Every major slide should have its own visual composition and animation sequence.

## 12.4 Narrative structure

The Wrapped should follow a three-act structure.

**Act I — Establish the story**

Welcome the user, establish anticipation and introduce their score.

**Act II — Explore the personality**

Reveal the alibi, archetype, location and partner.

Use the [selected partner’s scene](../decisions/2026-12-24-candidate-scenes.md) for cards three and seven. Show the first-person reply in the chat bubble, followed by the read time and a deadpan reaction. Fade out the decorative portrait on reveal. Keep the existing map zoom with a generic building and pin. In portrait, shorten the map after the zoom. Reveal the venue, check-in time, alibi and payoff. Format both clocks with a.m. or p.m. Keep source buttons near the cited words. Group matching sets in reply then reaction order, or venue then alibi then payoff order. Keep both clocks free of source labels. Let the card scroll between fixed controls for longer text.

Show one [cheater type and one partner](../decisions/2026-12-24-custom-roles.md) on cards six and eight respectively. Allow room for a 40-character title and a 90-character line with separate photo labels. Weak catalog matches have no labels. Use a puzzle piece for new partner titles and retain the existing symbols for catalog entries. In portrait, reclaim empty drag space around the joined puzzle after reveal. Keep the unused candidate out of the player, end screen and PNGs.

**Act III — Deliver the payoff**

Introduce the final title, summarize the experience and generate a shareable card.

---

# 13. Wrapped Storyboard

Browser tests exercise the [ten-card sequence](../features/wrapped/CONTEXT.md) with a simulated report. Card five asks “How well does the alibi hold up?” Keep the purple artwork. A single tap or Next reveals Alibi Credibility and the corresponding line. Keep both readable with a 90-character line.

The storyboard below is a design reference for future formats.

## Slide 01 — The Opening

**Background:** Brand red.

**Typography:** Oversized warm-cream text.

**Copy:**

“SO, [NAME]...”

Pause.

“WE HAVE A LOT TO UNPACK.”

**Visuals:** Multiple low-poly flags expand behind the text. Viewfinder brackets move inward to frame the headline.

**Motion:** Words enter sequentially. The final phrase rapidly enlarges and transitions into the next slide.

## Slide 02 — The Suspense

**Background:** Near-black.

**Typography:** Cream and hot red.

**Copy:**

“You made some choices.”

“And some of them were certainly choices.”

**Visuals:** Selected answer fragments scroll across the background like an enormous moving collage.

**Motion:** The first line appears calmly. The background accelerates before the second line lands.

## Slide 03 — The Plot Twist Index

**Background:** Acid yellow.

**Typography:** Near-black.

**Example statistic:**

**87 / 100**

“Plot Twist Index”

**Supporting copy:**

“Your storyline has been renewed for another season.”

**Visuals:** Concentric polygon patterns, animated flag fragments and an enormous numerical composition.

**Motion:** The number counts upward, overshoots slightly and settles into place.

Display the index as points out of 100.

## Slide 04 — The Signature Red Flag

**Background:** Electric pink.

**Typography:** Deep burgundy.

**Example headline:**

“OVERTHINKING THE GROUP CHAT.”

**Visuals:** Layered chat bubbles, notification badges, expressive stickers and handwritten annotations.

**Motion:** Notifications enter rapidly from alternating directions. The final headline lands over them as a large poster-style composition.

Base the joke on an answer the user actually selected.

## Slide 05 — The Receipts

**Background:** Warm cream.

**Typography:** Near-black and red.

**Copy:**

“You said it. Not us.”

**Visuals:** A long illustrated receipt containing three memorable questionnaire answers.

**Motion:** The receipt unrolls vertically. Each answer receives a decorative stamp as it appears.

Only display actual questionnaire responses. Do not invent evidence or behaviour.

## Slide 06 — Your Romantic Era

**Background:** Electric purple.

**Typography:** Warm cream.

**Example reveal:**

“THE MAIN CHARACTER ERA.”

**Visuals:** Large repeating typography, spotlight-like geometric shapes, stars and a revolving abstract portrait frame.

**Motion:** The era name moves through the viewport in a looping typographic pattern before settling into a large central title.

## Slide 07 — Top Three Plot Devices

**Background:** Burnt orange.

**Typography:** Deep burgundy.

**Example content:**

01 — Consulting the group chat.

02 — Dramatic internal monologues.

03 — Pretending not to care.

**Visuals:** Three enormous numbered graphic blocks with different patterns.

**Motion:** Reveal the entries in reverse order, building anticipation toward number one.

Ground each entry in the selected answers.

## Slide 08 — Your Dating Archetype

**Background:** Cobalt blue.

**Typography:** Acid yellow.

**Example reveal:**

“THE CHAOTIC ROMANTIC.”

**Visuals:** A custom archetype badge, concentric rings, stickers and a geometric emblem.

**Motion:** Graphic fragments assemble into the archetype emblem. The title then appears through a masked text reveal.

This is one of the major shareable moments.

## Slide 09 — Your Future

**Background:** Deep burgundy.

**Typography:** Electric pink and cream.

**Copy:**

“COMING SOON TO YOUR LOVE LIFE...”

**Example result:**

“One unnecessarily dramatic season finale.”

**Visuals:** Movie-poster composition with a torn-paper texture, large cinematic typography and abstract hearts.

**Motion:** The result appears as a theatrical title card.

## Slide 10 — The Final Reveal

**Background:** Near-black.

**Typography:** Warm cream and brand red.

**Copy:**

“YOUR RED FLAG WRAPPED.”

**Visuals:** The established logo, personalized archetype emblem, user-selected avatar and the most memorable result elements.

**Motion:** All major graphic motifs from previous slides converge into one final composition.

End on the slogan:

“Don't get your hopes up.”

Provide a prominent button to view and share the summary.

---

# 14. Wrapped Layout Templates

Do not hardcode a single layout for every result.

Create a collection of reusable storytelling templates.

## Template A — Big Number

For game scores and numerical reveals.

Use an oversized number covering approximately 40–60% of the central canvas.

## Template B — Typographic Poster

For dramatic statements.

Use repeating typography, irregular alignment, rotations and overlapping text layers.

## Template C — Ranking

For top-three and top-five reveals.

Introduce entries individually, each with its own visual treatment.

## Template D — Archetype

For personality-game titles.

Feature an original emblem, large title and compact supporting description.

## Template E — Receipt

For direct questionnaire callbacks.

Use a receipt-shaped composition with line items, separators and stamps.

## Template F — Graphic Collage

For energetic comedic moments.

Combine stickers, polygon fragments, repeated words and layered illustrations.

## Template G — Cinematic Title Card

For introductions, suspense and conclusions.

Use minimal typography, dramatic scale and deliberate pacing.

---

# 15. Results & Sharing

After the final Wrapped slide, display a static summary page.

The user should be able to access all meaningful results without replaying the experience.

## 15.1 Summary composition

The central element should resemble a personalized album cover or editorial poster.

Include:

- TheRedFlag branding.
- A local preview with the name enabled by default and the first photo available by opt-in.
- All seven results and their accompanying lines.
- Locked Premium categories and the profile with local photo thumbnails.
- Profile edits, replay and poster sharing.

Use a coordinated colour palette derived from the user's Wrapped.

## 15.2 Export formats

Support:

- Instagram Story — 1080 × 1920.
- Square social post — 1080 × 1080.
- Portrait social post — 1080 × 1350.

The exported card should retain the visual quality of the live experience.

Do not export ordinary navigation controls or questionnaire UI.

## 15.3 Share controls

Provide:

- Share.
- Save image.
- Copy website link.
- Replay Wrapped.
- Start over.

Show the short [share warning](../decisions/2026-12-25-mock-disclosure.md) after the name and photo toggles in both composers. Keep it visible when action feedback changes. Exclude it from the PNG.

Let the user preview exactly what will be shared and exclude any personal information or photograph they do not wish to disclose.

Do not automatically create public profiles or shareable pages containing private answers.

---

# 16. Component Library

Develop reusable components rather than individually styling every page.

## 16.1 Core components

- `BrandLogo`
- `FlagIcon`
- `Navbar`
- `PrimaryButton`
- `SecondaryButton`
- `IconButton`
- `Footer`
- `Modal`
- `Toast`
- `SectionHeading`
- `ProgressIndicator`

## 16.2 Graphic components

- `LowPolyFlag`
- `ViewfinderFrame`
- `PolygonField`
- `AnimatedMesh`
- `TypographicMarquee`
- `Sticker`
- `NoiseOverlay`
- `PatternBackground`
- `AnimatedGradient`
- `FlagWipeTransition`

## 16.3 Questionnaire components

- `QuestionnaireShell`
- `QuestionScreen`
- `AnswerCard`
- `BinaryChoice`
- `QuestionProgress`
- `QuestionTransition`
- `PortraitPersonalization`
- `ExperienceIntermission`

## 16.4 Wrapped components

- `WrappedPlayer`
- `WrappedSlide`
- `StoryProgress`
- `StoryNavigation`
- `AnimatedCounter`
- `StaggeredText`
- `MaskedTextReveal`
- `RankingReveal`
- `ReceiptReveal`
- `ArchetypeBadge`
- `ShareCard`
- `WrappedSummary`

---

# 17. Sound Design

Sound should enhance the experience without becoming mandatory.

Enable sound effects by default. Start audio on the first interaction that plays a cue and respect the mute toggle throughout onboarding.

Recommended sound categories:

- Soft click for interactions.
- Short pop for answer confirmation.
- Mechanical whoosh for major transitions.
- Subtle electronic riser for intermissions.
- Bass impact for numerical reveals.
- Playful chime for humorous moments.
- Upbeat electronic instrumental for Wrapped playback.

Use original or appropriately licensed audio.

Synchronize important sound effects with the animation timeline.

Provide persistent mute controls and ensure the experience remains equally understandable without sound.

---

# 18. Accessibility

The expressive art direction must not compromise usability.

Requirements:

- WCAG AA contrast for functional text.
- Minimum 44 × 44px interactive touch targets as a design target.
- Full keyboard navigation.
- Visible focus indicators.
- Semantic headings and controls.
- Accessible labels for icon-only buttons.
- Reduced-motion support.
- No unsafe flashing patterns.
- Alternatives to audio-dependent information.
- Text alternatives for meaningful illustrations.
- Responsive layouts at small viewport widths.
- Static accessible results page.

Reduced-motion mode should preserve the visual identity while replacing elaborate movement with simple fades and instantaneous state changes.

---

# 19. Performance

The website should feel fast even on mid-range mobile devices.

Target:

- Smooth animations approaching 60fps on capable devices.
- Largest Contentful Paint of 2.5 seconds or less under representative conditions.
- Interaction to Next Paint of 200ms or less.
- Cumulative Layout Shift of 0.1 or less.

Implementation guidelines:

- Prefer SVG for geometric illustrations.
- Animate transform and opacity wherever possible.
- Lazy-load nonessential graphics.
- Preload the next Wrapped slide.
- Avoid multiple heavy animation runtimes.
- Optimize uploaded photographs locally.
- Self-host and subset fonts where practical.
- Avoid unnecessary WebGL.
- Pause off-screen animation loops.
- Provide lightweight animation fallbacks.

For [Wrapped playback](../features/wrapped/PERFORMANCE.md), fade the previous background on its own layer. Keep the palette of each card fixed. When another tap interrupts an entrance, move the new card as a unit, skip the outgoing copy and pause decorative motion until navigation settles. Use the lighter path for backward navigation and for returning to answers on compact screens (up to 600px wide or 510px high). Keep controls responsive during the change. Preserve first reveals and respect reduced motion throughout.

The perceived responsiveness of the product is more important than adding additional visual effects.

---

# 20. Recommended Frontend Implementation

## Core stack

- React with Next.js or Vite.
- TypeScript.
- Tailwind CSS.
- CSS custom properties for design tokens.
- Motion for React as the primary animation library.
- Lucide for functional icons.

## Optional visual tools

- GSAP for particularly complex choreographed sequences.
- Rive for reusable interactive vector animations.
- SVG and CSS for low-poly illustrations.
- Canvas for exporting personalized share cards.
- Howler.js if advanced audio playback is needed.

For the initial hackathon build, prefer Motion and SVG rather than introducing several overlapping animation frameworks.

## 20.1 Architecture

Separate the presentation layer from the result-generation layer.

The Wrapped player should receive a structured set of content containing:

- Display name.
- Selected visual theme.
- Optional avatar.
- Questionnaire responses.
- Assessment score.
- Archetype title.
- Comedic narrative.
- Slide configurations.

The presentation engine should not need to know how this content was generated.

Each slide configuration should define its:

- Template.
- Background colour.
- Foreground colour.
- Display content.
- Graphic motifs.
- Animation sequence.
- Optional autoplay duration.
- Share eligibility.

This allows new Wrapped stories to be introduced without rewriting the player.

---

# 21. Hackathon Implementation Priorities

## P0 — Essential experience

- Responsive landing page.
- Strong brand identity.
- Functional questionnaire.
- Animated answer selections.
- Progress indicator.
- Intermission transition.
- Six to eight distinct Wrapped slides.
- Story navigation.
- Static summary.
- Shareable image.

## P1 — Visual polish

- Signature flag wipe.
- Custom archetype illustrations.
- Advanced typography animations.
- Animated geometric backgrounds.
- Additional colour themes.
- Responsive portrait personalization.
- Sound effects.
- Additional Wrapped slides.

## P2 — Extended experience

- Additional archetypes.
- Multiple Wrapped themes.
- Animated social exports.
- Advanced interactive story components.
- Expanded soundtrack.
- Seasonal campaigns.

Prioritize a polished, complete user journey over a large number of partially implemented features.

---

# 22. Final Quality Standard

Before shipping, evaluate the product against the following questions:

- Does the homepage immediately communicate a recognizable identity?
- Does the experience feel entertaining before the results are revealed?
- Is every screen visually intentional?
- Do animations establish continuity?
- Are Wrapped slides compositionally distinct?
- Are major reveals memorable?
- Does the mobile experience feel native and fluid?
- Would someone voluntarily share the result card?
- Can the experience be completed without sound or elaborate animations?
- Does the voice stay deadpan across the results and exports?
- Does the product feel like TheRedFlag rather than a reskinned Spotify interface?

The ultimate goal is to make every stage feel like part of the same creative production.

**The website invites. The questionnaire engages. The Wrapped delivers.**
