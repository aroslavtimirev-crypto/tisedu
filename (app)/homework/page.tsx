import Link from "next/link";
import clsx from "clsx";
import { ArrowRight, BookOpen, Clock } from "lucide-react";
import { getSession } from "@/lib/session";
import { fmtDate, relDay } from "@/lib/format";
import { gradeOf, gradeTone } from "@/lib/grades";
import Reveal from "@/components/Reveal";

export const metadata = { title: "Домашка" };

export default async function Page() {
  const { supabase, user, profile } = await getSession();
  const { data } = await supabase.from("homework").select("id,title,subtitle,status,due_at,points,max_points,completed_at,teacher_comment,grade,reviewed").eq("student_id", user.id).order("created_at", { ascending: false });
  const list = data || [];
  const todo = list.filter((h) => h.status === "assigned");
  const done = list.filter((h) => h.status === "done");
  const tz = profile.timezone;
  return (
    <div className="space-y-8">
      <Reveal>
        <h1 className="h-page">Домашние задания</h1>
        <p className="mt-1 max-w-2xl text-mute">Тесты проверяются сразу, письменные и устные ответы — преподавателем. За каждую работу ставится оценка по американской шкале.</p>
      </Reveal>
      <section>
        <h2 className="h-card mb-3">Нужно сделать · {todo.length}</h2>
        {todo.length === 0 ? (
          <div className="card text-mute">Всё сдано. Новая домашка появится после следующего урока.</div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {todo.map((h, i) => {
              const overdue = h.due_at && new Date(h.due_at).getTime() < Date.now();
              return (
                <Reveal key={h.id} delay={i * 0.04}>
                  <Link href={`/homework/${h.id}`} className="card group flex h-full flex-col gap-4 transition hover:border-ink/25">
                    <div className="flex items-center justify-between">
                      <span className="grid h-11 w-11 place-items-center rounded-2xl bg-ink text-white"><BookOpen className="h-5 w-5" /></span>
                      <span className={clsx("flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold", overdue ? "bg-coral-soft text-coral" : "bg-paper text-mute")}><Clock className="h-3 w-3" /> {h.due_at ? (overdue ? "просрочено" : `до: ${relDay(h.due_at, tz).toLowerCase()}`) : "без срока"}</span>
                    </div>
                    <div>
                      <b className="block text-[17px] leading-tight">{h.title}</b>
                      {h.subtitle && <span className="text-[14px] text-mute">{h.subtitle}</span>}
                    </div>
                    <span className="mt-auto flex items-center gap-1 text-[14px] font-semibold">{h.points > 0 ? "Продолжить" : "Начать"} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" /></span>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        )}
      </section>
      {done.length > 0 && (
        <section className="card !p-0">
          <h2 className="h-card px-6 pt-5">Сданные работы</h2>
          <ul className="mt-3 divide-y divide-line">
            {done.map((h) => {
              const g = gradeOf(h.points, h.max_points, h.grade);
              return (
                <li key={h.id}>
                  <Link href={`/homework/${h.id}`} className="flex flex-wrap items-center gap-4 px-6 py-4 transition hover:bg-paper/50">
                    <span className="min-w-0 flex-1">
                      <b className="block">{h.title}</b>
                      <span className="text-[13px] text-mute">Сдано {h.completed_at ? fmtDate(h.completed_at, tz) : ""}{h.teacher_comment ? ` · «${h.teacher_comment}»` : !h.reviewed && !h.max_points ? " · ждёт проверки учителя" : ""}</span>
                    </span>
                    <span className="text-[13px] tabular-nums text-mute">{h.max_points ? `${h.points}/${h.max_points}` : ""}</span>
                    <span className={clsx("grid h-9 min-w-[48px] place-items-center rounded-xl px-2 font-bold", gradeTone(g))}>{g || "—"}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
