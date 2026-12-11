"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import clsx from "clsx";
import { Camera, CheckCircle2, Clock, Loader2, MessageCircle, NotebookPen, Plus, Radio, Star, Trash2, Users } from "lucide-react";
import ExercisePlayer from "@/components/ExercisePlayer";
import Video from "@/components/Video";
import Countdown from "@/components/Countdown";
import ChatPanel from "@/components/ChatPanel";
import { createClient } from "@/lib/supabase/client";
import { type BookState, type Step, maxPoints, points } from "@/lib/exercise";
import { fmtTime, relDay } from "@/lib/format";
import { gradeOf, gradeTone } from "@/lib/grades";
import type { LessonStatus } from "@/lib/types";
import { completeLesson, rateLesson, type Mistake } from "./actions";

type Props = {
  lesson: { id: string; status: LessonStatus; starts_at: string; duration: number; state: BookState; report: string | null; rating: number | null; points: number; max_points: number; mistakes: Mistake[]; student_rating: number | null; student_comment: string | null };
  title: string;
  subtitle: string | null;
  steps: Step[];
  role: "student" | "teacher" | "parent";
  me: { id: string; name: string };
  student: { id: string; name: string; level: string | null; goal: string | null };
  teacher: { id: string; name: string };
  tz: string;
  jitsi: string;
};

export default function Classroom({ lesson, title, subtitle, steps, role, me, student, teacher, tz, jitsi }: Props) {
  const supabase = useRef(createClient()).current;
  const [state, setState] = useState<BookState>(lesson.state || {});
  const [online, setOnline] = useState(1);
  const [side, setSide] = useState<"notes" | "chat">("notes");
  const chan = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout>>();
  const closed = lesson.status !== "scheduled";
  const other = role === "teacher" ? student : teacher;

  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(t);
  }, []);
  const start = new Date(lesson.starts_at).getTime();
  const live = !closed && role !== "parent" && now !== null && now >= start - 15 * 6e4 && now <= start + lesson.duration * 6e4;

  useEffect(() => {
    if (role === "parent") return;
    const ch = supabase.channel(`lesson-${lesson.id}`, { config: { broadcast: { self: false }, presence: { key: role } } });
    ch.on("broadcast", { event: "state" }, ({ payload }) => {
      const p = payload as { from: string; state: BookState };
      setState((cur) => (p.from === "teacher" && role === "student" ? { ...cur, step: p.state.step } : p.state));
    })
      .on("presence", { event: "sync" }, () => setOnline(Object.keys(ch.presenceState()).length))
      .subscribe((s) => s === "SUBSCRIBED" && ch.track({ name: me.name }));
    chan.current = ch;
    return () => {
      supabase.removeChannel(ch);
    };
  }, [supabase, lesson.id, role, me.name]);

  const onChange = useCallback(
    (s: BookState) => {
      setState(s);
      chan.current?.send({ type: "broadcast", event: "state", payload: { from: role, state: s } });
      if (role === "student" && !closed) {
        clearTimeout(saveTimer.current);
        saveTimer.current = setTimeout(() => {
          supabase.rpc("save_lesson_state", { p_lesson: lesson.id, p_state: s, p_points: points(steps, s), p_max: maxPoints(steps) });
        }, 800);
      }
    },
    [role, closed, supabase, lesson.id, steps],
  );

  const g = lesson.status === "done" && lesson.max_points ? gradeOf(lesson.points, lesson.max_points) : null;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow capitalize">{relDay(lesson.starts_at, tz)}, {fmtTime(lesson.starts_at, tz)} · {lesson.duration} минут</p>
          <h1 className="h-page mt-1">{title}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {live && <span className="flex items-center gap-1.5 rounded-full bg-coral px-3 py-1.5 text-[13px] font-semibold text-white"><Radio className="h-4 w-4" /> Идёт урок</span>}
          {!closed && role !== "parent" && <span className="flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-[13px] font-semibold"><Users className="h-4 w-4" /> {online > 1 ? `${other.name} в классе` : `${other.name} не в классе`}</span>}
          {g && <span className={clsx("rounded-full px-3 py-1.5 text-[13px] font-bold", gradeTone(g))}>Оценка {g}</span>}
        </div>
      </div>

      {closed && role !== "teacher" && (
        <div className="mb-6 grid gap-6 lg:grid-cols-2">
          <section className="card">
            <h2 className="h-card">Отчёт преподавателя</h2>
            <p className="mt-2 whitespace-pre-wrap text-[15px] leading-relaxed">{lesson.report || "Отчёта нет."}</p>
            {role === "student" && <Link href="/homework" className="btn-primary mt-4">К домашке</Link>}
          </section>
          <section className="card">
            <h2 className="h-card">Ошибки урока · {lesson.mistakes.length}</h2>
            {lesson.mistakes.length === 0 ? (
              <p className="mt-2 text-mute">Преподаватель не отметил ошибок.</p>
            ) : (
              <ul className="mt-3 divide-y divide-line">
                {lesson.mistakes.map((m, i) => (
                  <li key={i} className="py-2.5">
                    <s className="text-coral decoration-coral/50">{m.wrong}</s> <span className="text-mute">→</span> <b className="text-mint">{m.right}</b>
                    {m.note && <p className="text-[13px] text-mute">{m.note}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>
          {role === "student" && lesson.status === "done" && <RateLesson id={lesson.id} initial={lesson.student_rating} comment={lesson.student_comment} />}
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
        <aside className="space-y-4 lg:sticky lg:top-24">
          {live ? (
            <Video domain={jitsi} room={`TIS-${lesson.id}`} name={me.name} />
          ) : (
            <div className="relative grid aspect-[4/3] place-items-center overflow-hidden rounded-3xl bg-ink p-6 text-center text-white">
              {closed ? (
                <div><CheckCircle2 className="mx-auto h-8 w-8 text-mint" /><p className="mt-2 font-semibold">Урок завершён</p><p className="text-[13px] text-white/50">Материалы урока остаются здесь</p></div>
              ) : (
                <div>
                  <Clock className="mx-auto h-7 w-7 text-white/60" />
                  <p className="mt-3 text-[13px] text-white/50">Видеосвязь откроется за 15 минут</p>
                  <p className="text-[30px] numeral tabular-nums"><Countdown to={lesson.starts_at} /></p>
                  {role !== "parent" && <Link href="/check" className="btn mt-4 bg-white/10 text-white hover:bg-white/15"><Camera className="h-4 w-4" /> Проверить камеру</Link>}
                </div>
              )}
            </div>
          )}

          {role === "teacher" && <TeacherPanel id={lesson.id} closed={closed} report={lesson.report} rating={lesson.rating} mistakes0={lesson.mistakes} studentNotes={state.notes} got={points(steps, state)} max={maxPoints(steps)} student={student} studentRating={lesson.student_rating} studentComment={lesson.student_comment} />}

          {role !== "parent" && (
            <div className="overflow-hidden rounded-3xl border border-line bg-white">
              <div className="grid grid-cols-2 border-b border-line text-[14px] font-semibold">
                {(["notes", "chat"] as const).map((k) => (
                  <button key={k} onClick={() => setSide(k)} className={clsx("flex items-center justify-center gap-2 py-3", side === k ? "bg-paper text-ink" : "text-mute")}>
                    {k === "notes" ? <NotebookPen className="h-4 w-4" /> : <MessageCircle className="h-4 w-4" />} {k === "notes" ? "Заметки" : "Чат"}
                  </button>
                ))}
              </div>
              {side === "notes" ? (
                <div className="p-3">
                  <textarea rows={6} disabled={role !== "student"} value={state.notes || ""} onChange={(e) => onChange({ ...state, notes: e.target.value })} placeholder={role === "student" ? "Новые слова, правила, вопросы к преподавателю" : "Здесь заметки ученика"} className="w-full resize-y rounded-2xl border-0 bg-paper p-3 text-[15px] outline-none focus:bg-white focus:ring-1 focus:ring-line" aria-label="Заметки на полях" />
                </div>
              ) : (
                <ChatPanel me={me.id} other={other.id} otherName={other.name} className="h-[340px]" compact />
              )}
            </div>
          )}
        </aside>

        <ExercisePlayer
          steps={steps}
          state={state}
          onChange={onChange}
          seed={lesson.id}
          readOnly={closed || role === "parent"}
          title={title}
          subtitle={subtitle}
          badge={role === "teacher" && !closed ? <span className="pill mb-2">Ответы ученика видны в реальном времени</span> : undefined}
        />
      </div>
    </div>
  );
}

function RateLesson({ id, initial, comment }: { id: string; initial: number | null; comment: string | null }) {
  const [stars, setStars] = useState(initial || 0);
  const [text, setText] = useState(comment || "");
  const [saved, setSaved] = useState(!!initial);
  const [pending, start] = useTransition();
  return (
    <section className="card lg:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="h-card">{saved ? "Спасибо за оценку!" : "Как прошёл урок?"}</h2>
          <p className="text-[14px] text-mute">Оценку видит только школа — она помогает улучшать уроки.</p>
        </div>
        <div className="flex items-center gap-1" role="radiogroup" aria-label="Оценка урока">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} onClick={() => { setStars(n); setSaved(false); }} aria-label={`${n} из 5`} className="p-1">
              <Star className={clsx("h-7 w-7 transition", n <= stars ? "fill-gold text-gold" : "text-line")} />
            </button>
          ))}
        </div>
      </div>
      {stars > 0 && !saved && (
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Что понравилось или что улучшить (необязательно)" aria-label="Комментарий" />
          <button className="btn-primary" disabled={pending} onClick={() => start(async () => { const r = await rateLesson(id, stars, text); if (!r.error) setSaved(true); })}>{pending && <Loader2 className="h-4 w-4 animate-spin" />} Отправить</button>
        </div>
      )}
    </section>
  );
}

function TeacherPanel({ id, closed, report, rating, mistakes0, studentNotes, got, max, student, studentRating, studentComment }: { id: string; closed: boolean; report: string | null; rating: number | null; mistakes0: Mistake[]; studentNotes?: string; got: number; max: number; student: { name: string; level: string | null; goal: string | null }; studentRating: number | null; studentComment: string | null }) {
  const [text, setText] = useState(report || "");
  const [stars, setStars] = useState<number>(rating || 5);
  const [mistakes, setMistakes] = useState<Mistake[]>(mistakes0.length ? mistakes0 : [{ wrong: "", right: "" }]);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  const finish = (status: "done" | "missed") =>
    start(async () => {
      if (status === "done" && text.trim().length < 10) return setErr("Напишите короткий отчёт: что прошли и что повторить");
      const r = await completeLesson(id, status, text, status === "done" ? stars : null, mistakes);
      if (r.error) setErr(r.error);
      else router.push("/teacher?closed=1");
    });
  const setM = (i: number, k: keyof Mistake, v: string) => setMistakes(mistakes.map((m, j) => (j === i ? { ...m, [k]: v } : m)));
  return (
    <div className="card space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <b className="block">{student.name}</b>
          <span className="text-[13px] text-mute">Уровень {student.level || "—"} · {student.goal || "цель не указана"}</span>
        </div>
        <span className="flex items-center gap-1 font-semibold tabular-nums"><Star className="h-4 w-4 fill-gold text-gold" /> {got}/{max}</span>
      </div>
      {studentNotes && (
        <div className="rounded-2xl bg-paper p-3 text-[13px]">
          <b className="block">Заметки ученика</b>
          <p className="whitespace-pre-wrap">{studentNotes}</p>
        </div>
      )}
      {closed ? (
        <div className="space-y-2 text-[14px]">
          <p className="text-mute">Урок закрыт.</p>
          {report && <p className="whitespace-pre-wrap">{report}</p>}
          {studentRating && <p>Оценка ученика: <b>{studentRating}/5</b>{studentComment ? ` — «${studentComment}»` : ""}</p>}
        </div>
      ) : (
        <>
          <div>
            <p className="label">Ошибки урока (ученик увидит их в отчёте и банке ошибок)</p>
            <div className="space-y-2">
              {mistakes.map((m, i) => (
                <div key={i} className="flex gap-1.5">
                  <input className="input min-h-[40px] text-[14px]" placeholder="Было" value={m.wrong} onChange={(e) => setM(i, "wrong", e.target.value)} aria-label="Ошибка" />
                  <input className="input min-h-[40px] text-[14px]" placeholder="Правильно" value={m.right} onChange={(e) => setM(i, "right", e.target.value)} aria-label="Исправление" />
                  <button className="grid w-10 flex-none place-items-center rounded-xl text-mute hover:bg-coral-soft hover:text-coral" onClick={() => setMistakes(mistakes.filter((_, j) => j !== i))} aria-label="Удалить"><Trash2 className="h-4 w-4" /></button>
                </div>
              ))}
              <button className="flex items-center gap-1 text-[13px] font-semibold text-cobalt" onClick={() => setMistakes([...mistakes, { wrong: "", right: "" }])}><Plus className="h-4 w-4" /> Ещё ошибка</button>
            </div>
          </div>
          <div>
            <p className="label">Отчёт для ученика</p>
            <textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="Что прошли, что получилось, над чем поработать дома" className="input min-h-[110px] py-3" aria-label="Отчёт для ученика" />
          </div>
          <div className="flex items-center justify-between">
            <span className="label !mb-0">Работа на уроке</span>
            <div className="flex items-center gap-0.5" role="radiogroup" aria-label="Оценка работы">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} onClick={() => setStars(n)} aria-label={`${n}`} className="p-1"><Star className={clsx("h-5 w-5", n <= stars ? "fill-gold text-gold" : "text-line")} /></button>
              ))}
            </div>
          </div>
          {err && <p className="text-[13px] font-semibold text-coral">{err}</p>}
          <button className="btn-primary w-full" disabled={pending} onClick={() => finish("done")}>{pending && <Loader2 className="h-4 w-4 animate-spin" />} Завершить урок</button>
          <button className="btn-ghost w-full" disabled={pending} onClick={() => confirm("Отметить, что ученик не пришёл? Урок спишется с баланса.") && finish("missed")}>Ученик не пришёл</button>
          <p className="text-[12px] text-mute">После завершения урок спишется с баланса, ученик получит отчёт, ошибки, домашку и новые слова.</p>
        </>
      )}
    </div>
  );
}
