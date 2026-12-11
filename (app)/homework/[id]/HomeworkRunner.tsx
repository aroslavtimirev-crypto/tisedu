"use client";
import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, PartyPopper } from "lucide-react";
import ExercisePlayer from "@/components/ExercisePlayer";
import { createClient } from "@/lib/supabase/client";
import { type BookState, type Step, allDone, maxPoints, points } from "@/lib/exercise";
import { gradeOf, gradeTone } from "@/lib/grades";
import clsx from "clsx";

export default function HomeworkRunner({ id, title, subtitle, steps, initial, done, teacherGrade, comment }: { id: string; title: string; subtitle: string | null; steps: Step[]; initial: BookState; done: boolean; teacherGrade?: string | null; comment?: string | null }) {
  const supabase = useRef(createClient()).current;
  const [state, setState] = useState<BookState>(initial);
  const [finished, setFinished] = useState(done);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const max = maxPoints(steps);
  const got = points(steps, state);

  const onChange = (s: BookState) => {
    setState(s);
    if (finished) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => supabase.rpc("submit_homework", { p_hw: id, p_state: s, p_points: points(steps, s), p_max: max, p_done: false }), 700);
  };
  const submit = () =>
    start(async () => {
      if (!allDone(steps, state) && !confirm("Не все задания выполнены. Сдать как есть?")) return;
      clearTimeout(timer.current);
      const { error } = await supabase.rpc("submit_homework", { p_hw: id, p_state: state, p_points: got, p_max: max, p_done: true });
      if (error) setErr(error.message);
      else setFinished(true);
    });

  return (
    <div className="space-y-6">
      <Link href="/homework" className="inline-flex items-center gap-1 font-semibold text-mute hover:text-ink"><ArrowLeft className="h-4 w-4" /> Все задания</Link>
      {finished && (
        <motion.div initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-wrap items-center gap-5 rounded-xl3 bg-mesh p-7 text-white">
          <span className={clsx("grid h-16 w-16 flex-none place-items-center rounded-2xl text-[26px] font-extrabold", gradeTone(gradeOf(got, max, teacherGrade)))}>{gradeOf(got, max, teacherGrade) || <PartyPopper className="h-7 w-7" />}</span>
          <div className="flex-1">
            <p className="text-2xl font-bold tracking-tight">Домашка сдана{max ? `: ${got} из ${max}` : ""}</p>
            <p className="text-white/70">{comment ? `Преподаватель: «${comment}»` : teacherGrade ? "Оценку поставил преподаватель." : max && got === max ? "Идеально! Баллы уже на вашем счёте." : "Письменные и устные ответы проверит преподаватель."}</p>
          </div>
          <Link href="/grades" className="btn-sun">Все оценки</Link>
        </motion.div>
      )}
      {err && <p className="font-semibold text-coral">{err}</p>}
      <ExercisePlayer
        steps={steps}
        state={state}
        onChange={onChange}
        seed={id}
        readOnly={finished}
        title={title}
        subtitle={subtitle}
        badge={<span className="pill mb-2">Домашнее задание</span>}
        onFinish={finished ? undefined : submit}
        finishLabel={pending ? "Сдаём..." : "Сдать домашку"}
      />
    </div>
  );
}
