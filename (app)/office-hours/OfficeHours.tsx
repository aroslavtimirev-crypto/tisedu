"use client";

import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "framer-motion";
import clsx from "clsx";
import { DoorOpen, Loader2, Video, X } from "lucide-react";
import { fmtTime, initials, relDay } from "@/lib/format";
import { bookOfficeHour, cancelOfficeHour } from "./actions";

type W = { id: string; title: string; note: string | null; starts_at: string; duration: number; slot_minutes: number; host: { full_name: string; specialization: string | null } | null; office_hour_bookings: { starts_at: string }[] };
type B = { id: string; starts_at: string; topic: string | null; office_hour_id: string };

export default function OfficeHours({ tz, windows, mine, jitsi }: { tz: string; windows: W[]; mine: B[]; jitsi: string }) {
  const [pick, setPick] = useState<{ w: W; t: string } | null>(null);
  const [topic, setTopic] = useState("");
  const [msg, setMsg] = useState<{ ok?: string; error?: string }>({});
  const [pending, start] = useTransition();
  const slots = (w: W) => Array.from({ length: Math.floor(w.duration / w.slot_minutes) }, (_, i) => new Date(new Date(w.starts_at).getTime() + i * w.slot_minutes * 6e4).toISOString());
  const taken = (w: W, t: string) => w.office_hour_bookings.some((b) => new Date(b.starts_at).getTime() === new Date(t).getTime());
  const soon = (iso: string) => { const d = new Date(iso).getTime() - Date.now(); return d < 10 * 6e4 && d > -30 * 6e4; };

  return (
    <div className="space-y-8">
      <div className="card-dark relative overflow-hidden">
        <div className="relative max-w-2xl">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/10"><DoorOpen className="h-6 w-6" /></span>
          <h1 className="mt-5 text-[34px] numeral leading-tight">Office hours</h1>
          <p className="mt-2 text-[16px] text-white/65">Открытое время основателя школы и преподавателей: разобрать сложную тему, обсудить цель, задать вопрос по экзамену или поступлению. Встреча 10–15 минут, бесплатно, до 2 раз в неделю.</p>
        </div>
      </div>

      <AnimatePresence>
        {(msg.ok || msg.error) && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className={clsx("flex items-center justify-between rounded-2xl px-5 py-4 font-semibold", msg.ok ? "bg-mint-soft text-mint" : "bg-coral-soft text-coral")}>
            {msg.ok || msg.error} <button onClick={() => setMsg({})} aria-label="Закрыть"><X className="h-4 w-4" /></button>
          </motion.p>
        )}
      </AnimatePresence>

      {mine.length > 0 && (
        <section>
          <h2 className="h-card mb-3">Мои записи</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {mine.map((b) => {
              const w = windows.find((x) => x.id === b.office_hour_id);
              return (
                <div key={b.id} className="card flex items-center gap-4 !p-5">
                  <span className="text-center"><b className="block text-[24px] leading-none tabular-nums">{fmtTime(b.starts_at, tz)}</b><span className="text-[12px] capitalize text-mute">{relDay(b.starts_at, tz)}</span></span>
                  <span className="min-w-0 flex-1 border-l border-line pl-4"><b className="block truncate">{w?.host?.full_name || "Office hours"}</b><span className="block truncate text-[13px] text-mute">{b.topic || "Без темы"}</span></span>
                  {soon(b.starts_at) ? (
                    <a href={`https://${jitsi}/TIS-oh-${b.office_hour_id}`} target="_blank" rel="noreferrer" className="btn-primary"><Video className="h-4 w-4" /> Войти</a>
                  ) : (
                    <button className="btn-ghost" disabled={pending} onClick={() => confirm("Отменить запись?") && start(async () => { const r = await cancelOfficeHour(b.id); setMsg(r.error ? { error: r.error } : { ok: "Запись отменена" }); })}>Отменить</button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section>
        <h2 className="h-card mb-3">Ближайшие окна</h2>
        {windows.length === 0 ? (
          <div className="card text-mute">Новые окна появятся здесь — включите уведомления в Telegram в профиле, чтобы не пропустить.</div>
        ) : (
          <div className="space-y-4">
            {windows.map((w) => (
              <div key={w.id} className="card">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-ink text-[14px] font-bold text-white">{initials(w.host?.full_name)}</span>
                  <div className="min-w-0 flex-1">
                    <b className="block text-[17px]">{w.title} · {w.host?.full_name}</b>
                    <span className="text-[14px] capitalize text-mute">{relDay(w.starts_at, tz)}, {fmtTime(w.starts_at, tz)}–{fmtTime(new Date(new Date(w.starts_at).getTime() + w.duration * 6e4).toISOString(), tz)} · по {w.slot_minutes} минут</span>
                  </div>
                </div>
                {w.note && <p className="mt-3 text-[14px] text-ink/75">{w.note}</p>}
                <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8">
                  {slots(w).map((t) => {
                    const busy = taken(w, t) || new Date(t).getTime() < Date.now();
                    return <button key={t} disabled={busy} onClick={() => { setPick({ w, t }); setTopic(""); }} className={clsx("rounded-xl border py-2.5 text-[15px] font-bold tabular-nums transition", busy ? "border-transparent bg-paper text-mute line-through" : "border-line hover:border-ink hover:bg-ink hover:text-white")}>{fmtTime(t, tz)}</button>;
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <AnimatePresence>
        {pick && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 grid place-items-end bg-ink/40 backdrop-blur-sm sm:place-items-center sm:p-4" onClick={() => setPick(null)}>
            <motion.div initial={{ y: 30 }} animate={{ y: 0 }} exit={{ y: 30 }} className="w-full max-w-md rounded-t-[8px] bg-white p-7 sm:rounded-[6px]" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
              <p className="eyebrow">Office hours · {pick.w.host?.full_name}</p>
              <p className="mt-2 text-[44px] numeral leading-none tabular-nums">{fmtTime(pick.t, tz)}</p>
              <p className="mt-1 capitalize text-mute">{relDay(pick.t, tz)} · {pick.w.slot_minutes} минут</p>
              <label htmlFor="topic" className="label mt-6">О чём хотите поговорить?</label>
              <textarea id="topic" className="input min-h-[90px] py-3" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Например: как подготовиться к IELTS за 3 месяца" />
              <div className="mt-6 flex gap-2">
                <button className="btn-ghost flex-1" onClick={() => setPick(null)}>Отмена</button>
                <button className="btn-primary flex-1" disabled={pending} onClick={() => start(async () => { const r = await bookOfficeHour(pick.w.id, pick.t, topic); setMsg(r.error ? { error: r.error } : { ok: `Записали на ${fmtTime(pick.t, tz)}. Ссылка появится здесь за 10 минут до встречи.` }); setPick(null); })}>{pending && <Loader2 className="h-4 w-4 animate-spin" />} Записаться</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
