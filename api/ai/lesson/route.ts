import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { KINDS, sanitizeStep, sanitizeWords, type Kind } from "@/lib/builder";

// Генерация уроков через Claude для конструктора.
// Урок собирается по частям (план → каждый шаг отдельным запросом), чтобы каждый запрос укладывался в лимит времени хостинга.
const MODEL = process.env.AI_LESSON_MODEL || process.env.AI_MODEL || "claude-sonnet-5-5";
export const maxDuration = 60;

const SCHEMA: Record<Kind, string> = {
  theory: '{"kind":"theory","title":"Theory","heading":"...","paragraphs":["short paragraph in Russian explaining the rule; wrap key forms in **double asterisks**", "..."]}',
  speak: '{"kind":"speak","title":"Speaking","heading":"...","questions":["open question in English", "... 5-7 questions"]}',
  choose: '{"kind":"choose","title":"Grammar","heading":"...","rule":"one-line rule in Russian","items":[{"q":"sentence with ___ gap","options":["a","b","c"],"answer":0}, "... 6-8 items, vary the index of the correct answer"]}',
  gap: '{"kind":"gap","title":"Practice","heading":"...","rule":"one-line rule in Russian","items":[{"before":"text before gap","hint":"base verb or hint","after":"text after gap","answers":["correct","also accepted"]}, "... 6-8 items"]}',
  match: '{"kind":"match","title":"Vocabulary","heading":"...","pairs":[["English word or phrase","русский перевод"], "... 6-8 pairs"]}',
  order: '{"kind":"order","title":"Word order","heading":"...","items":[{"words":["each","word","of","the","sentence"],"answer":"Each word of the sentence."}, "... 5-6 items"]}',
  tf: '{"kind":"tf","title":"Reading","heading":"...","text":"reading text in English, 120-200 words, level-appropriate","items":[{"q":"statement about the text","answer":true}, "... 5-6 items, mix true and false"]}',
  write: '{"kind":"write","title":"Writing","heading":"...","prompt":"clear writing task in English with context","minWords":80}',
  record: '{"kind":"record","title":"Speaking","heading":"...","prompts":["speaking prompt in English", "... 2-3 prompts"]}',
};

type Req = {
  mode: "plan" | "step";
  topic?: string; level?: string; grammar?: string; audience?: string; notes?: string; count?: number; homework?: boolean;
  title?: string; kind?: Kind; focus?: string; outline?: string[];
};

async function claude(system: string, user: string, max: number) {
  const res = await fetch(`${process.env.TIS_AI_BASE_URL || "https://api.anthropic.com"}/v1/messages`, {
    method: "POST",
    headers: { "x-api-key": process.env.ANTHROPIC_API_KEY!, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: MODEL, max_tokens: max, system, messages: [{ role: "user", content: user }] }),
  });
  if (!res.ok) {
    const t = await res.text();
    if (res.status === 401) throw new Error("Ключ ANTHROPIC_API_KEY не подходит — проверьте его в настройках Netlify");
    if (res.status === 429) throw new Error("Слишком много запросов к ИИ — подождите минуту и попробуйте снова");
    if (res.status === 529 || res.status >= 500) throw new Error("ИИ сейчас перегружен — попробуйте через пару минут");
    if (/model/i.test(t)) throw new Error("Модель ИИ недоступна — проверьте переменную AI_LESSON_MODEL");
    throw new Error(`ИИ не ответил (${res.status})`);
  }
  const j = (await res.json()) as { content: { type: string; text?: string }[] };
  return j.content.map((c) => c.text || "").join("");
}

function parse<T>(s: string): T | null {
  const m = s.match(/\{[\s\S]*\}/);
  try { return m ? (JSON.parse(m[0]) as T) : null; } catch { return null; }
}

const clip = (v: unknown, n: number) => String(v ?? "").slice(0, n).trim();

const SYSTEM = `You are a senior ESL methodologist at TIS (Timiryov Intellectual School), an online English school for Russian-speaking students.
The school uses the "Flipped English" method: grammar is introduced briefly, and most lesson time goes to the student speaking.
Lessons are 50 minutes, one-to-one, on an interactive whiteboard. Instructions and rule explanations are in Russian; all practice content is in English.
Write natural, modern, level-appropriate English. Never use offensive or adult content. Output ONLY valid JSON, no markdown, no commentary.`;

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return NextResponse.json({ error: "ИИ не подключён: добавьте ANTHROPIC_API_KEY в настройках Netlify и пересоберите сайт" }, { status: 503 });
  const supabase = createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const uid = auth?.claims?.sub;
  if (!uid) return NextResponse.json({ error: "Войдите в аккаунт" }, { status: 401 });
  const { data: me } = await supabase.from("profiles").select("role").eq("id", uid).single();
  if (!me || !["teacher", "admin"].includes(me.role)) return NextResponse.json({ error: "Только для преподавателей" }, { status: 403 });

  const b = (await req.json().catch(() => ({}))) as Req;
  const ctx = [
    `Topic: ${clip(b.topic, 200) || "general conversation"}`,
    `Student level (CEFR): ${clip(b.level, 4) || "B1"}`,
    b.grammar ? `Grammar focus: ${clip(b.grammar, 120)}` : "",
    b.audience ? `Audience: ${clip(b.audience, 120)}` : "",
    b.notes ? `Teacher's wishes: ${clip(b.notes, 600)}` : "",
  ].filter(Boolean).join("\n");

  try {
    if (b.mode === "plan") {
      const count = Math.max(3, Math.min(10, Number(b.count) || 6));
      const kinds = KINDS.map((k) => `${k.kind} (${k.note})`).join("; ");
      const text = await claude(
        SYSTEM,
        `${ctx}

Plan a ${count}-step lesson and a 2-3 step homework. Available step kinds: ${kinds}.
A good lesson: warm-up speak → theory (if there is grammar) → controlled practice (choose/gap/order/match) → reading or vocabulary → freer speaking at the end.
Homework uses only auto-checked kinds plus at most one write or record.
Return JSON:
{"title":"short catchy lesson title in English","subtitle":"grammar/topic subtitle","words":[{"word":"...","translation":"русский перевод","example":"example sentence"}],
 "plan":[{"kind":"speak","focus":"what exactly this step covers"}],
 "homework":[{"kind":"gap","focus":"..."}]}
words: 8-12 key vocabulary items for the topic.`,
        1800,
      );
      const j = parse<{ title?: string; subtitle?: string; words?: unknown; plan?: { kind: Kind; focus: string }[]; homework?: { kind: Kind; focus: string }[] }>(text);
      if (!j) throw new Error("ИИ вернул неожиданный ответ, попробуйте ещё раз");
      const okKind = (k: unknown): k is Kind => KINDS.some((x) => x.kind === k);
      return NextResponse.json({
        title: clip(j.title, 80) || clip(b.topic, 80),
        subtitle: clip(j.subtitle, 120),
        words: sanitizeWords(j.words),
        plan: (j.plan || []).filter((p) => okKind(p?.kind)).slice(0, count).map((p) => ({ kind: p.kind, focus: clip(p.focus, 300) })),
        homework: (j.homework || []).filter((p) => okKind(p?.kind)).slice(0, 3).map((p) => ({ kind: p.kind, focus: clip(p.focus, 300) })),
      });
    }

    if (b.mode === "step") {
      const kind = b.kind as Kind;
      if (!SCHEMA[kind]) return NextResponse.json({ error: "Неизвестный тип задания" }, { status: 400 });
      const text = await claude(
        SYSTEM,
        `${ctx}
Lesson title: ${clip(b.title, 120)}
${b.outline?.length ? `Lesson outline: ${b.outline.map((o) => clip(o, 120)).join(" | ")}` : ""}
This step is ${b.homework ? "HOMEWORK (the student does it alone, so make instructions self-explanatory)" : "part of the live lesson"}.
Step focus: ${clip(b.focus, 300) || kind}

Create this one step. "heading" is a short instruction in Russian. "title" is a 1-2 word English tab name.
Return JSON exactly in this shape:
${SCHEMA[kind]}`,
        2200,
      );
      const step = sanitizeStep(parse(text));
      if (!step) throw new Error("Не удалось собрать задание, попробуйте ещё раз");
      return NextResponse.json({ step });
    }

    return NextResponse.json({ error: "Неизвестный запрос" }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message || "Ошибка ИИ" }, { status: 502 });
  }
}
