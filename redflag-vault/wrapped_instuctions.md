2. Ten Wrapped Cards

The experience contains ten cards in this order:

Intro

Cheater Score

Go-to Excuse

Odds of Getting Caught

Lavender Relationship Probability

Cheater Type

Cheat Where

Cheating With

Premium

Summary

Every card should retain its satire headline, question, generated answer, and existing content.

3. Interactive Card Reveals

All result cards open with their question visible and their answer concealed behind a "?" placeholder.

Tapping or clicking the card, pressing Space, pressing the right arrow, or selecting Next reveals the answer first.

The subsequent interaction advances to the next card.

Previously revealed answers remain revealed when navigating backwards.

Replay resets all reveal states.

Implement the following three custom reveal experiences:

A. Cheat With Who? (Puzzle Piece)

Display one puzzle piece containing the face of the person being analyzed.

The user must drag a second puzzle piece to connect it to the first.

Once the pieces connect, reveal the other archetype's diagram.

Make the interaction visually engaging and intuitive.

B. Lavender Relationship Probability

Display a lavender field filled with cartoon lavender flowers.

Divide the field into multiple interactive tiles.

Users press or tap individual tiles to progressively clear away the lavender flowers.

Each interaction removes flowers from the screen.

Continue until the underlying relationship probability result is revealed.

C. Cheat Where (Map Zoom)

Display a map corresponding to the generated cheating location.

Animate a progressive zoom into the selected location.

Eventually reveal the destination clearly.

Use the existing generated result rather than introducing real-world user tracking.

4. Full-Screen Playback

Every card fills the available screen on mobile, tablet, and desktop.

Portrait layouts stack the question and reveal vertically.

Landscape layouts position the question on the left and the reveal on the right.

Cards scroll only when their content exceeds the available screen height.

Preserve the existing responsive behaviour.

5. Navigation and Accessibility

Provide manual navigation using arrow keys, Escape, edge tap zones, and visible Previous and Next controls.

No autoplay.

Preserve keyboard, mouse, and touchscreen interactions.

Restore focus when closing the player.

Respect reduced-motion preferences, cutting animations instantly when enabled.

Ensure custom interactions do not accidentally advance the player before their reveal is complete.

6. End Screen

The final card leads to an end screen containing:

Both generated scores.

A numbered list of every result.

Locked Premium categories.

The user's profile.

Replay, Edit Profile, and Start Over controls.

7. Share Card

Implement the share card using canvas drawing within the browser tab.

Support three formats:

Story: 9:16

Portrait: 4:5

Square: 1:1

Requirements:

The preview must match the exported image exactly.

Display the user's name by default.

Make the user's photo optional.

Automatically shrink long names to fit.

Hide the Story card's one-liner if space becomes insufficient.

Use the Web Share API to share the image where supported.

Otherwise, share or copy the website link.

Share and Copy Link must point to the website, never to a publicly accessible results page.

8. Premium

Display the following locked Premium categories:

Physiological tests.

Couple prediction.

Hinge extension.

Show each category's label over blurred placeholder bars. Do not fabricate results or imply that these features are functional. The Unlock action should display "Premium is coming soon." No payment flow is required.

9. Story and Result Generation

Use one random seed per run to determine all generated results.

Results remain consistent through Replay and profile edits within that run.

Starting a new run generates a new story.

Photos and answers must never influence result generation.

Gender only determines Playboy, Playgirl, or Player.

The "Who is X into?" answer only determines the Cheating With archetype pool.

10. Preserve the Existing Project Structure

Use the existing implementation and integrate the changes into the current files:

app/story.ts: Seeded story generation, content pools, and Premium list.

app/wrapped.tsx and app/wrapped.css: Full-screen card player, navigation, reveal state, and interactive experiences.

app/endscreen.tsx and app/endscreen.css: End screen and sharing controls.

app/sharecard.ts: Canvas-based share card generation and export.

app/questionnaire.tsx and its CSS: Questionnaire and the additional question.

app/artwork.tsx: Existing artwork.

app/globals.css: Shared styling utilities.

Update documentation and acceptance tests where necessary.

11. Validation

Run:

npm run lint

npm run typecheck

npm run build

Test the complete experience in a browser at phone, tablet, and desktop sizes, in portrait and landscape, with and without reduced motion.

Check questionnaire logic, seeded results, all ten cards, interactive reveals, backward navigation, Replay, profile editing, Start Over, Premium placeholders, summary screen, and all three share-card formats.

The final result should be a cohesive, fully functional Cheater Wrapped experience, not a collection of disconnected demos.
