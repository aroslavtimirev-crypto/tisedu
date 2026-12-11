"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import clsx from "clsx";
import { Ear, Keyboard, ListChecks, Mic, Plus, Search, Trash2, Volume2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { plural } from "@/lib/format";
import { norm } from "@/lib/exercise";

type W = { id: string; word: string; translation: string; example: string | null; stage: number; due_at: string };
type Mode = "choose" | "write" | "listen" | "speak";
const DAYS = [0, 1, 3, 7, 14, 30, 60];
const FILLER = ["путешествие", "работа", "друг", "решение", "время", "вопрос", "город", "погода"];
const MODES: { id: Mode; label: string; note: string; icon: typeof ListChecks }[] = [
  { id: "choose", label: "Перевод", note: "выбрать из 4", icon: ListChecks },
  { id: "write", label: "Написать", note: "по переводу", icon: Keyboard },
  { id: "listen", label: "На слух", note: "услышать и написать", icon: Ear },
  { id: "speak", label: "Произнести", note: "проверка речи", icon: Mic },
];

type SR = { lang: string; interimResults: boolean; maxAlternatives: number; onresult: (e: { results: { 0: { transcript: string } }[][] & { [k: number]: { [k: number]: { transcript: string } } } }) => void; onerror: () => void; onend: () => void; start: () => void };

function speak(text: string, rate = 0.95) {
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-GB";
    u.rate = rate;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  } catch {}
}

export default function WordsTrainer({ initial }: { initial: W[] }) {
  const supabase = useRef(createClient()).current;
  const [words, setWords] = useState<W[]>(initial);
  const [mode, setMode] = useState<Mode>("choose");
  const [cur, setCur] = useState<W | null>(null);
  const [opts, setOpts] = useState<string[]>([]);
  const [result, setResult] = useState<null | boolean>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [input, setInput] = useState("");
  const [heard, setHeard] = useState("");
  const [listening, setListening] = useState(false);
  const [session, setSession] = useState({ ok: 0, total: 0 });
  const [q, setQ] = useState("");
  const [nw, setNw] = useState({ word: "", translation: "", example: "" });
  const [err, setErr] = useState("");

  const due = useMemo(() => words.filter((w) => new Date(w.due_at).getTime() <= Date.now()), [words]);
  const learned = words.filter((w) => w.stage >= 5).length;
  const [srOk, setSrOk] = useState(false);
  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
    setSrOk(!!(w.SpeechRecognition || w.webkitSpeechRecognition));
  }, []);

  const next = (m: Mode = mode) => {
    const pool = words.filter((w) => new Date(w.due_at).getTime() <= Date.now());
    const src = pool.length ? pool : [];
    if (!src.length) return setCur(null);
    const w = src[Math.floor(Math.random() * src.length)];
    const others = Array.from(new Set([...words.filter((x) => x.id !== w.id).map((x) => x.translation), ...FILLER])).filter((t) => t !== w.translation);
    setOpts([w.translation, ...others.sort(() => Math.random() - 0.5).slice(0, 3)].sort(() => Math.random() - 0.5));
    setResult(null);
    setPicked(null);
    setInput("");
    setHeard("");
    setCur(w);
    if (m === "choose" || m === "listen") speak(w.word);
  };

  const grade = async (ok: boolean) => {
    if (!cur) return;
    setResult(ok);
    const stage = ok ? Math.min(cur.stage + 1, DAYS.length - 1) : 0;
    const due_at = new Date(Date.now() + (ok ? DAYS[stage] * 864e5 : 10 * 6e4)).toISOString();
    setSession((s) => ({ ok: s.ok + (ok ? 1 : 0), total: s.total + 1 }));
    setWords((ws) => ws.map((w) => (w.id === cur.id ? { ...w, stage, due_at } : w)));
    if (ok && mode !== "speak") speak(cur.word);
    await supabase.from("words").update({ stage, due_at }).eq("id", cur.id);
  };

  const listen = () => {
    const W = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
    const C = W.SpeechRecognition || W.webkitSpeechRecognition;
    if (!C || !cur) return;
    const r = new C();
    r.lang = "en-GB";
    r.interimResults = false;
    r.maxAlternatives = 3;
    r.onresult = (e) => {
      const alts = Array.from({ length: 3 }, (_, i) => e.results[0]?.[i]?.transcript).filter(Boolean) as string[];
      setHeard(alts[0] || "");
      grade(alts.some((a) => norm(a).includes(norm(cur.word))));
    };
    r.onerror = () => setListening(false);
    r.onend = () => setListening(false);
    setListening(true);
    r.start();
  };

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    if (!nw.word.trim() || !nw.translation.trim()) return;
    const { data: u } = await supabase.auth.getUser();
    const { data, error } = await supabase.from("words").insert({ student_id: u.user?.id, word: nw.word.trim(), translation: nw.translation.trim(), example: nw.example.trim() || null }).select("id, word, translation, example, stage, due_at").single();
    if (error) return setErr(error.code === "23505" ? "Это слово уже есть в словаре" : "Не удалось добавить слово");
    setWords([data as W, ...words]);
    setNw({ word: "", translation: "", example: "" });
  };
  const remove = async (id: string) => {
    setWords(words.filter((w) => w.id !== id));
    await supabase.from("words").delete().eq("id", id);
  };
  const shown = words.filter((w) => !q || (w.word + " " + w.translation).toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="h-page">Словарь</h1>
        <p className="mt-1 max-w-2xl text-mute">Слова из уроков попадают сюда сами. Верный ответ — слово вернётся через 1, 3, 7, 14, 30 и 60 дней. Ошибка — повторим сегодня же.</p>
      </div>

      <div className="no-scrollbar flex gap-2 overflow-x-auto">
        {MODES.map((m) => (
          <button key={m.id} disabled={m.id === "speak" && !srOk} onClick={() => { setMode(m.id); setCur(null); }} className={clsx("flex flex-none items-center gap-3 rounded-2xl border px-4 py-3 text-left transition disabled:opacity-40", mode === m.id ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/30")} title={m.id === "speak" && !srOk ? "Распознавание речи работает в Chrome и Safari" : ""}>
            <m.icon className="h-5 w-5" />
            <span><b className="block text-[14px]">{m.label}</b><span className={clsx("text-[12px]", mode === m.id ? "text-white/60" : "text-mute")}>{m.note}</span></span>
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <section className="card-dark relative flex min-h-[420px] flex-col justify-center overflow-hidden">
          <div className="absolute inset-x-7 top-6 flex items-center justify-between text-[12px] text-white/40">
            <span>{MODES.find((m) => m.id === mode)?.label}</span>
            <span className="tabular-nums">{session.total ? `${session.ok}/${session.total} верно` : `${due.length} к повторению`}</span>
          </div>
          <AnimatePresence mode="wait">
            {cur ? (
              <motion.div key={cur.id + session.total + mode} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -14 }} className="text-center">
                {mode === "choose" && (
                  <>
                    <button onClick={() => speak(cur.word)} className="mx-auto flex items-center gap-3 text-[42px] numeral sm:text-[52px]">{cur.word} <Volume2 className="h-6 w-6 text-white/40" /></button>
                    <div className="mx-auto mt-8 grid max-w-xl gap-2 sm:grid-cols-2">
                      {opts.map((o, i) => {
                        const st = picked === null ? "" : o === cur.translation ? "ok" : picked === i ? "bad" : "dim";
                        return (
                          <button key={i} onClick={() => { if (picked !== null) return; setPicked(i); grade(o === cur.translation); }} disabled={picked !== null} className={clsx("min-h-[56px] rounded-2xl border px-4 py-3 text-[16px] font-semibold transition", st === "" && "border-white/15 hover:border-white/50 hover:bg-white/5", st === "ok" && "border-mint bg-mint text-white", st === "bad" && "animate-shake border-coral bg-coral text-white", st === "dim" && "border-white/10 opacity-30")}>
                            {o}
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
                {(mode === "write" || mode === "listen") && (
                  <>
                    {mode === "write" ? (
                      <p className="text-[34px] numeral sm:text-[42px]">{cur.translation}</p>
                    ) : (
                      <button onClick={() => speak(cur.word, 0.85)} className="mx-auto grid h-24 w-24 place-items-center rounded-full bg-white text-ink transition hover:scale-105" aria-label="Прослушать слово"><Volume2 className="h-9 w-9" /></button>
                    )}
                    <form onSubmit={(e) => { e.preventDefault(); if (result === null && input.trim()) grade(norm(input) === norm(cur.word)); }} className="mx-auto mt-8 flex max-w-md gap-2">
                      <input autoFocus value={input} disabled={result !== null} onChange={(e) => setInput(e.target.value)} placeholder="Напишите по-английски" className={clsx("min-h-[52px] flex-1 rounded-2xl border bg-white/5 px-4 text-center text-[18px] text-white outline-none placeholder:text-white/30", result === null ? "border-white/20 focus:border-white/60" : result ? "border-mint" : "border-coral")} autoCapitalize="off" autoComplete="off" spellCheck={false} aria-label="Ответ" />
                      {result === null && <button className="btn-sun">Проверить</button>}
                    </form>
                    {result === false && <p className="mt-3 text-[18px]">Правильно: <b className="text-mint">{cur.word}</b></p>}
                  </>
                )}
                {mode === "speak" && (
                  <>
                    <p className="text-[42px] numeral sm:text-[52px]">{cur.word}</p>
                    <p className="text-white/50">{cur.translation}</p>
                    <div className="mt-8 flex justify-center gap-3">
                      <button onClick={() => speak(cur.word, 0.85)} className="btn bg-white/10 text-white hover:bg-white/15"><Volume2 className="h-4 w-4" /> Как звучит</button>
                      <button onClick={listen} disabled={listening || result !== null} className={clsx("btn", listening ? "bg-coral text-white" : "btn-sun")}><Mic className="h-4 w-4" /> {listening ? "Слушаю..." : "Произнести"}</button>
                    </div>
                    {heard && <p className="mt-4 text-white/60">Распознано: «{heard}» — {result ? <b className="text-mint">отлично!</b> : <b className="text-coral">попробуйте ещё</b>}</p>}
                  </>
                )}
                {result !== null && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-6">
                    {cur.example && <p className="font-serif text-[20px] italic text-white/70">“{cur.example}”</p>}
                    <button className="btn-sun mt-5" onClick={() => next()}>Следующее слово</button>
                  </motion.div>
                )}
              </motion.div>
            ) : (
              <motion.div key="start" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center">
                <p className="text-[88px] numeral leading-none tabular-nums">{due.length}</p>
                <p className="mt-2 text-white/60">{plural(due.length, "слово ждёт", "слова ждут", "слов ждут")} повторения</p>
                {session.total > 0 && <p className="mt-4 text-white/80">За эту тренировку: {session.ok} из {session.total} верно</p>}
                <button className="btn-sun mt-8" disabled={!due.length} onClick={() => next()}>{session.total ? "Ещё раунд" : "Начать тренировку"}</button>
                {!due.length && <p className="mt-3 text-[13px] text-white/40">Все слова повторены. Возвращайтесь завтра.</p>}
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        <section className="card">
          <div className="flex items-center justify-between">
            <h2 className="h-card">Мой словарь</h2>
            <span className="text-[13px] text-mute">{words.length} всего · {learned} выучено</span>
          </div>
          <form onSubmit={add} className="mt-4 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <input className="input" placeholder="Слово" value={nw.word} onChange={(e) => setNw({ ...nw, word: e.target.value })} aria-label="Слово" />
            <input className="input" placeholder="Перевод" value={nw.translation} onChange={(e) => setNw({ ...nw, translation: e.target.value })} aria-label="Перевод" />
            <button className="btn-primary"><Plus className="h-4 w-4" /> Добавить</button>
            <input className="input sm:col-span-3" placeholder="Пример (необязательно)" value={nw.example} onChange={(e) => setNw({ ...nw, example: e.target.value })} aria-label="Пример" />
          </form>
          {err && <p className="mt-2 text-sm font-semibold text-coral">{err}</p>}
          <div className="relative mt-4">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" />
            <input className="input pl-10" placeholder="Поиск" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Поиск по словарю" />
          </div>
          <ul className="mt-2 max-h-[420px] divide-y divide-line overflow-y-auto">
            {shown.map((w) => (
              <li key={w.id} className="group flex items-center gap-3 py-3">
                <button onClick={() => speak(w.word)} className="grid h-8 w-8 flex-none place-items-center rounded-lg text-mute hover:bg-paper hover:text-ink" aria-label={`Произнести ${w.word}`}><Volume2 className="h-4 w-4" /></button>
                <div className="min-w-0 flex-1"><b>{w.word}</b> <span className="text-mute">— {w.translation}</span></div>
                <span className="flex gap-0.5" title={`Знание: ${Math.min(w.stage, 5)} из 5`}>{[1, 2, 3, 4, 5].map((i) => <i key={i} className={clsx("h-1.5 w-3 rounded-full", i <= w.stage ? "bg-mint" : "bg-line")} />)}</span>
                <button onClick={() => remove(w.id)} className="rounded-lg p-2 text-mute opacity-0 transition hover:text-coral group-hover:opacity-100 focus:opacity-100" aria-label={`Удалить ${w.word}`}><Trash2 className="h-4 w-4" /></button>
              </li>
            ))}
            {!shown.length && <li className="py-6 text-center text-mute">{words.length ? "Ничего не найдено" : "Слова появятся после первого урока"}</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}
