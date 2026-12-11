"use client";
import { useRef, useState } from "react";
import { motion } from "framer-motion";
import clsx from "clsx";
import { AlertCircle, Check, Loader2, Sparkles, Wand2, X } from "lucide-react";
import type { Step } from "@/lib/exercise";
import { LEVELS, kindMeta, type Kind, type Word } from "@/lib/builder";

type Plan = { kind: Kind; focus: string };
type Result = { title: string; subtitle: string; level: string; steps: Step[]; homework: Step[]; words: Word[] };
type Props = { enabled: boolean; level: string; topic: string; hasContent: boolean; onClose: () => void; onDone: (r: Result, mode: "replace" | "append") => void };

const IDEAS = ["Travel: at the airport", "Job interview", "Present Perfect vs Past Simple", "Ordering food in a café", "IELTS Speaking Part 2: a memorable trip", "Music and emotions", "Small talk at work", "Conditionals: what would you do?"];

async function call(body: object) {
  const r = await fetch("/api/ai/lesson", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({ error: "Сервер не ответил" }));
  if (!r.ok) throw new Error(j.error || "Ошибка");
  return j;
}

// выполняет задачи с ограничением параллельности
async function pool<T>(tasks: (() => Promise<T>)[], limit: number) {
  const out: T[] = new Array(tasks.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, async () => {
    while (next < tasks.length) { const i = next++; out[i] = await tasks[i](); }
  }));
  return out;
}

export default function AiGenerator({ enabled, level, topic, hasContent, onClose, onDone }: Props) {
  const [f, setF] = useState({ topic: topic || "", level: level || "B1", grammar: "", audience: "Взрослые", count: 6, notes: "" });
  const [phase, setPhase] = useState<"form" | "run" | "done">("form");
  const [plan, setPlan] = useState<(Plan & { hw?: boolean; status: "wait" | "run" | "ok" | "fail" })[]>([]);
  const [err, setErr] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const cancel = useRef(false);

  const run = async () => {
    if (!f.topic.trim()) return setErr("Напишите тему урока");
    setErr(""); setPhase("run"); cancel.current = false;
    try {
      const p = await call({ mode: "plan", ...f });
      const all: (Plan & { hw?: boolean; status: "wait" })[] = [...(p.plan as Plan[]).map((x) => ({ ...x, status: "wait" as const })), ...(p.homework as Plan[]).map((x) => ({ ...x, hw: true, status: "wait" as const }))];
      setPlan(all);
      const outline = (p.plan as Plan[]).map((x) => `${x.kind}: ${x.focus}`);
      const steps = await pool(all.map((x, i) => async () => {
        if (cancel.current) return null;
        setPlan((pl) => pl.map((y, j) => (j === i ? { ...y, status: "run" } : y)));
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            const r = await call({ mode: "step", ...f, title: p.title, kind: x.kind, focus: x.focus, homework: !!x.hw, outline });
            setPlan((pl) => pl.map((y, j) => (j === i ? { ...y, status: "ok" } : y)));
            return r.step as Step;
          } catch { /* повтор */ }
        }
        setPlan((pl) => pl.map((y, j) => (j === i ? { ...y, status: "fail" } : y)));
        return null;
      }), 3);
      if (cancel.current) return;
      const lesson = steps.filter((s, i) => s && !all[i].hw) as Step[];
      const homework = steps.filter((s, i) => s && all[i].hw) as Step[];
      if (!lesson.length) throw new Error("ИИ не смог собрать задания. Попробуйте уточнить тему");
      setResult({ title: p.title, subtitle: p.subtitle, level: f.level, steps: lesson, homework, words: p.words });
      setPhase("done");
    } catch (e) {
      setErr((e as Error).message);
      setPhase("form");
    }
  };

  const okN = plan.filter((p) => p.status === "ok").length;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-ink/50 p-4 backdrop-blur-sm" onClick={() => phase !== "run" && onClose()}>
      <motion.div initial={{ y: 30, scale: 0.97 }} animate={{ y: 0, scale: 1 }} exit={{ y: 30, opacity: 0 }} transition={{ type: "spring", damping: 26, stiffness: 300 }} className="relative w-full max-w-[620px] overflow-hidden rounded-[6px] bg-white shadow-lift" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Создать урок с ИИ">
        <div className="relative bg-mesh p-7 text-white">
          <button type="button" onClick={() => { cancel.current = true; onClose(); }} className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white/15 hover:bg-white/25" aria-label="Закрыть"><X className="h-5 w-5" /></button>
          <span className="tile h-12 w-12 bg-white/20"><Wand2 className="h-6 w-6" /></span>
          <h2 className="mt-4 text-[26px] font-bold tracking-tight">Урок с помощью ИИ</h2>
          <p className="mt-1 max-w-md text-white/85">Опишите тему — Claude соберёт план, задания, домашку и слова. Всё можно будет отредактировать.</p>
        </div>

        {!enabled ? (
          <div className="p-7">
            <p className="flex items-start gap-3 rounded-2xl bg-sun-soft p-4 text-[15px]"><AlertCircle className="mt-0.5 h-5 w-5 flex-none text-gold" /> ИИ пока не подключён. Администратору нужно добавить переменную <b>ANTHROPIC_API_KEY</b> в настройках Netlify и пересобрать сайт.</p>
          </div>
        ) : phase === "form" ? (
          <div className="space-y-4 p-7">
            <label className="block">
              <span className="label">Тема урока</span>
              <input className="input" value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })} placeholder="Например: Travel — at the airport" autoFocus />
            </label>
            <div className="flex flex-wrap gap-1.5">
              {IDEAS.map((t, i) => <button key={t} type="button" onClick={() => setF({ ...f, topic: t })} className={clsx("rounded-full px-3 py-1.5 text-[13px] font-semibold transition hover:scale-[1.03]", ["bg-cobalt-soft text-cobalt", "bg-pink-soft text-pink", "bg-sky-soft text-sky", "bg-orange-soft text-orange"][i % 4])}>{t}</button>)}
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block"><span className="label">Уровень</span><select className="input" value={f.level} onChange={(e) => setF({ ...f, level: e.target.value })}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select></label>
              <label className="block"><span className="label">Для кого</span><select className="input" value={f.audience} onChange={(e) => setF({ ...f, audience: e.target.value })}>{["Взрослые", "Подростки 13–17", "IELTS", "SAT", "Бизнес"].map((l) => <option key={l}>{l}</option>)}</select></label>
              <label className="block"><span className="label">Заданий</span><select className="input" value={f.count} onChange={(e) => setF({ ...f, count: Number(e.target.value) })}>{[4, 5, 6, 7, 8, 10].map((n) => <option key={n}>{n}</option>)}</select></label>
            </div>
            <label className="block"><span className="label">Грамматика <span className="font-normal text-mute">— необязательно</span></span><input className="input" value={f.grammar} onChange={(e) => setF({ ...f, grammar: e.target.value })} placeholder="Present Perfect: ever / never" /></label>
            <label className="block"><span className="label">Пожелания <span className="font-normal text-mute">— необязательно</span></span><textarea className="input min-h-[80px] py-3" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} placeholder="Ученик — дизайнер, любит кино. Больше разговора, меньше теста." /></label>
            {err && <p className="flex items-center gap-2 rounded-xl bg-coral-soft px-3 py-2 text-[14px] font-semibold text-coral"><AlertCircle className="h-4 w-4" /> {err}</p>}
            <button type="button" onClick={run} className="btn-primary w-full text-[16px]"><Sparkles className="h-5 w-5" /> Сгенерировать урок</button>
          </div>
        ) : (
          <div className="p-7">
            <div className="flex items-center justify-between">
              <b className="text-[17px]">{phase === "done" ? "Урок готов" : plan.length ? "Собираю задания…" : "Составляю план урока…"}</b>
              {plan.length > 0 && <span className="text-[14px] font-semibold tabular-nums text-mute">{okN} / {plan.length}</span>}
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-paper-2">
              <motion.div className="h-full rounded-full bg-cobalt" animate={{ width: `${plan.length ? Math.max(8, (okN / plan.length) * 100) : 8}%` }} />
            </div>
            <ul className="mt-5 max-h-[320px] space-y-2 overflow-y-auto">
              {plan.map((p, i) => {
                const m = kindMeta(p.kind);
                return (
                  <motion.li key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }} className="flex items-center gap-3 rounded-2xl border border-line p-3">
                    <span className={clsx("tile h-8 w-8 rounded-xl text-[12px] font-bold text-white", m.tone)}>{i + 1}</span>
                    <span className="min-w-0 flex-1">
                      <b className="block text-[14px]">{p.hw ? "Домашка · " : ""}{m.label}</b>
                      <span className="block truncate text-[13px] text-mute">{p.focus}</span>
                    </span>
                    {p.status === "ok" ? <Check className="h-5 w-5 text-mint" /> : p.status === "fail" ? <AlertCircle className="h-5 w-5 text-coral" /> : p.status === "run" ? <Loader2 className="h-5 w-5 animate-spin text-cobalt" /> : <span className="h-2 w-2 rounded-full bg-line" />}
                  </motion.li>
                );
              })}
              {!plan.length && [0, 1, 2, 3].map((i) => <li key={i} className="h-[58px] animate-pulse rounded-2xl bg-paper" />)}
            </ul>
            {phase === "done" && result && (
              <div className="mt-5 space-y-2">
                <p className="text-[14px] text-mute">«{result.title}» · {result.steps.length} заданий, домашка {result.homework.length}, слов {result.words.length}</p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => onDone(result, "replace")} className="btn-primary flex-1">{hasContent ? "Заменить текущий урок" : "Открыть в редакторе"}</button>
                  {hasContent && <button type="button" onClick={() => onDone(result, "append")} className="btn-ghost flex-1">Добавить в конец</button>}
                </div>
              </div>
            )}
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
