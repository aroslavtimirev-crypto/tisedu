"use client";
import { Fragment, useMemo, useState, useTransition } from "react";
import clsx from "clsx";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { addDays, dayKey, fmtTime, zonedToIso } from "@/lib/format";
import { addSlots, deleteSlot } from "./actions";

type S = { id: string; starts_at: string; is_booked: boolean };
const HOURS = Array.from({ length: 16 }, (_, i) => i + 7);

export default function SlotsEditor({ slots, tz }: { slots: S[]; tz: string }) {
  const today = dayKey(new Date().toISOString(), tz);
  const [week, setWeek] = useState(0);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [repeat, setRepeat] = useState(true);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, week * 7 + i));
  const byKey = useMemo(() => {
    const m = new Map<string, S>();
    slots.forEach((s) => m.set(`${dayKey(s.starts_at, tz)} ${fmtTime(s.starts_at, tz)}`, s));
    return m;
  }, [slots, tz]);

  const cell = (d: string, h: number) => `${d} ${String(h).padStart(2, "0")}:00`;
  const click = (d: string, h: number) => {
    const k = cell(d, h);
    const ex = byKey.get(k);
    if (ex) {
      if (ex.is_booked) return;
      start(async () => {
        const r = await deleteSlot(ex.id);
        setMsg(r.error ? r.error : "Слот удалён");
      });
      return;
    }
    if (new Date(zonedToIso(d, h, 0, tz)).getTime() < Date.now() + 36e5) return;
    const n = new Set(sel);
    n.has(k) ? n.delete(k) : n.add(k);
    setSel(n);
  };
  const save = () =>
    start(async () => {
      const times: string[] = [];
      sel.forEach((k) => {
        const [d, hm] = k.split(" ");
        const h = Number(hm.slice(0, 2));
        for (let w = 0; w < (repeat ? 4 : 1); w++) times.push(zonedToIso(addDays(d, w * 7), h, 0, tz));
      });
      const r = await addSlots(times);
      if (r.error) setMsg(r.error);
      else {
        setMsg(`Открыто слотов: ${r.ok}`);
        setSel(new Set());
      }
    });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="h-page">Моё расписание</h1>
          <p className="mt-1 text-mute">Отметьте время, когда готовы вести уроки ({tz}). Нажатие на открытый слот удаляет его.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={repeat} onChange={(e) => setRepeat(e.target.checked)} className="h-5 w-5 accent-ink" /> Повторять 4 недели</label>
          <button className="btn-primary" disabled={!sel.size || pending} onClick={save}>{pending && <Loader2 className="h-4 w-4 animate-spin" />} Открыть {sel.size || ""} слотов</button>
        </div>
      </div>
      {msg && <p className="rounded-2xl bg-mint-soft p-3 font-semibold text-mint">{msg}</p>}
      <div className="card overflow-x-auto p-4 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <button className="btn-ghost" disabled={week === 0} onClick={() => setWeek(week - 1)} aria-label="Предыдущая неделя"><ChevronLeft className="h-4 w-4" /></button>
          <b>{new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(days[0]))} — {new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(days[6]))}</b>
          <button className="btn-ghost" disabled={week >= 7} onClick={() => setWeek(week + 1)} aria-label="Следующая неделя"><ChevronRight className="h-4 w-4" /></button>
        </div>
        <div className="grid min-w-[720px] grid-cols-[56px_repeat(7,minmax(0,1fr))] gap-1.5">
          <span />
          {days.map((d) => (
            <span key={d} className="pb-2 text-center text-sm font-semibold capitalize">{new Intl.DateTimeFormat("ru-RU", { weekday: "short", day: "numeric", timeZone: "UTC" }).format(new Date(d))}</span>
          ))}
          {HOURS.map((h) => (
            <Fragment key={h}>
              <span className="pr-2 pt-2 text-right text-xs tabular-nums text-mute">{h}:00</span>
              {days.map((d) => {
                const k = cell(d, h);
                const ex = byKey.get(k);
                const past = new Date(zonedToIso(d, h, 0, tz)).getTime() < Date.now() + 36e5;
                return (
                  <button
                    key={k}
                    onClick={() => click(d, h)}
                    disabled={(past && !ex) || ex?.is_booked}
                    title={ex?.is_booked ? "Ученик записан" : ex ? "Открыт — нажмите, чтобы удалить" : ""}
                    className={clsx(
                      "h-9 rounded-lg text-xs font-semibold transition",
                      ex?.is_booked ? "bg-ink text-sun" : ex ? "bg-cobalt text-white hover:bg-coral" : sel.has(k) ? "bg-sun text-ink" : past ? "bg-paper/50" : "bg-paper hover:bg-cobalt-soft",
                    )}
                  >
                    {ex?.is_booked ? "Урок" : ex ? "Открыт" : sel.has(k) ? "+" : ""}
                  </button>
                );
              })}
            </Fragment>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-4 text-sm text-mute">
          <span className="flex items-center gap-2"><i className="h-3 w-3 rounded bg-cobalt" /> открыт для записи</span>
          <span className="flex items-center gap-2"><i className="h-3 w-3 rounded bg-ink" /> ученик записан</span>
          <span className="flex items-center gap-2"><i className="h-3 w-3 rounded bg-sun" /> выбрано, не сохранено</span>
        </div>
      </div>
    </div>
  );
}
