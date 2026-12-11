"use client";
import { useState, useTransition } from "react";
import clsx from "clsx";
import { Briefcase, Check, Lock, Music, Sparkles } from "lucide-react";
import { chooseProfile } from "./actions";

type C = { id: string; title: string; description: string | null; min_level: string | null; slug: string };
const ICON: Record<string, typeof Music> = { "profile-music": Music, "profile-business": Briefcase };

export default function ProfileChooser({ courses, current, level }: { courses: C[]; current: string | null; level: string | null }) {
  const [sel, setSel] = useState(current);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  return (
    <div>
      <div className="grid gap-3 md:grid-cols-3">
        {courses.map((c) => {
          const locked = (level || "A1") < (c.min_level || "A1");
          const Ico = ICON[c.slug] || Sparkles;
          return (
            <button key={c.id} disabled={locked || pending} onClick={() => start(async () => { setErr(""); const r = await chooseProfile(c.id); if (r.error) setErr(r.error); else setSel(c.id); })} className={clsx("relative flex flex-col gap-3 rounded-2xl border p-5 text-left transition disabled:cursor-not-allowed", sel === c.id ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/30", locked && "opacity-50")}>
              <span className="flex items-center justify-between">
                <Ico className="h-6 w-6" />
                {sel === c.id ? <span className="flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-semibold"><Check className="h-3 w-3" /> выбран</span> : locked ? <span className="flex items-center gap-1 text-[12px] font-semibold"><Lock className="h-3 w-3" /> с {c.min_level}</span> : null}
              </span>
              <b className="text-[16px]">{c.title}</b>
              <span className={clsx("text-[13px]", sel === c.id ? "text-white/60" : "text-mute")}>{c.description}</span>
            </button>
          );
        })}
      </div>
      {err && <p className="mt-3 text-sm font-semibold text-coral">{err}</p>}
      <p className="mt-3 text-[13px] text-mute">Уроки профиля выбираются при записи: «Основной курс» или «Профиль». Сменить профиль можно в любой момент.</p>
    </div>
  );
}
