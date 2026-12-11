"use client";
import { useState, useTransition } from "react";
import clsx from "clsx";
import { ChevronDown, Loader2 } from "lucide-react";
import ExercisePlayer from "@/components/ExercisePlayer";
import { SCALE, gradeOf, gradeTone } from "@/lib/grades";
import { fmtDate } from "@/lib/format";
import type { BookState, Step } from "@/lib/exercise";
import { gradeHomework } from "./actions";

type H = { id: string; title: string; steps: Step[]; state: Record<string, unknown>; points: number; max_points: number; grade: string | null; teacher_comment: string | null; reviewed: boolean; completed_at: string; student: { full_name: string } | null; needs: boolean };

export default function ReviewList({ items, tz }: { items: H[]; tz: string }) {
  const [filter, setFilter] = useState<"todo" | "all">("todo");
  const [open, setOpen] = useState<string | null>(null);
  const shown = items.filter((h) => filter === "all" || (!h.reviewed && h.needs));
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="h-page">Проверка работ</h1>
          <p className="mt-1 text-mute">Письменные и устные ответы ждут вашей оценки. Тесты проверены автоматически — оценку можно изменить.</p>
        </div>
        <div className="flex gap-1 rounded-xl bg-white p-1 ring-1 ring-line">
          {([["todo", `Ждут проверки · ${items.filter((h) => !h.reviewed && h.needs).length}`], ["all", "Все работы"]] as const).map(([k, l]) => <button key={k} onClick={() => setFilter(k)} className={clsx("rounded-lg px-4 py-2 text-[14px] font-semibold", filter === k ? "bg-ink text-white" : "text-mute")}>{l}</button>)}
        </div>
      </div>
      {shown.length === 0 && <div className="card text-mute">{filter === "todo" ? "Всё проверено 🎉" : "Сданных работ пока нет."}</div>}
      <div className="space-y-3">
        {shown.map((h) => {
          const g = gradeOf(h.points, h.max_points, h.grade);
          return (
            <div key={h.id} className="card !p-0">
              <button onClick={() => setOpen(open === h.id ? null : h.id)} className="flex w-full flex-wrap items-center gap-4 px-6 py-4 text-left">
                <span className="min-w-0 flex-1"><b className="block">{h.student?.full_name} · {h.title}</b><span className="text-[13px] text-mute">Сдано {fmtDate(h.completed_at, tz)}{h.needs ? " · есть письмо/голос" : ""}</span></span>
                <span className={clsx("grid h-9 min-w-[48px] place-items-center rounded-xl px-2 font-bold", gradeTone(g))}>{g || "—"}</span>
                <ChevronDown className={clsx("h-5 w-5 text-mute transition", open === h.id && "rotate-180")} />
              </button>
              {open === h.id && <Review h={h} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Review({ h }: { h: H }) {
  const [state, setState] = useState<BookState>(h.state as BookState);
  const [grade, setGrade] = useState(h.grade || "");
  const [comment, setComment] = useState(h.teacher_comment || "");
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  return (
    <div className="space-y-4 border-t border-line p-4 sm:p-6">
      <ExercisePlayer steps={h.steps} state={state} onChange={setState} seed={h.id} readOnly title={h.title} />
      <div className="flex flex-wrap items-end gap-3 rounded-2xl bg-paper p-4">
        <div>
          <label className="label" htmlFor={`g-${h.id}`}>Оценка</label>
          <select id={`g-${h.id}`} className="input w-28" value={grade} onChange={(e) => setGrade(e.target.value)}>
            <option value="">Авто</option>
            {SCALE.map((s) => <option key={s.letter} value={s.letter}>{s.letter}</option>)}
          </select>
        </div>
        <div className="min-w-[220px] flex-1">
          <label className="label" htmlFor={`c-${h.id}`}>Комментарий ученику</label>
          <input id={`c-${h.id}`} className="input" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Что хорошо и что поправить" />
        </div>
        <button className="btn-primary" disabled={pending} onClick={() => start(async () => { const r = await gradeHomework(h.id, grade || null, comment); setMsg(r.error || "Сохранено, ученик получил уведомление"); })}>{pending && <Loader2 className="h-4 w-4 animate-spin" />} Сохранить</button>
      </div>
      {msg && <p className="text-[14px] font-semibold">{msg}</p>}
    </div>
  );
}
