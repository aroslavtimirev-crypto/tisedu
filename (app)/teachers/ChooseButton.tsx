"use client";
import { useTransition, useState } from "react";
import { Loader2 } from "lucide-react";
import { chooseTeacher } from "./actions";

export default function ChooseButton({ id, current }: { id: string; current: boolean }) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState("");
  return (
    <span className="flex items-center gap-2">
      {err && <span className="text-sm text-coral">{err}</span>}
      <button className={current ? "btn-outline" : "btn-primary"} disabled={pending} onClick={() => start(async () => { const r = await chooseTeacher(id); if (r?.error) setErr(r.error); })}>
        {pending && <Loader2 className="h-4 w-4 animate-spin" />} {current ? "Ваш преподаватель · расписание" : "Выбрать"}
      </button>
    </span>
  );
}
