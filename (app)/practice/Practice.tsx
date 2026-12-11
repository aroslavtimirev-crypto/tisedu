"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { Coffee, Briefcase, Loader2, Mic, PenLine, Plane, Send, Sparkles, Stethoscope, Volume2, Building2, MessagesSquare } from "lucide-react";

type Msg = { role: "user" | "assistant"; content: string; fix?: string; why?: string };
const SCENARIOS = [
  { id: "small", t: "Small talk", d: "Знакомство и лёгкая беседа", icon: MessagesSquare, open: "Hi there! Nice to meet you. How's your day going so far?" },
  { id: "job", t: "Собеседование", d: "Интервью на работу мечты", icon: Briefcase, open: "Good afternoon, thanks for coming in. Could you start by telling me a little about yourself?" },
  { id: "cafe", t: "В кафе", d: "Заказ, просьбы, жалобы", icon: Coffee, open: "Hi, welcome! What can I get for you today?" },
  { id: "travel", t: "Аэропорт и отель", d: "Регистрация, заселение", icon: Plane, open: "Good evening! May I see your passport and booking confirmation, please?" },
  { id: "doctor", t: "У врача", d: "Описать самочувствие", icon: Stethoscope, open: "Hello, please have a seat. So, what brings you in today?" },
  { id: "meeting", t: "Рабочая встреча", d: "Согласиться, возразить, предложить", icon: Building2, open: "Thanks for joining. Let's start with the budget — what's your view on it?" },
];
type SR = { lang: string; interimResults: boolean; onresult: (e: { results: { 0: { transcript: string } }[] }) => void; onend: () => void; onerror: () => void; start: () => void };

function speak(t: string) {
  try {
    const u = new SpeechSynthesisUtterance(t);
    u.lang = "en-GB";
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  } catch {}
}

export default function Practice({ enabled, level, isAdmin }: { enabled: boolean; level: string; isAdmin: boolean }) {
  const [tab, setTab] = useState<"chat" | "essay">("chat");
  if (!enabled)
    return (
      <div className="mx-auto max-w-2xl space-y-4 py-10 text-center">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-ink text-white"><Sparkles className="h-7 w-7" /></span>
        <h1 className="h-page">ИИ-практика скоро откроется</h1>
        <p className="text-mute">Разговор с ИИ-собеседником голосом и проверка эссе по критериям IELTS появятся здесь в ближайшее время.</p>
        {isAdmin && <p className="rounded-2xl bg-gold-soft p-4 text-[14px] text-ink/80">Для администратора: добавьте переменную <b>ANTHROPIC_API_KEY</b> в настройках хостинга и пересоберите сайт — раздел включится автоматически.</p>}
      </div>
    );
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="h-page">ИИ-практика</h1>
          <p className="mt-1 text-mute">Говорите, ошибайтесь и исправляйтесь без стеснения — в любое время. Уровень собеседника: {level}.</p>
        </div>
        <div className="flex gap-1 rounded-xl bg-white p-1 ring-1 ring-line">
          {([["chat", "Разговор", MessagesSquare], ["essay", "Проверка эссе", PenLine]] as const).map(([k, l, I]) => (
            <button key={k} onClick={() => setTab(k)} className={clsx("flex items-center gap-2 rounded-lg px-4 py-2 text-[14px] font-semibold", tab === k ? "bg-ink text-white" : "text-mute")}><I className="h-4 w-4" /> {l}</button>
          ))}
        </div>
      </div>
      {tab === "chat" ? <Chat /> : <Essay />}
    </div>
  );
}

function Chat() {
  const [sc, setSc] = useState(SCENARIOS[0]);
  const [msgs, setMsgs] = useState<Msg[]>([{ role: "assistant", content: SCENARIOS[0].open }]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [rec, setRec] = useState(false);
  const [voice, setVoice] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
    setVoice(!!(w.SpeechRecognition || w.webkitSpeechRecognition));
  }, []);
  useEffect(() => box.current?.scrollTo({ top: box.current.scrollHeight, behavior: "smooth" }), [msgs.length]);

  const pick = (s: (typeof SCENARIOS)[number]) => {
    setSc(s);
    setMsgs([{ role: "assistant", content: s.open }]);
    setErr("");
  };
  const send = async (t = text) => {
    const v = t.trim();
    if (!v || busy) return;
    const next: Msg[] = [...msgs, { role: "user", content: v }];
    setMsgs(next);
    setText("");
    setBusy(true);
    setErr("");
    const r = await fetch("/api/ai", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mode: "chat", scenario: sc.t + " — " + sc.d, history: next.map(({ role, content }) => ({ role, content })) }) });
    const j = await r.json().catch(() => ({ error: "Ошибка сети" }));
    setBusy(false);
    if (!r.ok) return setErr(j.error || "Ошибка");
    setMsgs((m) => {
      const c = [...m];
      if (j.fix) c[c.length - 1] = { ...c[c.length - 1], fix: j.fix, why: j.why };
      return [...c, { role: "assistant", content: j.reply }];
    });
    speak(j.reply);
  };
  const dictate = () => {
    const W = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
    const C = W.SpeechRecognition || W.webkitSpeechRecognition;
    if (!C) return;
    const r = new C();
    r.lang = "en-GB";
    r.interimResults = false;
    r.onresult = (e) => send(e.results[0][0].transcript);
    r.onend = () => setRec(false);
    r.onerror = () => setRec(false);
    setRec(true);
    r.start();
  };
  const fixes = msgs.filter((m) => m.fix).length;

  return (
    <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
      <div className="no-scrollbar flex gap-2 overflow-x-auto lg:flex-col">
        {SCENARIOS.map((s) => (
          <button key={s.id} onClick={() => pick(s)} className={clsx("flex flex-none items-center gap-3 rounded-2xl border p-3 text-left transition lg:flex-auto", sc.id === s.id ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/30")}>
            <span className={clsx("grid h-10 w-10 flex-none place-items-center rounded-xl", sc.id === s.id ? "bg-white/10" : "bg-paper")}><s.icon className="h-5 w-5" /></span>
            <span><b className="block text-[14px]">{s.t}</b><span className={clsx("text-[12px]", sc.id === s.id ? "text-white/55" : "text-mute")}>{s.d}</span></span>
          </button>
        ))}
      </div>
      <div className="card flex h-[620px] flex-col !p-0">
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <b>{sc.t}</b>
          <span className="text-[13px] text-mute">{fixes ? `${fixes} исправлений` : "ошибки будут подсвечены"}</span>
        </div>
        <div ref={box} className="flex-1 space-y-3 overflow-y-auto p-5">
          {msgs.map((m, i) => (
            <div key={i} className={clsx("flex flex-col", m.role === "user" ? "items-end" : "items-start")}>
              <div className={clsx("max-w-[82%] rounded-2xl px-4 py-3 text-[15px]", m.role === "user" ? "rounded-br-md bg-ink text-white" : "rounded-bl-md bg-paper")}>
                {m.content}
                {m.role === "assistant" && <button onClick={() => speak(m.content)} className="ml-2 inline-flex align-middle text-mute hover:text-ink" aria-label="Озвучить"><Volume2 className="h-4 w-4" /></button>}
              </div>
              {m.fix && (
                <div className="mt-1.5 max-w-[82%] rounded-2xl border border-gold/30 bg-gold-soft px-4 py-2.5 text-[14px]">
                  <b>Лучше сказать:</b> {m.fix}
                  {m.why && <p className="text-[13px] text-ink/60">{m.why}</p>}
                </div>
              )}
            </div>
          ))}
          {busy && <div className="flex items-center gap-2 text-[14px] text-mute"><Loader2 className="h-4 w-4 animate-spin" /> печатает...</div>}
          {err && <p className="text-[14px] font-semibold text-coral">{err}</p>}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex gap-2 border-t border-line p-3">
          {voice && <button type="button" onClick={dictate} disabled={rec || busy} className={clsx("grid h-[46px] w-[46px] flex-none place-items-center rounded-xl", rec ? "bg-coral text-white" : "bg-paper")} aria-label="Сказать голосом"><Mic className="h-5 w-5" /></button>}
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder={rec ? "Говорите..." : "Ответьте по-английски"} className="input flex-1" aria-label="Сообщение" />
          <button className="btn-primary w-[46px] !px-0" disabled={busy || !text.trim()} aria-label="Отправить"><Send className="h-4 w-4" /></button>
        </form>
      </div>
    </div>
  );
}

function Essay() {
  const TASK = "Some people believe that university education should be free for everyone. Others think students should pay for it. Discuss both views and give your own opinion.";
  const [task, setTask] = useState(TASK);
  const [essay, setEssay] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [res, setRes] = useState<{ overall: number; tr: number; cc: number; lr: number; gra: number; comments: string[]; mistakes?: { wrong: string; right: string }[]; improved: string } | null>(null);
  const wc = (essay.trim().match(/\S+/g) || []).length;
  const check = async () => {
    setBusy(true);
    setErr("");
    const r = await fetch("/api/ai", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mode: "essay", task, essay }) });
    const j = await r.json().catch(() => ({ error: "Ошибка сети" }));
    setBusy(false);
    if (!r.ok) setErr(j.error);
    else setRes(j);
  };
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card space-y-3">
        <label className="label" htmlFor="task">Задание (IELTS Writing Task 2)</label>
        <textarea id="task" className="input min-h-[90px] py-3" value={task} onChange={(e) => setTask(e.target.value)} />
        <label className="label" htmlFor="essay">Ваше эссе</label>
        <textarea id="essay" className="input min-h-[320px] py-3 leading-relaxed" value={essay} onChange={(e) => setEssay(e.target.value)} placeholder="Рекомендуется 250+ слов" />
        <div className="flex items-center justify-between">
          <span className={clsx("text-sm tabular-nums", wc >= 250 ? "text-mint" : "text-mute")}>{wc} слов</span>
          <button className="btn-primary" disabled={busy || wc < 60} onClick={check}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} Проверить</button>
        </div>
        {err && <p className="text-sm font-semibold text-coral">{err}</p>}
      </div>
      <div className="space-y-4">
        {!res ? (
          <div className="card grid h-full place-items-center text-center text-mute"><div><PenLine className="mx-auto h-8 w-8" /><p className="mt-3">Здесь появятся балл по 4 критериям IELTS, комментарии и исправленный абзац.</p></div></div>
        ) : (
          <>
            <div className="card-dark">
              <p className="text-[13px] text-white/50">Примерный балл IELTS</p>
              <p className="text-[64px] numeral leading-none">{res.overall}</p>
              <div className="mt-5 grid grid-cols-4 gap-2 text-center">
                {[["Task", res.tr], ["Coherence", res.cc], ["Lexis", res.lr], ["Grammar", res.gra]].map(([l, v]) => (
                  <div key={String(l)} className="rounded-xl bg-white/[.06] py-2"><b className="block text-[20px]">{v}</b><span className="text-[11px] text-white/50">{l}</span></div>
                ))}
              </div>
              <p className="mt-4 text-[12px] text-white/40">Оценка ИИ — ориентир для подготовки, а не официальный результат.</p>
            </div>
            <div className="card">
              <h3 className="h-card">Комментарии</h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[14px]">{res.comments.map((c, i) => <li key={i}>{c}</li>)}</ul>
              {!!res.mistakes?.length && (
                <ul className="mt-4 divide-y divide-line">{res.mistakes.map((m, i) => <li key={i} className="py-2 text-[14px]"><s className="text-coral">{m.wrong}</s> → <b className="text-mint">{m.right}</b></li>)}</ul>
              )}
            </div>
            <div className="card">
              <h3 className="h-card">Слабый абзац на уровне band 8</h3>
              <p className="mt-2 font-serif text-[18px] italic leading-relaxed text-ink/85">{res.improved}</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
