// Handwritten test replies only. No values from this file enter the model request.
import type { StoryPicks } from "../app/story.ts";
import type { CueRef } from "../lib/photo/references.ts";

const scores = {
  low: { score: 12, caught: 91, credibility: 8 },
  middle: { score: 53, caught: 54, credibility: 46 },
  high: { score: 94, caught: 16, credibility: 89 },
};

type Cited = [text: string, details: CueRef[]];
type Writing = {
  score: Cited; caught: Cited; credibility: Cited;
  type: Cited; typeLine: Cited; partner: Cited; partnerLine: Cited;
  excuse: Cited; reaction: Cited; venue: Cited; alibi: Cited; payoff: Cited;
  time: string; readTime: string;
};

function role([customTitle, titleCueRefs]: Cited, [customLine, lineCueRefs]: Cited): StoryPicks["type"] {
  return { roleId: null, customTitle, customLine, match: "clear", fallbackReason: null, titleCueRefs, lineCueRefs };
}

function example(level: keyof typeof scores, w: Writing): StoryPicks {
  return {
    version: 2, ...scores[level],
    scoreLine: w.score[0], caughtLine: w.caught[0], credibilityLine: w.credibility[0],
    references: [
      ...w.score[1].map(ref => ({ field: "scoreLine" as const, ...ref })),
      ...w.caught[1].map(ref => ({ field: "caughtLine" as const, ...ref })),
      ...w.credibility[1].map(ref => ({ field: "credibilityLine" as const, ...ref })),
    ],
    type: role(w.type, w.typeLine),
    partners: {
      male: {
        role: role(w.partner, w.partnerLine),
        excuse: { firstPersonText: w.excuse[0], reactionLine: w.reaction[0], readTime: w.readTime },
        scene: { venue: w.venue[0], time: w.time, alibi: w.alibi[0], line: w.payoff[0] },
        references: [
          ...w.excuse[1].map(ref => ({ field: "excuse" as const, ...ref })),
          ...w.reaction[1].map(ref => ({ field: "reactionLine" as const, ...ref })),
          ...w.venue[1].map(ref => ({ field: "venue" as const, ...ref })),
          ...w.alibi[1].map(ref => ({ field: "alibi" as const, ...ref })),
          ...w.payoff[1].map(ref => ({ field: "sceneLine" as const, ...ref })),
        ],
      },
    },
  };
}

const crop = [{ photo: 1, detail: "Tight crop" }];
const light = [{ photo: 1, detail: "High brightness" }];
const towels = [1, 2, 3, 4, 5].map(photo => ({ photo, detail: "Towel hanging over the edge of the bench" }));
const watch = [{ photo: 3, detail: "Wristwatch" }];
const cover = [{ photo: 1, detail: "Phone partly under book" }];

export const examples = {
  "close-up": [
    example("low", {
      score: ["The entire cover-up consisted of moving the camera two inches closer.", crop],
      caught: ["For a clandestine meeting, the lighting budget was obscene.", light],
      credibility: ["The crop left room for exactly one person. Unfortunately, the excuse needed three.", crop],
      type: ["The Crop Specialist", crop],
      typeLine: ["Removed the surroundings and submitted the suspect at full resolution.", crop],
      partner: ["The Lighting Assistant", light],
      partnerLine: ["He was asked to keep it discreet and went with surgical theatre.", light],
      excuse: ["I had him lean in so all three of us would fit.", crop],
      reaction: ["Even the room failed to make the cut.", crop],
      venue: ["Curtained portrait booth", crop], time: "19:12", readTime: "19:14",
      alibi: ["Group portrait", crop],
      payoff: ["The group has been offered a refund for two people.", crop],
    }),
    example("middle", {
      score: ["Booked a private sitting to obtain photographic proof of being alone.", crop],
      caught: ["The less of the room we see, the more expensive that lighting looks.", light],
      credibility: ["A passport photo explains the crop. It nearly explains the second appointment.", crop],
      type: ["The Passport Applicant", crop],
      typeLine: ["Took six attempts to look single against a blank background.", crop],
      partner: ["The Exposure Technician", light],
      partnerLine: ["He got the light right on the first try and billed for the evening.", light],
      excuse: ["I blinked under the lights. He said to come back after dinner.", light],
      reaction: ["A blink now takes two sittings and a change of shift.", light],
      venue: ["After-hours passport studio", crop], time: "20:45", readTime: "21:06",
      alibi: ["Retaking a headshot", crop],
      payoff: ["Both passport photos were approved. They appear to be facing each other.", crop],
    }),
    example("high", {
      score: ["Founded a portrait franchise to make cropping out one man company policy.", crop],
      caught: ["Under that much light, even a midnight appointment looks like office hours.", light],
      credibility: ["Every branch rejects a second face. The policy predates the relationship.", crop],
      type: ["The Director of Framing", crop],
      typeLine: ["Turned an incriminating omission into a national standard for headshots.", crop],
      partner: ["The Studio Inspector", light],
      partnerLine: ["He tests the studio lights after dark. Daylight was caught helping.", light],
      excuse: ["I have to witness his lighting test. It's in the insurance policy.", light],
      reaction: ["The auditor checked clause 4. The insurer requires a witness after dark.", light],
      venue: ["Headshot franchise training centre", crop], time: "23:56", readTime: "00:08",
      alibi: ["Annual lighting inspection", light],
      payoff: ["The auditor stayed until midnight and left with a franchise.", light],
    }),
  ],
  gym: [
    example("low", {
      score: ["Five photos to save a man a seat. The towel did all the heavy lifting.", towels],
      caught: ["By the fifth photo even the bench knew who it was waiting for.", towels],
      credibility: ["Lost track of time was a defensible position until the wristwatch in Photo 3.", watch],
      type: ["The Seat Saver", towels],
      typeLine: ["Found a way to get stood up in five instalments.", towels],
      partner: ["The Benchwarmer", towels],
      partnerLine: ["His place in this arrangement has been filled by terrycloth.", towels],
      excuse: ["I lost track of time saving him a bench.", towels],
      reaction: ["Photo 3 submits a formal objection from the wrist.", watch],
      venue: ["Weight room by the towel rack", towels], time: "17:04", readTime: "17:11",
      alibi: ["Holding a bench between sets", towels],
      payoff: ["The towel has now completed five sets. His attendance remains theoretical.", towels],
    }),
    example("middle", {
      score: ["A towel over the edge means the coast is clear. Five photographs explain the code.", towels],
      caught: ["A distressing feature of this signal is that it faces the entire gym.", towels],
      credibility: ["Timing rest periods checks out. Photo 3 even supplies a watch.", watch],
      type: ["The Semaphore Coach", towels],
      typeLine: ["Invented a private language and hung the translation over a public bench.", towels],
      partner: ["The Interval Trainer", watch],
      partnerLine: ["He charges by the minute, which explains the sudden interest in wristwear.", watch],
      excuse: ["I'm timing his rests. He comes back when I move the towel.", towels],
      reaction: ["Five exhibits into the rest period, the signal remains unchanged.", towels],
      venue: ["Interval training mezzanine", watch], time: "18:08", readTime: "18:45",
      alibi: ["Timing recovery intervals", watch],
      payoff: ["The timer stopped when the towel hit the floor. The training session did not.", towels],
    }),
    example("high", {
      score: ["Set up a commercial laundry route to give one man five reasons to visit a bench.", towels],
      caught: ["A towel over a bench looks so dull on an invoice that nobody checked the other four.", towels],
      credibility: ["The watch in Photo 3 is a nice touch. Payroll does insist on timed collections.", watch],
      type: ["The Linen Contractor", towels],
      typeLine: ["Made the affair deductible and the towel service compulsory.", towels],
      partner: ["The Collection Supervisor", towels],
      partnerLine: ["He collects one towel per visit. The van seats two.", towels],
      excuse: ["I have to sign his collection sheet before he can take the towels.", towels],
      reaction: ["Five collections have been documented exclusively before collection.", towels],
      venue: ["Gym linen dispatch office", towels], time: "05:50", readTime: "06:02",
      alibi: ["Scheduled towel collection", towels],
      payoff: ["The route has been audited. It starts and ends at the bench.", towels],
    }),
  ],
  bedroom: [
    example("low", {
      score: ["The plan was to hide a phone. Funding ran out halfway through the book.", cover],
      caught: ["The book muffled the phone. The nightstand handled the announcement.", cover],
      credibility: ["Reading in bed was plausible until the paperback asked to be unlocked.", cover],
      type: ["The Part-Time Censor", cover],
      typeLine: ["Redacted half a phone and submitted the other half for inspection.", cover],
      partner: ["The Bookmark", cover],
      partnerLine: ["He keeps losing his place every time the phone vibrates.", cover],
      excuse: ["I put my phone under the book so I could concentrate.", cover],
      reaction: ["Concentration improved dramatically once the battery died.", cover],
      venue: ["Bedroom reading nook", cover], time: "22:12", readTime: "22:13",
      alibi: ["Finishing a chapter", cover],
      payoff: ["The chapter lasted one minute. It ended with a request to come upstairs.", cover],
    }),
    example("middle", {
      score: ["Started a book club to justify having one particular phone number on hand.", cover],
      caught: ["The book covers half the phone. Incoming calls remain unabridged.", cover],
      credibility: ["Half a phone under a book is about right for a club that does half the reading.", cover],
      type: ["The Discussion Leader", cover],
      typeLine: ["Assigned one book and held the entire discussion underneath it.", cover],
      partner: ["The Guest Author", cover],
      partnerLine: ["His most widely read work fits on a lock screen.", cover],
      excuse: ["I'm hosting this month. He called to talk me through the ending.", cover],
      reaction: ["The author appears to have been placed on hold under his own book.", cover],
      venue: ["Upstairs book club meeting room", cover], time: "21:30", readTime: "22:00",
      alibi: ["Author discussion by phone", cover],
      payoff: ["Attendance doubled when the author got out of bed.", cover],
    }),
    example("high", {
      score: ["Built an audiobook studio around the half of the phone the book failed to hide.", cover],
      caught: ["A man whispering in the bedroom is now an audio quality issue.", cover],
      credibility: ["A chapter a night, an itemized invoice and a phone exactly where the script goes.", cover],
      type: ["The Executive Producer", cover],
      typeLine: ["Turned a bedtime call into a twelve-volume publishing commitment.", cover],
      partner: ["The Unabridged Narrator", cover],
      partnerLine: ["He bills by the finished hour. The book is a pamphlet.", cover],
      excuse: ["I'm recording his chapters on my phone. The book keeps it from sliding.", cover],
      reaction: ["The recording position accounts for the book and most of the phone.", cover],
      venue: ["Bedside recording studio", cover], time: "23:42", readTime: "00:27",
      alibi: ["Recording an audiobook", cover],
      payoff: ["The publisher has approved forty-five minutes of heavy breathing as a foreword.", cover],
    }),
  ],
};
