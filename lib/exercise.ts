export type ChooseItem = { q: string; options: string[]; answer: number };
export type GapItem = { before: string; hint: string; after: string; answers: string[] };
export type OrderItem = { words: string[]; answer: string };
export type TFItem = { q: string; answer: boolean };

export type Step =
  | { kind: "speak"; title: string; heading: string; task?: string; questions: string[] }
  | { kind: "choose"; title: string; heading: string; task?: string; rule?: string; items: ChooseItem[] }
  | { kind: "gap"; title: string; heading: string; task?: string; rule?: string; items: GapItem[] }
  | { kind: "match"; title: string; heading: string; task?: string; pairs: [string, string][] }
  | { kind: "order"; title: string; heading: string; task?: string; items: OrderItem[] }
  | { kind: "tf"; title: string; heading: string; task?: string; text: string; items: TFItem[] }
  | { kind: "theory"; title: string; heading: string; task?: string; paragraphs: string[]; video?: string }
  | { kind: "write"; title: string; heading: string; task?: string; prompt: string; minWords?: number }
  | { kind: "record"; title: string; heading: string; task?: string; prompts: string[] };

export type StepState = Record<string, unknown>;
export type BookState = { step?: number; steps?: Record<string, StepState>; notes?: string };

export function itemCount(s: Step) {
  if (s.kind === "speak" || s.kind === "theory" || s.kind === "write" || s.kind === "record") return 0;
  if (s.kind === "match") return s.pairs.length;
  return s.items.length;
}

export function maxPoints(steps: Step[]) {
  return steps.reduce((a, s) => a + itemCount(s), 0);
}

export function points(steps: Step[], st: BookState) {
  let p = 0;
  steps.forEach((_, i) => {
    const r = st.steps?.[i] || {};
    for (const k in r) if (k.startsWith("r") && r[k] === "ok") p++;
  });
  return p;
}

export function stepDone(s: Step, r: StepState = {}) {
  if (s.kind === "speak" || s.kind === "theory") return !!r.seen;
  if (s.kind === "write") return !!r.sent;
  if (s.kind === "record") return s.prompts.every((_, i) => !!r["a" + i]);
  const n = Object.keys(r).filter((k) => /^r\d+$/.test(k) && (r[k] === "ok" || r[k] === "x")).length;
  return n >= itemCount(s);
}

export function allDone(steps: Step[], st: BookState) {
  return steps.every((s, i) => stepDone(s, st.steps?.[i]));
}

export const norm = (s: string) =>
  s.toLowerCase().replace(/[’`´]/g, "'").replace(/[.!?]+$/, "").replace(/\s+/g, " ").trim();

// перемешивание, одинаковое на всех устройствах (ученик и учитель видят один порядок)
export function seeded<T>(arr: T[], seed: string): T[] {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) | 0;
  const x = arr.slice();
  for (let i = x.length - 1; i > 0; i--) {
    h = (h * 1103515245 + 12345) & 0x7fffffff;
    const j = h % (i + 1);
    [x[i], x[j]] = [x[j], x[i]];
  }
  return x;
}

export function youtubeId(url?: string) {
  if (!url) return null;
  const m = /(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/.exec(url);
  return m ? m[1] : null;
}

export const wordCount = (t: string) => (t.trim().match(/\S+/g) || []).length;
