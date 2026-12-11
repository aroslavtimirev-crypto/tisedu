import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// ИИ-практика через Claude API. Включается переменной ANTHROPIC_API_KEY.
const MODEL = process.env.AI_MODEL || "claude-haiku-5-5";

type Msg = { role: "user" | "assistant"; content: string };

async function claude(system: string, messages: Msg[], max = 700) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": process.env.ANTHROPIC_API_KEY!, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: MODEL, max_tokens: max, system, messages }),
  });
  if (!res.ok) throw new Error(await res.text());
  const j = (await res.json()) as { content: { type: string; text: string }[] };
  return j.content.map((c) => c.text || "").join("");
}

function json<T>(s: string): T | null {
  const m = s.match(/\{[\s\S]*\}/);
  try {
    return m ? (JSON.parse(m[0]) as T) : null;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return NextResponse.json({ error: "ИИ-практика ещё не подключена" }, { status: 503 });
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Войдите в аккаунт" }, { status: 401 });
  const { data: p } = await supabase.from("profiles").select("level, goal").eq("id", user.id).single();
  const body = (await req.json().catch(() => ({}))) as { mode?: string; scenario?: string; history?: Msg[]; essay?: string; task?: string };
  const level = p?.level || "B1";

  try {
    if (body.mode === "chat") {
      const history = (body.history || []).slice(-16).map((m) => ({ role: m.role, content: String(m.content).slice(0, 1500) }));
      if (!history.length || history[history.length - 1].role !== "user") return NextResponse.json({ error: "Пустое сообщение" }, { status: 400 });
      const system = `You are a friendly English conversation partner at TIS online school. Student level: ${level} (CEFR). Student goal: ${p?.goal || "speak fluently"}. Role-play scenario: "${String(body.scenario || "free conversation").slice(0, 200)}". Stay in character. Reply in 1-3 natural sentences adapted to the level and always end with a question that keeps the student talking. Then check the student's LAST message for grammar, vocabulary or unnatural phrasing.
Return ONLY JSON: {"reply":"your line in English","fix":"corrected natural version of the student's last message or empty string if it was fine","why":"one short explanation in Russian of the main mistake, or empty string"}`;
      const out = json<{ reply: string; fix: string; why: string }>(await claude(system, history, 500));
      if (!out) return NextResponse.json({ error: "Не удалось получить ответ, попробуйте ещё раз" }, { status: 502 });
      return NextResponse.json(out);
    }
    if (body.mode === "essay") {
      const essay = String(body.essay || "").slice(0, 8000);
      if (essay.split(/\s+/).length < 60) return NextResponse.json({ error: "Нужно хотя бы 60 слов" }, { status: 400 });
      const system = `You are a certified IELTS Writing examiner. Assess the essay strictly by the official public band descriptors for Task 2.
Return ONLY JSON: {"overall":6.5,"tr":6,"cc":7,"lr":6.5,"gra":6,"comments":["4-6 specific comments in Russian quoting the essay"],"mistakes":[{"wrong":"...","right":"..."}],"improved":"the weakest paragraph rewritten at band 8 in English"}. Max 8 mistakes.`;
      const out = json<Record<string, unknown>>(await claude(system, [{ role: "user", content: `Task: ${String(body.task || "").slice(0, 600)}\n\nEssay:\n${essay}` }], 1800));
      if (!out) return NextResponse.json({ error: "Не удалось проверить эссе, попробуйте ещё раз" }, { status: 502 });
      return NextResponse.json(out);
    }
  } catch {
    return NextResponse.json({ error: "ИИ временно недоступен. Попробуйте позже" }, { status: 502 });
  }
  return NextResponse.json({ error: "Неизвестный режим" }, { status: 400 });
}
