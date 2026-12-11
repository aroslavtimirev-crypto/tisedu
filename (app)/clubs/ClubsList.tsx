"use client";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import clsx from "clsx";
import { Users } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { fmtTime, plural, relDay } from "@/lib/format";
import type { Role } from "@/lib/types";

type C = { id: string; title: string; description: string | null; level: string | null; starts_at: string; seats: number; host: string | null; count: number; joined: boolean; room: string | null };

export default function ClubsList({ clubs, tz, role, jitsi }: { clubs: C[]; tz: string; role: Role; jitsi: string }) {
  const supabase = useRef(createClient()).current;
  const router = useRouter();
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const toggle = (c: C) =>
    start(async () => {
      setErr("");
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return;
      const res = c.joined
        ? await supabase.from("club_members").delete().eq("club_id", c.id).eq("student_id", u.user.id)
        : c.count >= c.seats
          ? { error: { message: "Мест больше нет" } }
          : await supabase.from("club_members").insert({ club_id: c.id, student_id: u.user.id });
      if (res.error) setErr(res.error.message);
      router.refresh();
    });
  return (
    <div className="space-y-6">
      <div>
        <h1 className="h-page">Разговорные клубы</h1>
        <p className="mt-1 text-mute">Группы до {Math.max(6, ...clubs.map((c) => c.seats))} человек с модератором. Темы по интересам и уровню.</p>
      </div>
      {err && <p className="rounded-2xl bg-coral-soft p-3 font-semibold text-coral">{err}</p>}
      {clubs.length === 0 ? (
        <div className="card text-mute">Ближайших встреч пока нет — расписание клубов скоро появится.</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {clubs.map((c) => {
            const left = c.seats - c.count;
            const soon = new Date(c.starts_at).getTime() - Date.now() < 15 * 6e4;
            return (
              <div key={c.id} className={clsx("card flex flex-col gap-3", c.joined && "!ring-2 !ring-mint")}>
                <div className="flex items-center justify-between">
                  <span className="text-[26px] font-bold tracking-tight tabular-nums text-ink">{fmtTime(c.starts_at, tz)}</span>
                  {c.level && <span className="pill">{c.level}</span>}
                </div>
                <span className="-mt-2 text-sm capitalize text-mute">{relDay(c.starts_at, tz)}</span>
                <b className="text-lg leading-tight">{c.title}</b>
                {c.description && <p className="text-mute">{c.description}</p>}
                <p className="flex items-center gap-2 text-sm text-mute"><Users className="h-4 w-4" /> {c.host ? `Ведёт ${c.host} · ` : ""}{left > 0 ? `${left} ${plural(left, "место", "места", "мест")}` : "мест нет"}</p>
                <div className="mt-auto flex gap-2">
                  {role === "student" && (
                    <button disabled={pending || (!c.joined && left <= 0)} onClick={() => toggle(c)} className={clsx("flex-1", c.joined ? "btn-ghost" : "btn-primary")}>
                      {c.joined ? "Отменить запись" : "Записаться"}
                    </button>
                  )}
                  {(c.joined || role !== "student") && soon && (
                    <a href={`https://${jitsi}/${c.room || "TIS-club-" + c.id}`} target="_blank" rel="noreferrer" className="btn-sun flex-1">Войти</a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
