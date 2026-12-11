"use client";
import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { createOfficeHours } from "../../office-hours/actions";

export default function OhForm() {
  const [f, setF] = useState({ date: "", time: "18:00", duration: 60, slot: 15, title: "Office hours", note: "", weeks: 4 });
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  return (
    <form className="card grid gap-3 sm:grid-cols-2 lg:grid-cols-6" onSubmit={(e) => { e.preventDefault(); start(async () => { const r = await createOfficeHours({ ...f, tzOffset: new Date().getTimezoneOffset() }); setMsg(r.error ? r.error : `Открыто окон: ${r.ok}`); }); }}>
      <h2 className="h-card sm:col-span-2 lg:col-span-6">Открыть окно</h2>
      <div className="lg:col-span-2"><label className="label" htmlFor="ohd">Дата</label><input id="ohd" type="date" required className="input" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></div>
      <div><label className="label" htmlFor="oht">Начало</label><input id="oht" type="time" required className="input" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} /></div>
      <div><label className="label" htmlFor="ohl">Длительность</label><select id="ohl" className="input" value={f.duration} onChange={(e) => setF({ ...f, duration: +e.target.value })}>{[30, 45, 60, 90, 120].map((n) => <option key={n} value={n}>{n} мин</option>)}</select></div>
      <div><label className="label" htmlFor="ohs">Встреча</label><select id="ohs" className="input" value={f.slot} onChange={(e) => setF({ ...f, slot: +e.target.value })}>{[10, 15, 20, 30].map((n) => <option key={n} value={n}>по {n} мин</option>)}</select></div>
      <div><label className="label" htmlFor="ohw">Повтор</label><select id="ohw" className="input" value={f.weeks} onChange={(e) => setF({ ...f, weeks: +e.target.value })}>{[1, 4, 8, 12].map((n) => <option key={n} value={n}>{n === 1 ? "разово" : `${n} недель`}</option>)}</select></div>
      <input className="input lg:col-span-2" placeholder="Название" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} aria-label="Название" />
      <input className="input sm:col-span-2 lg:col-span-3" placeholder="Описание: с какими вопросами приходить" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} aria-label="Описание" />
      <button className="btn-primary" disabled={pending}>{pending && <Loader2 className="h-4 w-4 animate-spin" />} Открыть</button>
      {msg && <p className="text-[14px] font-semibold sm:col-span-2 lg:col-span-6">{msg}</p>}
    </form>
  );
}
