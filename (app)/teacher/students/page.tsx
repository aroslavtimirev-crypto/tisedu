import { requireRole } from "@/lib/session";
import { TRACKS, type Track } from "@/lib/types";
import { fmtDate, initials } from "@/lib/format";
import HomeworkComment from "./HomeworkComment";

export const metadata = { title: "Ученики" };

export default async function Page() {
  const { supabase, user, profile } = await requireRole(["teacher", "admin"]);
  const { data: lessons } = await supabase.from("lessons").select("student_id, status, starts_at").eq("teacher_id", user.id);
  const ids = Array.from(new Set((lessons || []).map((l) => l.student_id)));
  const { data: students } = ids.length
    ? await supabase.from("profiles").select("id, full_name, email, phone, level, goal, track, points, streak").in("id", ids).order("full_name")
    : { data: [] };
  const { data: hw } = ids.length
    ? await supabase.from("homework").select("id, student_id, title, status, points, max_points, completed_at, teacher_comment").in("student_id", ids).order("created_at", { ascending: false }).limit(200)
    : { data: [] };
  const tz = profile.timezone;
  return (
    <div className="space-y-6">
      <h1 className="h-page">Мои ученики · {students?.length || 0}</h1>
      {!students?.length && <div className="card text-mute">Ученики появятся, когда запишутся на ваши слоты.</div>}
      <div className="grid gap-4 lg:grid-cols-2">
        {(students || []).map((s) => {
          const ls = (lessons || []).filter((l) => l.student_id === s.id);
          const doneN = ls.filter((l) => l.status === "done").length;
          const next = ls.filter((l) => l.status === "scheduled" && l.starts_at > new Date().toISOString()).sort((a, b) => a.starts_at.localeCompare(b.starts_at))[0];
          const h = (hw || []).filter((x) => x.student_id === s.id).slice(0, 4);
          return (
            <section key={s.id} className="card space-y-4">
              <div className="flex items-start gap-4">
                <span className="grid h-12 w-12 flex-none place-items-center rounded-full bg-gradient-to-br from-cobalt to-ink font-semibold text-white">{initials(s.full_name)}</span>
                <div className="min-w-0 flex-1">
                  <b className="block text-lg">{s.full_name}</b>
                  <p className="text-sm text-mute">{s.track ? TRACKS[s.track as Track].name : "—"} · уровень {s.level || "—"} · {s.email}{s.phone ? ` · ${s.phone}` : ""}</p>
                  {s.goal && <p className="mt-1 text-sm">Цель: {s.goal}</p>}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-sm">
                <div className="rounded-2xl bg-paper p-3"><b className="block font-display text-xl">{doneN}</b>уроков</div>
                <div className="rounded-2xl bg-paper p-3"><b className="block font-display text-xl">{s.points}</b>баллов</div>
                <div className="rounded-2xl bg-paper p-3"><b className="block font-display text-xl">{next ? fmtDate(next.starts_at, tz, { month: "short" }) : "—"}</b>след. урок</div>
              </div>
              {h.length > 0 && (
                <div>
                  <b className="text-sm">Домашка</b>
                  <ul className="mt-1 divide-y divide-line">
                    {h.map((x) => (
                      <li key={x.id} className="py-2.5">
                        <div className="flex items-center justify-between gap-2 text-sm">
                          <span className="truncate">{x.title}</span>
                          <span className={`pill ${x.status === "done" ? "!bg-mint-soft !text-mint" : ""}`}>{x.status === "done" ? `${x.points}/${x.max_points}` : "не сдана"}</span>
                        </div>
                        {x.status === "done" && <HomeworkComment id={x.id} initial={x.teacher_comment || ""} />}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
