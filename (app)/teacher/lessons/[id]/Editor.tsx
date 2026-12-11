"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { CalendarCheck, Check, Loader2, Send, Trash2 } from "lucide-react";
import LessonBuilder from "@/components/builder/LessonBuilder";
import type { Draft } from "@/lib/builder";
import { fmtTime, initials, relDay } from "@/lib/format";
import { assignAsHomework, deleteLibraryLesson, putOnLesson, saveLibraryLesson } from "../actions";

type Props = {
  initial: Draft;
  aiEnabled: boolean;
  openAi: boolean;
  tz: string;
  lessons: { id: string; startsAt: string; current: string | null; student: string }[];
  students: { id: string; full_name: string; level: string | null }[];
};

export default function Editor({ initial, aiEnabled, openAi, tz, lessons, students }: Props) {
  const router = useRouter();
  const [id, setId] = useState(initial.id);
  const idRef = useRef(initial.id);

  // «Создать с ИИ» со страницы библиотеки сразу открывает генератор
  useEffect(() => {
    if (!openAi) return;
    const t = setTimeout(() => (document.querySelector("[data-ai-open]") as HTMLButtonElement | null)?.click(), 50);
    return () => clearTimeout(t);
  }, [openAi]);

  return (
    <LessonBuilder
      initial={initial}
      aiEnabled={aiEnabled}
      onSave={async (d) => {
        const r = await saveLibraryLesson({ ...d, id: idRef.current });
        if (r.id && !idRef.current) {
          idRef.current = r.id;
          setId(r.id);
          router.replace(`/teacher/lessons/${r.id}`, { scroll: false });
        }
        return r;
      }}
      extra={id ? <Assign contentId={id} tz={tz} lessons={lessons} students={students} /> : <p className="rounded-2xl bg-sky-soft px-4 py-3 text-[14px] font-medium text-sky">Сохраните урок, чтобы поставить его на занятие или задать домашкой.</p>}
    />
  );
}

function Assign({ contentId, tz, lessons, students }: { contentId: string; tz: string; lessons: Props["lessons"]; students: Props["students"] }) {
  const [done, setDone] = useState<Record<string, string>>({});
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [days, setDays] = useState(3);
  const [pending, start] = useTransition();
  const run = (key: string, fn: () => Promise<{ error?: string } | { ok: boolean }>, label: string) => {
    setBusy(key); setErr("");
    start(async () => {
      const r = await fn();
      if ("error" in r && r.error) setErr(r.error);
      else setDone((d) => ({ ...d, [key]: label }));
      setBusy(null);
    });
  };

  return (
    <section className="grid gap-6 lg:grid-cols-2">
      <div className="card">
        <div className="flex items-center gap-3">
          <span className="tile h-10 w-10 bg-orange text-white"><CalendarCheck className="h-5 w-5" /></span>
          <div><h3 className="h-card">Поставить на урок</h3><p className="text-[13px] text-mute">Материал откроется в виртуальном классе</p></div>
        </div>
        <ul className="mt-4 space-y-2">
          {lessons.map((l) => (
            <li key={l.id} className="flex items-center gap-3 rounded-2xl border border-line p-3">
              <span className="min-w-0 flex-1">
                <b className="block text-[14px]"><span className="capitalize">{relDay(l.startsAt, tz)}</span>, {fmtTime(l.startsAt, tz)} · {l.student}</b>
                <span className="block truncate text-[12px] text-mute">Сейчас: {done["l" + l.id] ? "этот урок" : l.current || "не выбран"}</span>
              </span>
              <button type="button" disabled={pending} onClick={() => run("l" + l.id, () => putOnLesson(l.id, contentId), "ok")} className={clsx("btn min-h-[38px] flex-none px-3 text-[13px]", done["l" + l.id] ? "bg-mint-soft text-mint" : "bg-orange-soft text-orange hover:bg-orange hover:text-white")}>
                {busy === "l" + l.id ? <Loader2 className="h-4 w-4 animate-spin" /> : done["l" + l.id] ? <><Check className="h-4 w-4" /> Стоит</> : "Поставить"}
              </button>
            </li>
          ))}
          {!lessons.length && <li className="text-[14px] text-mute">Нет запланированных уроков</li>}
        </ul>
      </div>

      <div className="card">
        <div className="flex flex-wrap items-center gap-3">
          <span className="tile h-10 w-10 bg-pink text-white"><Send className="h-5 w-5" /></span>
          <div className="flex-1"><h3 className="h-card">Задать домашкой</h3><p className="text-[13px] text-mute">Задания домашки урока, а если их нет — сам урок</p></div>
          <label className="flex items-center gap-2 text-[13px] text-mute">Срок
            <select value={days} onChange={(e) => setDays(Number(e.target.value))} className="h-9 rounded-xl border border-line bg-white px-2 text-[14px] font-semibold text-ink">
              {[1, 2, 3, 5, 7].map((d) => <option key={d} value={d}>{d} дн.</option>)}
            </select>
          </label>
        </div>
        <ul className="mt-4 space-y-2">
          {students.map((s) => (
            <li key={s.id} className="flex items-center gap-3 rounded-2xl border border-line p-3">
              <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-mesh text-[12px] font-bold text-white">{initials(s.full_name)}</span>
              <span className="min-w-0 flex-1"><b className="block truncate text-[14px]">{s.full_name}</b><span className="text-[12px] text-mute">{s.level || "уровень не указан"}</span></span>
              <button type="button" disabled={pending} onClick={() => run("s" + s.id, () => assignAsHomework(s.id, contentId, days), "ok")} className={clsx("btn min-h-[38px] flex-none px-3 text-[13px]", done["s" + s.id] ? "bg-mint-soft text-mint" : "bg-pink-soft text-pink hover:bg-pink hover:text-white")}>
                {busy === "s" + s.id ? <Loader2 className="h-4 w-4 animate-spin" /> : done["s" + s.id] ? <><Check className="h-4 w-4" /> Задано</> : "Задать"}
              </button>
            </li>
          ))}
          {!students.length && <li className="text-[14px] text-mute">Ученики появятся после первых уроков</li>}
        </ul>
      </div>
      {err && <p className="rounded-xl bg-coral-soft px-3 py-2 text-[14px] font-semibold text-coral lg:col-span-2">{err}</p>}
      <form action={() => { if (confirm("Удалить урок из библиотеки? Уже заданные домашки останутся у учеников.")) deleteLibraryLesson(contentId); }} className="lg:col-span-2">
        <button className="inline-flex items-center gap-2 text-[14px] font-semibold text-mute hover:text-coral"><Trash2 className="h-4 w-4" /> Удалить урок</button>
      </form>
    </section>
  );
}
