"use client";
import { useState, useTransition } from "react";
import { commentHomework } from "./actions";

export default function HomeworkComment({ id, initial }: { id: string; initial: string }) {
  const [v, setV] = useState(initial);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  return (
    <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); start(async () => { await commentHomework(id, v); setSaved(true); }); }}>
      <input className="input min-h-[40px] text-sm" value={v} onChange={(e) => { setV(e.target.value); setSaved(false); }} placeholder="Комментарий ученику" aria-label="Комментарий к домашке" />
      <button className="btn-ghost min-h-[40px] px-3 text-sm" disabled={pending}>{saved ? "✓" : "OK"}</button>
    </form>
  );
}
