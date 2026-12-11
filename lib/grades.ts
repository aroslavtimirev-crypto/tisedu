// Американская шкала оценок: проценты → буква → баллы GPA (4.0)
export const SCALE: { letter: string; min: number; gpa: number }[] = [
  { letter: "A+", min: 97, gpa: 4.0 },
  { letter: "A", min: 93, gpa: 4.0 },
  { letter: "A-", min: 90, gpa: 3.7 },
  { letter: "B+", min: 87, gpa: 3.3 },
  { letter: "B", min: 83, gpa: 3.0 },
  { letter: "B-", min: 80, gpa: 2.7 },
  { letter: "C+", min: 77, gpa: 2.3 },
  { letter: "C", min: 73, gpa: 2.0 },
  { letter: "C-", min: 70, gpa: 1.7 },
  { letter: "D+", min: 67, gpa: 1.3 },
  { letter: "D", min: 63, gpa: 1.0 },
  { letter: "D-", min: 60, gpa: 0.7 },
  { letter: "F", min: 0, gpa: 0 },
];

export function letterFromPercent(p: number) {
  return (SCALE.find((s) => p >= s.min) || SCALE[SCALE.length - 1]).letter;
}

export function gpaOf(letter: string) {
  return SCALE.find((s) => s.letter === letter)?.gpa ?? 0;
}

export function percent(points: number, max: number) {
  return max > 0 ? Math.round((points / max) * 100) : null;
}

/** итоговая буква: оценка учителя, если есть, иначе автооценка по баллам */
export function gradeOf(points: number, max: number, teacher?: string | null) {
  if (teacher) return teacher;
  const p = percent(points, max);
  return p === null ? null : letterFromPercent(p);
}

export function gpa(letters: (string | null | undefined)[]) {
  const l = letters.filter(Boolean) as string[];
  if (!l.length) return null;
  return Math.round((l.reduce((a, x) => a + gpaOf(x), 0) / l.length) * 100) / 100;
}

export function gradeTone(letter: string | null | undefined) {
  if (!letter) return "bg-paper text-mute";
  if (letter.startsWith("A")) return "bg-mint text-white";
  if (letter.startsWith("B")) return "bg-sky text-white";
  if (letter.startsWith("C")) return "bg-orange text-white";
  return "bg-coral text-white";
}
