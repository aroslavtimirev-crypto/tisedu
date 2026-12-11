"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { AnimatePresence, motion } from "framer-motion";
import clsx from "clsx";
import { CalendarPlus, Clock, Loader2, MoveRight, Repeat, X } from "lucide-react";
import { dayKey, fmtDay, fmtTime, initials, plural, relDay } from "@/lib/format";
import { STATUS_RU, type LessonStatus } from "@/lib/types";
import { bookSlot, cancelLesson, rescheduleLesson } from "./actions";

type Slot = { id: string; starts_at: string; duration: number; teacher_id: string; teacher: { id: string; full_name: string; specialization: string | null } | null };
type L = { id: string; starts_at: string; duration: number; status: LessonStatus; kind: string; content: { title: string } | null; teacher: { full_name: string } | null };

function ics(lessons: L[]) {
  const f = (iso: string) => iso.replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const ev = lessons.map((l) => {
    const end = new Date(new Date(l.starts_at).getTime() + l.duration * 6e4).toISOString();
    return ["BEGIN:VEVENT", `UID:${l.id}@tis`, `DTSTAMP:${f(new Date().toISOString())}`, `DTSTART:${f(l.starts_at)}`, `DTEND:${f(end)}`, `SUMMARY:TIS · ${l.content?.title || "Урок английского"}`, `DESCRIPTION:Преподаватель: ${l.teacher?.full_name || ""}. Вход в класс — в личном кабинете TIS.`, "BEGIN:VALARM", "TRIGGER:-PT15M", "ACTION:DISPLAY", "DESCRIPTION:Урок через 15 минут", "END:VALARM", "END:VEVENT"].join("\r\n");
  });
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//TIS//Schedule//RU", "CALSCALE:GREGORIAN", ...ev, "END:VCALENDAR"].join("\r\n");
}

export default function ScheduleView({ tz, myTeacher, free, profileCourse, slots, lessons }: { tz: string; myTeacher: string | null; free: number; profileCourse: string | null; slots: Slot[]; lessons: L[] }) {
  const teachers = useMemo(() => {
    const m = new Map<string, NonNullable<Slot["teacher"]>>();
    slots.forEach((s) => s.teacher && m.set(s.teacher_id, s.teacher));
    return [...m.values()];
  }, [slots]);
  const [teacher, setTeacher] = useState<string>(myTeacher && teachers.some((t) => t.id === myTeacher) ? myTeacher : teachers[0]?.id || "");
  const mine = slots.filter((s) => s.teacher_id === teacher);
  const days = useMemo(() => {
    const m = new Map<string, Slot[]>();
    mine.forEach((s) => {
      const k = dayKey(s.starts_at, tz);
      m.set(k, [...(m.get(k) || []), s]);
    });
    return [...m.entries()];
  }, [mine, tz]);
  const [day, setDay] = useState("");
  const activeDay = days.find(([k]) => k === day) ? day : days[0]?.[0] || "";
  const [pick, setPick] = useState<Slot | null>(null);
  const [moving, setMoving] = useState<L | null>(null);
  const [weeks, setWeeks] = useState(1);
  const [kind, setKind] = useState<"main" | "profile">("main");
  const [msg, setMsg] = useState<{ ok?: string; error?: string }>({});
  const [pending, start] = useTransition();
  const upcoming = lessons.filter((l) => l.status === "scheduled").sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const past = lessons.filter((l) => l.status !== "scheduled");

  const confirm = () =>
    pick &&
    start(async () => {
      if (moving) {
        const r = await rescheduleLesson(moving.id, pick.id);
        setMsg(r.error ? { error: r.error } : { ok: `Урок перенесён на ${relDay(pick.starts_at, tz).toLowerCase()}, ${fmtTime(pick.starts_at, tz)}.` });
        setMoving(null);
      } else {
        const r = await bookSlot(pick.id, kind, weeks);
        setMsg(r.error ? { error: r.error } : { ok: r.booked && r.booked > 1 ? `Готово! Записали на ${r.booked} ${plural(r.booked, "урок", "урока", "уроков")}: каждую неделю в ${fmtTime(pick.starts_at, tz)}.` : `Готово! Урок ${relDay(pick.starts_at, tz).toLowerCase()} в ${fmtTime(pick.starts_at, tz)}.` });
      }
      setPick(null);
    });
  const cancel = (l: L) => {
    const late = new Date(l.starts_at).getTime() - Date.now() < 8 * 36e5;
    if (!window.confirm(late ? "До урока меньше 8 часов: при отмене урок будет списан. Отменить?" : "Отменить урок? Он вернётся на баланс.")) return;
    start(async () => {
      const r = await cancelLesson(l.id);
      setMsg(r.error ? { error: r.error } : { ok: r.status === "late_cancel" ? "Урок отменён и списан (поздняя отмена)." : "Урок отменён и вернулся на баланс." });
    });
  };
  const download = () => {
    const blob = new Blob([ics(upcoming)], { type: "text/calendar;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "tis-lessons.ics";
    a.click();
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="h-page">Расписание</h1>
          <p className="mt-1 text-mute">Время в поясе {tz}. Перенос и отмена бесплатны, если до урока больше 8 часов.</p>
        </div>
        <span className={clsx("rounded-full px-4 py-2 text-[14px] font-semibold", free > 0 ? "border border-line bg-white" : "bg-coral-soft text-coral")}>
          Можно записаться: {free} {plural(free, "урок", "урока", "уроков")}
        </span>
      </div>

      <AnimatePresence>
        {(msg.ok || msg.error) && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={clsx("flex items-center justify-between gap-3 rounded-2xl px-5 py-4 font-semibold", msg.ok ? "bg-mint-soft text-mint" : "bg-coral-soft text-coral")}>
            {msg.ok || msg.error}
            <span className="flex items-center gap-2">
              {msg.error?.includes("Пополните") && <Link href="/wallet" className="btn-primary">Пополнить</Link>}
              <button onClick={() => setMsg({})} aria-label="Закрыть"><X className="h-4 w-4" /></button>
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {upcoming.length > 0 && (
        <section>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="h-card">Ваши уроки · {upcoming.length}</h2>
            <button onClick={download} className="btn-outline min-h-[38px] px-3 text-[13px]"><CalendarPlus className="h-4 w-4" /> В мой календарь</button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((l) => (
              <div key={l.id} className={clsx("card flex flex-col gap-3 !p-5", moving?.id === l.id && "!border-cobalt ring-2 ring-cobalt/20")}>
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-semibold capitalize text-mute">{relDay(l.starts_at, tz)}</span>
                  {l.kind === "profile" && <span className="pill">профиль</span>}
                </div>
                <p className="text-[32px] numeral leading-none tabular-nums">{fmtTime(l.starts_at, tz)}</p>
                <p className="truncate text-[14px] text-mute">{l.content?.title || "Урок"} · {l.teacher?.full_name}</p>
                <div className="mt-auto grid grid-cols-3 gap-2">
                  <Link href={`/class/${l.id}`} className="btn-primary min-h-[40px] px-2 text-[13px]">Открыть</Link>
                  <button className="btn-ghost min-h-[40px] px-2 text-[13px]" disabled={pending} onClick={() => { setMoving(moving?.id === l.id ? null : l); window.scrollTo({ top: document.getElementById("book")?.offsetTop || 0, behavior: "smooth" }); }}>Перенести</button>
                  <button className="btn-ghost min-h-[40px] px-2 text-[13px]" disabled={pending} onClick={() => cancel(l)}>Отменить</button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section id="book" className="card overflow-hidden !p-0">
        <div className="border-b border-line p-6">
          {moving ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-cobalt-soft px-4 py-3 text-cobalt">
              <span className="flex items-center gap-2 font-semibold"><MoveRight className="h-4 w-4" /> Перенос урока {relDay(moving.starts_at, tz).toLowerCase()} {fmtTime(moving.starts_at, tz)} — выберите новое время</span>
              <button className="font-semibold underline" onClick={() => setMoving(null)}>Отмена</button>
            </div>
          ) : (
            <h2 className="h-card">Записаться на урок</h2>
          )}
          {teachers.length === 0 ? (
            <p className="mt-3 text-mute">Свободного времени на ближайшие 4 недели пока нет. Преподаватели скоро откроют новые слоты.</p>
          ) : (
            <div className="no-scrollbar mt-4 flex gap-3 overflow-x-auto">
              {teachers.map((t) => (
                <button key={t.id} onClick={() => { setTeacher(t.id); setDay(""); }} className={clsx("flex flex-none items-center gap-3 rounded-2xl border p-2.5 pr-5 text-left transition", teacher === t.id ? "border-ink bg-ink text-white" : "border-line hover:border-ink/30")}>
                  <span className={clsx("grid h-10 w-10 place-items-center rounded-xl text-[13px] font-bold", teacher === t.id ? "bg-white text-ink" : "bg-paper")}>{initials(t.full_name)}</span>
                  <span>
                    <b className="block text-[14px]">{t.full_name}</b>
                    <span className={clsx("text-[12px]", teacher === t.id ? "text-white/60" : "text-mute")}>{t.id === myTeacher ? "ваш преподаватель" : t.specialization || "преподаватель"}</span>
                  </span>
                </button>
              ))}
              <Link href="/teachers" className="flex flex-none items-center rounded-2xl border border-dashed border-line px-5 text-[14px] font-semibold text-mute hover:text-ink">Все преподаватели →</Link>
            </div>
          )}
        </div>
        {days.length > 0 && (
          <div className="p-6">
            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
              {days.map(([k, list]) => (
                <button key={k} onClick={() => setDay(k)} className={clsx("flex min-w-[76px] flex-none flex-col items-center rounded-2xl px-4 py-3 transition", activeDay === k ? "bg-ink text-white" : "bg-paper hover:bg-paper-2")}>
                  <span className="text-[13px] font-semibold capitalize">{fmtDay(list[0].starts_at, tz).split(",")[0]}</span>
                  <span className="text-[20px] font-bold leading-tight tabular-nums">{new Intl.DateTimeFormat("ru-RU", { day: "numeric", timeZone: tz }).format(new Date(list[0].starts_at))}</span>
                  <span className={clsx("text-[11px]", activeDay === k ? "text-white/50" : "text-mute")}>{list.length} {plural(list.length, "слот", "слота", "слотов")}</span>
                </button>
              ))}
            </div>
            <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-8">
              {(days.find(([k]) => k === activeDay)?.[1] || []).map((s) => (
                <motion.button whileTap={{ scale: 0.97 }} key={s.id} onClick={() => setPick(s)} className="rounded-xl border border-line bg-white py-3 text-center text-[17px] font-bold tabular-nums transition hover:border-ink hover:bg-ink hover:text-white">
                  {fmtTime(s.starts_at, tz)}
                </motion.button>
              ))}
            </div>
          </div>
        )}
      </section>

      {past.length > 0 && (
        <section className="card">
          <h2 className="h-card">История</h2>
          <ul className="mt-3 divide-y divide-line">
            {past.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-[14px]">
                <Link href={`/lessons/${l.id}`} className="flex items-center gap-2 hover:underline"><Clock className="h-4 w-4 text-mute" /> {fmtDay(l.starts_at, tz)}, {fmtTime(l.starts_at, tz)} · {l.content?.title || "Урок"}</Link>
                <span className={clsx("pill", l.status === "done" ? "!bg-mint-soft !text-mint" : l.status === "cancelled" ? "!bg-paper !text-mute" : "!bg-coral-soft !text-coral")}>{STATUS_RU[l.status]}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <AnimatePresence>
        {pick && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 grid place-items-end bg-ink/40 p-0 backdrop-blur-sm sm:place-items-center sm:p-4" onClick={() => setPick(null)}>
            <motion.div initial={{ y: 30 }} animate={{ y: 0 }} exit={{ y: 30 }} className="w-full max-w-md rounded-t-[8px] bg-white p-7 sm:rounded-[6px]" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
              <p className="eyebrow">{moving ? "Перенос урока" : "Запись на урок"}</p>
              <p className="mt-2 text-[44px] numeral leading-none tabular-nums">{fmtTime(pick.starts_at, tz)}</p>
              <p className="mt-2 capitalize text-mute">{relDay(pick.starts_at, tz)} · {pick.duration} минут · {pick.teacher?.full_name}</p>
              {!moving && (
                <div className="mt-6 space-y-4">
                  {profileCourse && (
                    <div>
                      <p className="label">Какой урок</p>
                      <div className="grid grid-cols-2 gap-2">
                        {(["main", "profile"] as const).map((k) => (
                          <button key={k} onClick={() => setKind(k)} className={clsx("rounded-xl border px-3 py-2.5 text-left text-[13px] font-semibold", kind === k ? "border-ink bg-ink text-white" : "border-line")}>
                            {k === "main" ? "Основной курс" : profileCourse}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <div>
                    <p className="label flex items-center gap-1.5"><Repeat className="h-3.5 w-3.5" /> Повторять каждую неделю</p>
                    <div className="grid grid-cols-4 gap-2">
                      {[1, 4, 8, 12].map((n) => (
                        <button key={n} onClick={() => setWeeks(n)} disabled={n > Math.max(1, free)} className={clsx("rounded-xl border py-2.5 text-[13px] font-semibold disabled:opacity-30", weeks === n ? "border-ink bg-ink text-white" : "border-line")}>
                          {n === 1 ? "Разово" : `${n} нед.`}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
              <p className="mt-5 rounded-2xl bg-paper p-3 text-[13px] text-ink/70">Урок спишется с баланса после проведения. Бесплатный перенос и отмена — не позже чем за 8 часов.</p>
              <div className="mt-6 flex gap-2">
                <button className="btn-ghost flex-1" onClick={() => setPick(null)}>Отмена</button>
                <button className="btn-primary flex-1" disabled={pending} onClick={confirm}>{pending && <Loader2 className="h-4 w-4 animate-spin" />} {moving ? "Перенести" : "Записаться"}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
