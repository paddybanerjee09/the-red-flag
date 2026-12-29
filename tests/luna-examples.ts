// Handwritten controls for the same three drawings at three test scores.
// Only injected offline responders can see these values.
import type { StoryPicks } from "../app/story.ts";
import type { PhotoSet } from "./luna-harness.ts";

export function example(set: PhotoSet, level: number, watch = 3): StoryPicks {
  const line = (text: string, ...photos: number[]) => ({ text, photos: photos.length ? photos : [1] });
  const gym = set === "gym";
  const crop = set === "close-up";
  const prop = gym ? "towel" : crop ? "close-up" : "book";
  const score = [12, 53, 94][level];
  if (score < 50) return {
    version: 3, branch: "low", score,
    scoreLine: gym ? line("Five gym selfies were submitted. No exercise was documented.", 1, 5)
      : crop ? line("The crop leaves no room for a second person.") : line("The book has more dates than the phone."),
    willingness: 88, opportunity: 3,
    comparison: gym ? line("The towel has been saving a seat. Nobody has asked for it.", 2) :
      line("So far, the " + prop + " has had {name} entirely to itself."),
    invitations: 1, partyLine: gym ? line("One invitation. They needed help moving a bench.", 5) :
      line("The invitation was addressed to the photographer."),
    type: { title: gym ? "The Seat Saver" : "Faithful by Default",
      line: gym ? line("A bench is the only thing {name} has successfully taken off the market.", 4)
        : line("The " + prop + " has yet to attract a second opinion.") },
    breakdown: [
      { label: "Poor timing", percent: 48, line: gym ? line("The wristwatch is the only thing getting a second look.", watch)
        : line("The " + prop + " was ready before the date was arranged.") },
      { label: "Limited reach", percent: 43, line: gym ? line("The towel has made it further across the room.", 2)
        : line("Most enquiries were about the lighting.") },
      { label: "Moral conviction", percent: 9, line: line("Credit is due for leaving the " + prop + " exactly where it was.") },
    ],
    demand: [58, 63, 36, 42, 24, 12, 3],
    caption: gym ? line("The bench is now available. Demand remains unchanged.", 5) :
      line("The " + prop + " drew an audience of one. It was the photographer."),
  };
  const excuse = crop ? "I was just getting a passport photo." : gym ? "I’m still doing my last set." : "I’ve put my phone away. I’m reading.";
  return {
    version: 3, branch: "high", score, caught: level === 2 ? 16 : 54, credibility: level === 2 ? 89 : 46,
    scoreLine: crop ? line("A remarkably tight crop. You may want to request the other half.")
      : gym ? line("Five changes of angle. The towel never moved.", 1, 5)
      : line("The phone is under the book. Only one of them is on silent."),
    giveaway: line(crop ? "There is very little background to check." : gym ? "The bench is still dry." : "One corner of the phone is sticking out."),
    caughtLine: line(crop ? "Even the alibi is out of frame." : gym ? "The towel is still folded." : "The book is about to vibrate."),
    credibilityLine: line(crop ? "The lighting meets every government requirement." : gym ? "The watch records a very long rest." :
      "You did ask {name} to put the phone down. You should have specified how far.", ...(gym ? [watch] : [])),
    type: { title: crop ? "The Crop Consultant" : gym ? "The Bench Warmer" : "The Undercover Reader",
      line: line(crop ? "Every picture is a solo portrait by the time it reaches you." : gym ? "Every date is a rest day." :
        "The book is open. The notifications are private.") },
    partners: { male: {
      excuse: line(excuse), readTime: "22:19",
      reaction: line(crop ? "You had only asked for a picture of dinner." : gym ? "The last set is now in its third hour." :
        "The reply arrived before you finished typing."),
      alibi: line(crop ? "The framing is regulation size." : gym ? "The towel is still at the gym." : "The phone really is down."),
      clue: line(crop ? "He knows how to make a clean cut." : gym ? "He keeps the bench free." : "He knows where the phone is."),
      secondClue: line(crop ? "He has the uncropped original." : gym ? "He offers personal supervision." : "He sent the last chapter."),
      partner: { title: crop ? "The Passport Photographer" : gym ? "The Spotter" : "The Ghostwriter",
        line: line(crop ? "He kept the other half. You may want both copies." : gym ? "He was promised one last set too." :
          "He writes every night. The book is still on page one.") },
    } },
  };
}
