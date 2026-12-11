"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronLeft, ChevronRight, Lightbulb, MessageCircle, Star } from "lucide-react";
import clsx from "clsx";
import { useState, type ReactNode } from "react";
import { type BookState, type Step, type StepState, itemCount, maxPoints, norm, points, seeded, stepDone, wordCount, youtubeId } from "@/lib/exercise";
import Recorder from "./Recorder";

type Props = {
  steps: Step[];
  state: BookState;
  onChange: (s: BookState) => void;
  seed: string;
  readOnly?: boolean;
  badge?: ReactNode;
  title: string;
  subtitle?: string | null;
  onFinish?: () => void;
  finishLabel?: string;
};

export default function ExercisePlayer({ steps, state, onChange, seed, readOnly, badge, title, subtitle, onFinish, finishLabel = "Завершить" }: Props) {
  const si = Math.min(state.step ?? 0, Math.max(steps.length - 1, 0));
  const step = steps[si];
  const r: StepState = state.steps?.[si] || {};
  const max = maxPoints(steps);
  const got = points(steps, state);

  const setR = (patch: StepState) => {
    if (readOnly) return;
    onChange({ ...state, steps: { ...(state.steps || {}), [si]: { ...r, ...patch } } });
  };
  const go = (i: number) => {
    const next: BookState = { ...state, step: i };
    const s = steps[i];
    if ((s?.kind === "speak" || s?.kind === "theory") && !state.steps?.[i]?.seen && !readOnly) next.steps = { ...(state.steps || {}), [i]: { seen: true } };
    onChange(next);
  };

  if (!steps.length) return <div className="card p-8 text-mute">В этом уроке пока нет заданий.</div>;

  return (
    <div className="card overflow-hidden p-0">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-5">
        <div>
          {badge}
          <h2 className="text-xl font-bold tracking-tight">{title}</h2>
          {subtitle && <p className="text-mute">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-2 rounded-xl bg-sun-soft px-3 py-2 font-semibold tabular-nums">
          <Star className="h-4 w-4 fill-sun text-sun" /> {got} / {max}
        </div>
      </div>

      <div className="no-scrollbar flex gap-2 overflow-x-auto border-b border-line px-6 py-3">
        {steps.map((s, i) => (
          <button
            key={i}
            onClick={() => go(i)}
            className={clsx(
              "flex flex-none items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition",
              i === si ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/40",
            )}
          >
            <span className="tabular-nums opacity-60">{i + 1}</span> {s.title}
            {stepDone(s, state.steps?.[i]) && <Check className={clsx("h-4 w-4", i === si ? "text-sun" : "text-mint")} />}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={si}
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -16 }}
          transition={{ duration: 0.22 }}
          className="px-6 py-6"
        >
          <h3 className="h-card">{step.heading}</h3>
          {step.task && <p className="mt-1 text-mute">{step.task}</p>}
          {"rule" in step && step.rule && (
            <div className="mt-4 flex gap-3 rounded-2xl bg-cobalt-soft p-4 text-[15px]">
              <Lightbulb className="mt-0.5 h-5 w-5 flex-none text-cobalt" />
              <p>{step.rule}</p>
            </div>
          )}
          <div className="mt-5">
            <StepBody step={step} r={r} setR={setR} seed={seed + si} readOnly={readOnly} />
          </div>
        </motion.div>
      </AnimatePresence>

      <div className="flex items-center justify-between gap-3 border-t border-line px-6 py-4">
        <button className="btn-ghost" disabled={si === 0} onClick={() => go(si - 1)}>
          <ChevronLeft className="h-4 w-4" /> Назад
        </button>
        {si < steps.length - 1 ? (
          <button className="btn-primary" onClick={() => go(si + 1)}>
            Дальше <ChevronRight className="h-4 w-4" />
          </button>
        ) : (
          onFinish && (
            <button className="btn-sun" onClick={onFinish}>
              {finishLabel}
            </button>
          )
        )}
      </div>
    </div>
  );
}

function StepBody({ step, r, setR, seed, readOnly }: { step: Step; r: StepState; setR: (p: StepState) => void; seed: string; readOnly?: boolean }) {
  const done = (i: number) => r["r" + i] === "ok" || r["r" + i] === "x";

  if (step.kind === "speak")
    return (
      <ol className="space-y-3">
        {step.questions.map((q, i) => (
          <li key={i} className="flex gap-3 rounded-2xl bg-paper p-4 text-[17px]">
            <MessageCircle className="mt-1 h-5 w-5 flex-none text-cobalt" />
            {q}
          </li>
        ))}
        <p className="pt-1 text-sm text-mute">Устное задание: баллы за него не начисляются.</p>
      </ol>
    );

  if (step.kind === "theory") {
    const yt = youtubeId(step.video);
    return (
      <div className="space-y-4">
        {yt && (
          <div className="aspect-video overflow-hidden rounded-2xl bg-ink">
            <iframe className="h-full w-full" src={`https://www.youtube-nocookie.com/embed/${yt}`} title={step.heading} allow="accelerometer; encrypted-media; picture-in-picture" allowFullScreen />
          </div>
        )}
        {!yt && step.video && <a href={step.video} target="_blank" rel="noreferrer" className="btn-outline">Смотреть видео</a>}
        <div className="space-y-3 rounded-2xl bg-paper p-5 text-[16px] leading-relaxed">
          {step.paragraphs.map((p, i) => <p key={i}>{p.split(/\*\*(.+?)\*\*/g).map((t, k) => (k % 2 ? <b key={k} className="rounded bg-sun-soft px-1 text-ink">{t}</b> : t))}</p>)}
        </div>
      </div>
    );
  }

  if (step.kind === "write") {
    const text = String(r.t || "");
    const n = wordCount(text);
    const min = step.minWords || 0;
    return (
      <div>
        <p className="mb-3 rounded-2xl bg-paper p-4 text-[16px]">{step.prompt}</p>
        <textarea value={text} disabled={readOnly || !!r.sent} onChange={(e) => setR({ t: e.target.value })} rows={8} className="input min-h-[200px] py-3 leading-relaxed" placeholder="Пишите здесь..." aria-label="Ваш ответ" />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <span className={clsx("text-sm tabular-nums", n >= min ? "text-mint" : "text-mute")}>{n} {min ? `/ ${min}` : ""} слов</span>
          {r.sent ? <span className="pill !bg-mint-soft !text-mint">Отправлено на проверку</span> : !readOnly && <button className="btn-primary" disabled={n < Math.max(1, min)} onClick={() => setR({ sent: 1 })}>Отправить на проверку</button>}
        </div>
      </div>
    );
  }

  if (step.kind === "record")
    return (
      <div className="space-y-4">
        {step.prompts.map((p, i) => (
          <div key={i} className="rounded-2xl border border-line p-4">
            <p className="mb-3 text-[16px]">{p}</p>
            <Recorder path={typeof r["a" + i] === "string" ? String(r["a" + i]) : null} name={`${seed}-${i}`} readOnly={readOnly} onSaved={(path) => setR({ ["a" + i]: path })} />
          </div>
        ))}
      </div>
    );

  if (step.kind === "choose" || step.kind === "tf") {
    const items = step.kind === "choose" ? step.items : step.items;
    return (
      <div>
        {step.kind === "tf" && <div className="mb-5 rounded-2xl bg-paper p-5 text-[17px] leading-relaxed">{step.text}</div>}
        <div className="divide-y divide-line">
          {items.map((it, i) => {
            const opts = step.kind === "choose" ? (it as { options: string[] }).options : ["True", "False"];
            const correct = step.kind === "choose" ? (it as { answer: number }).answer : (it as { answer: boolean }).answer ? 0 : 1;
            return (
              <div key={i} className="py-4 first:pt-0">
                <p className="mb-3 text-[17px]">
                  <span className="mr-2 text-mute tabular-nums">{i + 1}.</span>
                  {it.q}
                </p>
                <div className="flex flex-wrap gap-2">
                  {opts.map((o, j) => {
                    const st = done(i) && j === correct ? "ok" : r["p" + i] === j && j !== correct ? "bad" : "";
                    return (
                      <button
                        key={j}
                        disabled={done(i) || readOnly}
                        onClick={() => (j === correct ? setR({ ["r" + i]: r["p" + i] !== undefined ? "x" : "ok" }) : setR({ ["p" + i]: j }))}
                        className={clsx("opt", st === "ok" && "opt-ok", st === "bad" && "opt-bad animate-shake")}
                      >
                        {o}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (step.kind === "gap")
    return <GapStep step={step} r={r} setR={setR} readOnly={readOnly} />;

  if (step.kind === "match") return <MatchStep pairs={step.pairs} r={r} setR={setR} seed={seed} readOnly={readOnly} />;

  if (step.kind === "order")
    return (
      <div className="space-y-6">
        {step.items.map((it, i) => {
          const cur = (r["c" + i] as number[]) || [];
          const pool = seeded(it.words.map((_, j) => j), seed + i).filter((j) => !cur.includes(j));
          const ok = done(i);
          return (
            <div key={i}>
              <p className="mb-2 text-sm text-mute">Предложение {i + 1}</p>
              <div className={clsx("mb-3 flex min-h-[56px] flex-wrap gap-2 rounded-2xl border-2 border-dashed p-2", ok ? "border-mint bg-mint-soft" : r["w" + i] ? "border-coral bg-coral-soft" : "border-line")}>
                {ok ? (
                  <span className="flex items-center gap-2 px-2 font-semibold text-mint">
                    <Check className="h-4 w-4" />
                    {it.answer}
                  </span>
                ) : (
                  cur.map((j) => (
                    <button key={j} disabled={readOnly} className="chip" onClick={() => setR({ ["c" + i]: cur.filter((x) => x !== j) })}>
                      {it.words[j]}
                    </button>
                  ))
                )}
              </div>
              {!ok && (
                <div className="flex flex-wrap items-center gap-2">
                  {pool.map((j) => (
                    <button key={j} disabled={readOnly} className="chip" onClick={() => setR({ ["c" + i]: [...cur, j], ["w" + i]: undefined })}>
                      {it.words[j]}
                    </button>
                  ))}
                  <button
                    className="btn-ghost ml-auto"
                    disabled={readOnly || cur.length < it.words.length}
                    onClick={() => {
                      const s = cur.map((j) => it.words[j]).join(" ");
                      if (norm(s) === norm(it.answer)) setR({ ["r" + i]: r["m" + i] ? "x" : "ok" });
                      else setR({ ["m" + i]: 1, ["w" + i]: 1, ["c" + i]: [] });
                    }}
                  >
                    Проверить
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );

  return null;
}

function GapStep({ step, r, setR, readOnly }: { step: Extract<Step, { kind: "gap" }>; r: StepState; setR: (p: StepState) => void; readOnly?: boolean }) {
  const check = () => {
    const patch: StepState = {};
    step.items.forEach((it, i) => {
      if (r["r" + i] === "ok" || r["r" + i] === "x") return;
      const v = norm(String(r["v" + i] || ""));
      if (!v) return;
      if (it.answers.some((a) => norm(a) === v)) {
        patch["r" + i] = r["t" + i] ? "x" : "ok";
        patch["f" + i] = "Верно!";
      } else {
        const t = Number(r["t" + i] || 0) + 1;
        patch["t" + i] = t;
        if (t >= 2) {
          patch["r" + i] = "x";
          patch["f" + i] = "Правильный ответ: " + it.answers[0];
        } else patch["f" + i] = "Неверно, попробуйте ещё раз";
      }
    });
    setR(patch);
  };
  return (
    <div>
      <div className="divide-y divide-line">
        {step.items.map((it, i) => {
          const done = r["r" + i] === "ok" || r["r" + i] === "x";
          return (
            <div key={i} className="py-4 first:pt-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-2 text-[17px] leading-loose">
                <span className="text-mute tabular-nums">{i + 1}.</span>
                {it.before && <span>{it.before}</span>}
                <input
                  value={done ? String(r["v" + i] && r["r" + i] === "ok" ? r["v" + i] : it.answers[0]) : String(r["v" + i] || "")}
                  disabled={done || readOnly}
                  onChange={(e) => setR({ ["v" + i]: e.target.value })}
                  onKeyDown={(e) => e.key === "Enter" && check()}
                  aria-label={`Ответ ${i + 1}`}
                  autoComplete="off"
                  className={clsx(
                    "w-48 rounded-t-lg border-0 border-b-2 bg-cobalt-soft px-3 py-1.5 text-center text-base outline-none transition focus:bg-white",
                    done ? (r["r" + i] === "ok" ? "border-mint bg-mint-soft text-mint" : "border-sun bg-sun-soft") : "border-cobalt",
                  )}
                />
                {it.after && <span>{it.after}</span>}
                <span className="text-sm text-mute">({it.hint})</span>
              </div>
              {typeof r["f" + i] === "string" && (
                <p className={clsx("mt-1 text-sm font-semibold", r["r" + i] === "ok" ? "text-mint" : r["r" + i] === "x" ? "text-ink" : "text-coral")}>{String(r["f" + i])}</p>
              )}
            </div>
          );
        })}
      </div>
      {!readOnly && (
        <button className="btn-primary mt-4" onClick={check}>
          Проверить
        </button>
      )}
    </div>
  );
}

function MatchStep({ pairs, r, setR, seed, readOnly }: { pairs: [string, string][]; r: StepState; setR: (p: StepState) => void; seed: string; readOnly?: boolean }) {
  const [sel, setSel] = useState<number | null>(null);
  const [bad, setBad] = useState<number | null>(null);
  const right = seeded(pairs.map((_, i) => i), seed);
  const solved = (i: number) => r["r" + i] === "ok" || r["r" + i] === "x";
  const left = seeded(pairs.map((_, i) => i), seed + "L");
  return (
    <div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-2">
          {left.map((i) => (
            <button
              key={i}
              disabled={solved(i) || readOnly}
              onClick={() => setSel(i)}
              className={clsx("chip justify-start text-left", solved(i) && "chip-ok", sel === i && "chip-sel")}
            >
              {pairs[i][0]}
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-2">
          {right.map((i) => (
            <button
              key={i}
              disabled={solved(i) || readOnly}
              onClick={() => {
                if (sel === null) return;
                if (sel === i) {
                  setR({ ["r" + i]: r["m" + i] ? "x" : "ok" });
                  setSel(null);
                } else {
                  setR({ ["m" + sel]: 1 });
                  setBad(i);
                  setTimeout(() => setBad(null), 400);
                }
              }}
              className={clsx("chip justify-start text-left", solved(i) && "chip-ok", bad === i && "opt-bad animate-shake")}
            >
              {pairs[i][1]}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export { itemCount };
