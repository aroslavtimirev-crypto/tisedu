"use client";
import clsx from "clsx";
import { Check, Plus, X } from "lucide-react";
import type { Step } from "@/lib/exercise";

type Props = { step: Step; onChange: (s: Step) => void };

const In = (p: React.InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={clsx("input min-h-[42px] text-[15px]", p.className)} />;
const Area = (p: React.TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={clsx("input min-h-[96px] py-3 text-[15px] leading-relaxed", p.className)} />;
const Del = ({ onClick, label = "Удалить" }: { onClick: () => void; label?: string }) => (
  <button type="button" onClick={onClick} className="grid h-9 w-9 flex-none place-items-center rounded-xl text-mute transition hover:bg-coral-soft hover:text-coral" aria-label={label}><X className="h-4 w-4" /></button>
);
const Add = ({ onClick, children }: { onClick: () => void; children: React.ReactNode }) => (
  <button type="button" onClick={onClick} className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-[14px] font-semibold text-cobalt transition hover:bg-cobalt-soft"><Plus className="h-4 w-4" /> {children}</button>
);
const Row = ({ n, children }: { n: number; children: React.ReactNode }) => (
  <div className="flex gap-3 rounded-2xl border border-line bg-paper/60 p-3">
    <span className="mt-2 grid h-6 w-6 flex-none place-items-center rounded-full bg-white text-[12px] font-bold text-mute ring-1 ring-line">{n}</span>
    <div className="min-w-0 flex-1 space-y-2">{children}</div>
  </div>
);

function StringList({ values, onChange, placeholder, addLabel, area }: { values: string[]; onChange: (v: string[]) => void; placeholder: string; addLabel: string; area?: boolean }) {
  return (
    <div className="space-y-2">
      {values.map((v, i) => (
        <div key={i} className="flex items-start gap-2">
          {area ? (
            <Area value={v} placeholder={placeholder} onChange={(e) => onChange(values.map((x, j) => (j === i ? e.target.value : x)))} />
          ) : (
            <In value={v} placeholder={placeholder} onChange={(e) => onChange(values.map((x, j) => (j === i ? e.target.value : x)))} />
          )}
          {values.length > 1 && <Del onClick={() => onChange(values.filter((_, j) => j !== i))} />}
        </div>
      ))}
      <Add onClick={() => onChange([...values, ""])}>{addLabel}</Add>
    </div>
  );
}

export default function StepEditor({ step, onChange }: Props) {
  const set = (patch: Partial<Step>) => onChange({ ...step, ...patch } as Step);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-[1fr_2fr]">
        <label className="block"><span className="label">Вкладка</span><In value={step.title} maxLength={40} onChange={(e) => set({ title: e.target.value })} placeholder="Warm-up" /></label>
        <label className="block"><span className="label">Заголовок задания</span><In value={step.heading} onChange={(e) => set({ heading: e.target.value })} placeholder="Что сделать ученику" /></label>
      </div>
      <label className="block"><span className="label">Подсказка к заданию <span className="font-normal text-mute">— необязательно</span></span><In value={step.task || ""} onChange={(e) => set({ task: e.target.value || undefined })} placeholder="Например: обсудите с преподавателем" /></label>

      {(step.kind === "choose" || step.kind === "gap") && (
        <label className="block"><span className="label">Правило-подсказка <span className="font-normal text-mute">— открывается по кнопке</span></span><Area className="min-h-[70px]" value={step.rule || ""} onChange={(e) => set({ rule: e.target.value || undefined })} placeholder="Present Perfect = have/has + V3" /></label>
      )}

      {step.kind === "theory" && (
        <>
          <div><span className="label">Абзацы</span><StringList area values={step.paragraphs.length ? step.paragraphs : [""]} onChange={(v) => set({ paragraphs: v })} placeholder="Текст правила. **жирный** выделяет важное" addLabel="Абзац" /></div>
          <label className="block"><span className="label">Видео YouTube <span className="font-normal text-mute">— ссылка, необязательно</span></span><In value={step.video || ""} onChange={(e) => set({ video: e.target.value || undefined })} placeholder="https://youtu.be/..." /></label>
        </>
      )}

      {step.kind === "speak" && <div><span className="label">Вопросы</span><StringList values={step.questions} onChange={(v) => set({ questions: v })} placeholder="What do you usually do at weekends?" addLabel="Вопрос" /></div>}
      {step.kind === "record" && <div><span className="label">Темы для голосового ответа</span><StringList values={step.prompts} onChange={(v) => set({ prompts: v })} placeholder="Describe your favourite place in your city" addLabel="Тема" /></div>}

      {step.kind === "write" && (
        <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
          <label className="block"><span className="label">Задание</span><Area value={step.prompt} onChange={(e) => set({ prompt: e.target.value })} placeholder="Write an email to a friend about your last holiday" /></label>
          <label className="block"><span className="label">Минимум слов</span><In type="number" min={0} max={500} value={step.minWords ?? ""} onChange={(e) => set({ minWords: Number(e.target.value) || undefined })} /></label>
        </div>
      )}

      {step.kind === "choose" && (
        <div className="space-y-2">
          <span className="label">Вопросы <span className="font-normal text-mute">— отметьте правильный вариант галочкой</span></span>
          {step.items.map((it, i) => {
            const up = (p: Partial<typeof it>) => set({ items: step.items.map((x, j) => (j === i ? { ...x, ...p } : x)) });
            return (
              <Row key={i} n={i + 1}>
                <div className="flex gap-2"><In value={it.q} onChange={(e) => up({ q: e.target.value })} placeholder="She ___ to London last year." />{step.items.length > 1 && <Del onClick={() => set({ items: step.items.filter((_, j) => j !== i) })} />}</div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {it.options.map((o, k) => (
                    <div key={k} className="flex items-center gap-2">
                      <button type="button" onClick={() => up({ answer: k })} className={clsx("grid h-9 w-9 flex-none place-items-center rounded-xl border-2 transition", it.answer === k ? "border-mint bg-mint text-white" : "border-line bg-white text-transparent hover:border-mint/50")} aria-label="Правильный ответ"><Check className="h-4 w-4" strokeWidth={3} /></button>
                      <In value={o} onChange={(e) => up({ options: it.options.map((x, m) => (m === k ? e.target.value : x)) })} placeholder={`Вариант ${k + 1}`} />
                      {it.options.length > 2 && <Del onClick={() => up({ options: it.options.filter((_, m) => m !== k), answer: it.answer === k ? 0 : it.answer > k ? it.answer - 1 : it.answer })} />}
                    </div>
                  ))}
                </div>
                {it.options.length < 6 && <Add onClick={() => up({ options: [...it.options, ""] })}>Вариант</Add>}
              </Row>
            );
          })}
          <Add onClick={() => set({ items: [...step.items, { q: "", options: ["", ""], answer: 0 }] })}>Вопрос</Add>
        </div>
      )}

      {step.kind === "gap" && (
        <div className="space-y-2">
          <span className="label">Предложения <span className="font-normal text-mute">— текст до пропуска, ответ, текст после. Несколько верных ответов — через запятую</span></span>
          {step.items.map((it, i) => {
            const up = (p: Partial<typeof it>) => set({ items: step.items.map((x, j) => (j === i ? { ...x, ...p } : x)) });
            return (
              <Row key={i} n={i + 1}>
                <div className="grid gap-2 sm:grid-cols-[1fr_150px_1fr_auto]">
                  <In value={it.before} onChange={(e) => up({ before: e.target.value })} placeholder="I" />
                  <In value={it.answers.join(", ")} onChange={(e) => up({ answers: e.target.value.split(",").map((x) => x.trimStart()) })} placeholder="have been" className="border-orange/40 bg-orange-soft/40 font-semibold" />
                  <In value={it.after} onChange={(e) => up({ after: e.target.value })} placeholder="to Paris twice." />
                  {step.items.length > 1 && <Del onClick={() => set({ items: step.items.filter((_, j) => j !== i) })} />}
                </div>
                <In value={it.hint} onChange={(e) => up({ hint: e.target.value })} placeholder="Подсказка в скобках, например: be" />
              </Row>
            );
          })}
          <Add onClick={() => set({ items: [...step.items, { before: "", hint: "", after: "", answers: [""] }] })}>Предложение</Add>
        </div>
      )}

      {step.kind === "match" && (
        <div className="space-y-2">
          <span className="label">Пары <span className="font-normal text-mute">— минимум две</span></span>
          {step.pairs.map((p, i) => (
            <div key={i} className="flex items-center gap-2">
              <In value={p[0]} onChange={(e) => set({ pairs: step.pairs.map((x, j) => (j === i ? [e.target.value, x[1]] : x)) })} placeholder="reliable" />
              <span className="text-mute">—</span>
              <In value={p[1]} onChange={(e) => set({ pairs: step.pairs.map((x, j) => (j === i ? [x[0], e.target.value] : x)) })} placeholder="надёжный" />
              {step.pairs.length > 1 && <Del onClick={() => set({ pairs: step.pairs.filter((_, j) => j !== i) })} />}
            </div>
          ))}
          {step.pairs.length < 12 && <Add onClick={() => set({ pairs: [...step.pairs, ["", ""]] })}>Пара</Add>}
        </div>
      )}

      {step.kind === "order" && (
        <div className="space-y-2">
          <span className="label">Предложения <span className="font-normal text-mute">— слова перемешаются автоматически</span></span>
          {step.items.map((it, i) => (
            <div key={i} className="flex items-center gap-2">
              <In
                value={it.answer}
                onChange={(e) => set({ items: step.items.map((x, j) => (j === i ? { answer: e.target.value, words: e.target.value.replace(/[.!?]+$/, "").split(/\s+/).filter(Boolean) } : x)) })}
                placeholder="Have you ever been to London?"
              />
              {step.items.length > 1 && <Del onClick={() => set({ items: step.items.filter((_, j) => j !== i) })} />}
            </div>
          ))}
          <Add onClick={() => set({ items: [...step.items, { words: [], answer: "" }] })}>Предложение</Add>
        </div>
      )}

      {step.kind === "tf" && (
        <div className="space-y-3">
          <label className="block"><span className="label">Текст для чтения</span><Area className="min-h-[140px]" value={step.text} onChange={(e) => set({ text: e.target.value })} placeholder="Short reading text..." /></label>
          <span className="label">Утверждения</span>
          {step.items.map((it, i) => (
            <div key={i} className="flex items-center gap-2">
              <In value={it.q} onChange={(e) => set({ items: step.items.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)) })} placeholder="The author lives in London." />
              <div className="flex flex-none overflow-hidden rounded-xl border border-line">
                {[true, false].map((v) => (
                  <button key={String(v)} type="button" onClick={() => set({ items: step.items.map((x, j) => (j === i ? { ...x, answer: v } : x)) })} className={clsx("h-[42px] px-3 text-[13px] font-bold transition", it.answer === v ? (v ? "bg-mint text-white" : "bg-coral text-white") : "bg-white text-mute")}>{v ? "True" : "False"}</button>
                ))}
              </div>
              {step.items.length > 1 && <Del onClick={() => set({ items: step.items.filter((_, j) => j !== i) })} />}
            </div>
          ))}
          <Add onClick={() => set({ items: [...step.items, { q: "", answer: true }] })}>Утверждение</Add>
        </div>
      )}
    </div>
  );
}
