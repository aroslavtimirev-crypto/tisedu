export const LEVEL_TEST: { q: string; o: string[]; a: number }[] = [
  { q: "She ___ a teacher.", o: ["is", "are", "am"], a: 0 },
  { q: "___ you like coffee?", o: ["Does", "Do", "Are"], a: 1 },
  { q: "I ___ to the cinema yesterday.", o: ["go", "went", "have gone"], a: 1 },
  { q: "There isn't ___ milk in the fridge.", o: ["some", "any", "many"], a: 1 },
  { q: "This book is ___ than that one.", o: ["more interesting", "interestinger", "most interesting"], a: 0 },
  { q: "I ___ here since 2020.", o: ["live", "lived", "have lived"], a: 2 },
  { q: "If it rains, we ___ at home.", o: ["stay", "will stay", "would stay"], a: 1 },
  { q: "The letter ___ yesterday.", o: ["was sent", "sent", "has sent"], a: 0 },
  { q: "If I ___ more time, I would learn Spanish.", o: ["have", "had", "would have"], a: 1 },
  { q: "She asked me where I ___.", o: ["live", "lived", "do live"], a: 1 },
  { q: "By the time we arrived, the film ___.", o: ["started", "has started", "had started"], a: 2 },
  { q: "Hardly ___ the room when the phone rang.", o: ["I had entered", "had I entered", "I entered"], a: 1 },
];

export function levelFromScore(score: number) {
  if (score <= 3) return "A1";
  if (score <= 5) return "A2";
  if (score <= 8) return "B1";
  if (score <= 10) return "B2";
  return "C1";
}
