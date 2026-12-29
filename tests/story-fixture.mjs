// Offline examples only. No runtime code imports this module.
export function fixture(score = 78, count = 1, attraction = "Both", relationship = "Self") {
  const observations = Array.from({ length: count }, (_, i) => ({ photo: i + 1, detail: "An open book" }));
  const line = (text, photos = [1]) => ({ text, photos });
  const role = (title, text) => ({ title, line: line(text) });
  const opener = relationship === "Self" ? "You brought" : "{Name} brought";
  const common = { version: 3, score };
  if (score < 50) return { observations, report: {
    ...common, branch: "low",
    scoreLine: line(opener + " a book. The spine has seen more action."),
    willingness: 84, opportunity: 6, comparison: line("Every page has a number. Nobody left theirs."),
    invitations: 2, partyLine: line("Both hosts needed somebody to run the book swap."),
    type: role("Faithful by Default", "The only other offer was a free trial of the audiobook."),
    breakdown: [
      { label: "Limited circulation", percent: 56, line: line("The book gets out more often.") },
      { label: "Fear of rejection", percent: 33, line: line("The last approach was to a self-service checkout.") },
      { label: "Moral conviction", percent: 11, line: line("The bookmark has stayed in place for six months.") },
    ],
    demand: [64, 51, 55, 32, 39, 14, 17, 4],
    caption: line("Demand peaked when somebody mistook the book for the menu.", [count]),
  } };
  const male = {
    excuse: line("I’m just returning my library book."),
    readTime: "22:08", reaction: line("It was a remarkably long walk to a returns slot."),
    alibi: line("The book was due back tonight."),
    clue: line("Somebody knows the due date."),
    secondClue: line("He can renew a loan without a card.", [count]),
    partner: role("The Night Librarian", "He waived the fine. The balance is due over breakfast."),
  };
  const female = {
    excuse: line("I’m staying late to finish this chapter."),
    readTime: "21:22", reaction: line("The chapter got a second reader."),
    alibi: line("The book club meets on Thursdays."),
    clue: line("Somebody has a copy of the same book."),
    secondClue: line("She picked the chapter.", [count]),
    partner: role("The Book Club Chair", "She scheduled a private reading. Bring the same excuse."),
  };
  const partners = attraction === "Male" ? { male } : attraction === "Female" ? { female } : { male, female, best: "male" };
  return { observations, report: {
    ...common, branch: "high", scoreLine: line(opener + " one book and enough material for a sequel."),
    caught: 72, giveaway: line("A second bookmark just fell out.", [count]),
    caughtLine: line("Both bookmarks have phone numbers."),
    credibility: 61, credibilityLine: line("The date checks out. The plus-one is harder to place."),
    type: role("The Serial Borrower", "The next loan was arranged before the first one expired."), partners,
  } };
}
