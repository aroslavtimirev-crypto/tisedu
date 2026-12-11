import type { Step } from "./exercise";

export type Kind = Step["kind"];
export type Word = { word: string; translation: string; example?: string };
export type Draft = { id?: string; title: string; subtitle: string; level: string; cover: string; steps: Step[]; homework: Step[]; words: Word[]; ai_generated?: boolean };

// Палитра типов заданий: цвет плитки и описание для меню «Добавить»
export const KINDS: { kind: Kind; label: string; note: string; tone: string; soft: string; icon: string }[] = [
  { kind: "theory", label: "Теория", note: "Правило, текст, видео YouTube", tone: "bg-cobalt", soft: "bg-cobalt-soft text-cobalt", icon: "book" },
  { kind: "speak", label: "Разговор", note: "Вопросы для обсуждения", tone: "bg-pink", soft: "bg-pink-soft text-pink", icon: "chat" },
  { kind: "choose", label: "Выбор ответа", note: "Тест с вариантами", tone: "bg-sky", soft: "bg-sky-soft text-sky", icon: "list" },
  { kind: "gap", label: "Пропуски", note: "Вписать слово в предложение", tone: "bg-orange", soft: "bg-orange-soft text-orange", icon: "gap" },
  { kind: "match", label: "Пары", note: "Соединить слово и перевод", tone: "bg-mint", soft: "bg-mint-soft text-mint", icon: "pairs" },
  { kind: "order", label: "Порядок слов", note: "Собрать предложение", tone: "bg-wine", soft: "bg-wine-soft text-wine", icon: "order" },
  { kind: "tf", label: "Правда / ложь", note: "Текст и утверждения", tone: "bg-lime", soft: "bg-lime-soft text-lime-deep", icon: "tf" },
  { kind: "write", label: "Письмо", note: "Эссе или сообщение, проверяет учитель", tone: "bg-coral", soft: "bg-coral-soft text-coral", icon: "pen" },
  { kind: "record", label: "Голосовой ответ", note: "Ученик записывает ответ", tone: "bg-gold", soft: "bg-gold-soft text-gold", icon: "mic" },
];
export const kindMeta = (k: Kind) => KINDS.find((x) => x.kind === k) || KINDS[0];

export const COVERS: Record<string, string> = {
  violet: "bg-[#681E32]",
  warm: "bg-[#8C4658]",
  cool: "bg-[#3F5446]",
  pink: "bg-[#252525]",
  sky: "bg-[#4D6070]",
  lime: "bg-[#93702F]",
};
export const coverClass = (c?: string | null) => COVERS[c || "violet"] || COVERS.violet;
export const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];

export function blankStep(kind: Kind): Step {
  switch (kind) {
    case "theory":
      return { kind, title: "Theory", heading: "Правило", paragraphs: [""] };
    case "speak":
      return { kind, title: "Speaking", heading: "Обсудите", questions: [""] };
    case "choose":
      return { kind, title: "Grammar", heading: "Выберите правильный вариант", items: [{ q: "", options: ["", ""], answer: 0 }] };
    case "gap":
      return { kind, title: "Practice", heading: "Заполните пропуски", items: [{ before: "", hint: "", after: "", answers: [""] }] };
    case "match":
      return { kind, title: "Vocabulary", heading: "Соедините пары", pairs: [["", ""]] };
    case "order":
      return { kind, title: "Word order", heading: "Составьте предложение", items: [{ words: [], answer: "" }] };
    case "tf":
      return { kind, title: "Reading", heading: "Прочитайте текст", text: "", items: [{ q: "", answer: true }] };
    case "write":
      return { kind, title: "Writing", heading: "Напишите", prompt: "", minWords: 60 };
    case "record":
      return { kind, title: "Speaking", heading: "Запишите ответ", prompts: [""] };
  }
}

const str = (v: unknown, max = 2000) => (typeof v === "string" ? v.slice(0, max) : v == null ? "" : String(v).slice(0, max));
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const strs = (v: unknown, max = 40) => arr(v).map((x) => str(x, 600)).slice(0, max);

/** Приводит произвольный JSON (от ИИ, из редактора, из старых данных) к корректному шагу. null — если шаг непригоден. */
export function sanitizeStep(raw: unknown): Step | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const kind = o.kind as Kind;
  const base = { title: str(o.title, 60) || kindMeta(kind).label, heading: str(o.heading, 160) || kindMeta(kind).label, ...(o.task ? { task: str(o.task, 400) } : {}) };
  switch (kind) {
    case "theory": {
      const paragraphs = strs(o.paragraphs, 20).filter(Boolean);
      return paragraphs.length || o.video ? { kind, ...base, paragraphs, ...(o.video ? { video: str(o.video, 300) } : {}) } : null;
    }
    case "speak": {
      const questions = strs(o.questions, 20).filter(Boolean);
      return questions.length ? { kind, ...base, questions } : null;
    }
    case "choose": {
      const items = arr(o.items).map((x) => {
        const i = (x || {}) as Record<string, unknown>;
        const options = strs(i.options, 6).filter(Boolean);
        const answer = Math.max(0, Math.min(options.length - 1, Number(i.answer) || 0));
        return { q: str(i.q, 300), options, answer };
      }).filter((i) => i.q && i.options.length >= 2);
      return items.length ? { kind, ...base, ...(o.rule ? { rule: str(o.rule, 600) } : {}), items } : null;
    }
    case "gap": {
      const items = arr(o.items).map((x) => {
        const i = (x || {}) as Record<string, unknown>;
        return { before: str(i.before, 300), hint: str(i.hint, 60), after: str(i.after, 300), answers: strs(i.answers, 8).map((a) => a.trim()).filter(Boolean) };
      }).filter((i) => i.answers.length && (i.before || i.after));
      return items.length ? { kind, ...base, ...(o.rule ? { rule: str(o.rule, 600) } : {}), items } : null;
    }
    case "match": {
      const pairs = arr(o.pairs).map((p) => strs(p, 2)).filter((p) => p.length === 2 && p[0] && p[1]) as [string, string][];
      return pairs.length >= 2 ? { kind, ...base, pairs: pairs.slice(0, 12) } : null;
    }
    case "order": {
      const items = arr(o.items).map((x) => {
        const i = (x || {}) as Record<string, unknown>;
        const answer = str(i.answer, 300).trim();
        let words = strs(i.words, 20).filter(Boolean);
        if (!words.length && answer) words = answer.replace(/[.!?]$/, "").split(/\s+/);
        return { words, answer };
      }).filter((i) => i.answer && i.words.length >= 2);
      return items.length ? { kind, ...base, items } : null;
    }
    case "tf": {
      const items = arr(o.items).map((x) => {
        const i = (x || {}) as Record<string, unknown>;
        return { q: str(i.q, 300), answer: i.answer === true || i.answer === "true" };
      }).filter((i) => i.q);
      return items.length && o.text ? { kind, ...base, text: str(o.text, 4000), items } : null;
    }
    case "write":
      return o.prompt ? { kind, ...base, prompt: str(o.prompt, 1000), minWords: Math.max(0, Math.min(500, Number(o.minWords) || 0)) || undefined } : null;
    case "record": {
      const prompts = strs(o.prompts, 10).filter(Boolean);
      return prompts.length ? { kind, ...base, prompts } : null;
    }
    default:
      return null;
  }
}

export const sanitizeSteps = (v: unknown) => arr(v).map(sanitizeStep).filter(Boolean).slice(0, 40) as Step[];
export const sanitizeWords = (v: unknown) =>
  arr(v)
    .map((x) => {
      const w = (x || {}) as Record<string, unknown>;
      return { word: str(w.word, 80).trim(), translation: str(w.translation, 120).trim(), ...(w.example ? { example: str(w.example, 240) } : {}) };
    })
    .filter((w) => w.word && w.translation)
    .slice(0, 60) as Word[];

/** Что мешает сохранить шаг — показывается в редакторе */
export function stepProblem(s: Step): string | null {
  return sanitizeStep(s) ? null : "Заполните задание: в нём не хватает текста или ответов";
}
