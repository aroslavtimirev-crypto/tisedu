import { requireRole } from "@/lib/session";
import { fmtTime, relDay } from "@/lib/format";
import { deleteOfficeHours } from "../../office-hours/actions";
import OhForm from "./OhForm";

export const metadata = { title: "Office hours" };

export default async function Page() {
  const { supabase, user, profile } = await requireRole(["teacher", "admin"]);
  const tz = profile.timezone || "Asia/Almaty";
  const { data } = await supabase
    .from("office_hours")
    .select("id, title, starts_at, duration, slot_minutes, office_hour_bookings(id, starts_at, topic, student:profiles!office_hour_bookings_student_id_fkey(full_name, level))")
    .eq("host_id", user.id)
    .gte("starts_at", new Date(Date.now() - 3 * 36e5).toISOString())
    .order("starts_at");
  type W = { id: string; title: string; starts_at: string; duration: number; slot_minutes: number; office_hour_bookings: { id: string; starts_at: string; topic: string | null; student: { full_name: string; level: string | null } | null }[] };
  const list = (data || []) as unknown as W[];
  const jitsi = process.env.NEXT_PUBLIC_JITSI_DOMAIN || "meet.jit.si";
  return (
    <div className="space-y-6">
      <div>
        <h1 className="h-page">Мои office hours</h1>
        <p className="mt-1 text-mute">Откройте окно — ученики запишутся на короткие встречи внутри него. Все встречи окна проходят в одной видеокомнате, по очереди.</p>
      </div>
      <OhForm />
      <section className="space-y-4">
        {list.length === 0 && <div className="card text-mute">Окон пока нет.</div>}
        {list.map((w) => (
          <div key={w.id} className="card">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <b className="block text-[17px] capitalize">{relDay(w.starts_at, tz)}, {fmtTime(w.starts_at, tz)}–{fmtTime(new Date(new Date(w.starts_at).getTime() + w.duration * 6e4).toISOString(), tz)}</b>
                <span className="text-[13px] text-mute">{w.title} · по {w.slot_minutes} мин · записано {w.office_hour_bookings.length} из {Math.floor(w.duration / w.slot_minutes)}</span>
              </div>
              <div className="flex gap-2">
                <a href={`https://${jitsi}/TIS-oh-${w.id}`} target="_blank" rel="noreferrer" className="btn-primary">Открыть комнату</a>
                <form action={deleteOfficeHours.bind(null, w.id)}><button className="btn-ghost">Удалить</button></form>
              </div>
            </div>
            {w.office_hour_bookings.length > 0 && (
              <ul className="mt-4 divide-y divide-line border-t border-line">
                {w.office_hour_bookings.sort((a, b) => a.starts_at.localeCompare(b.starts_at)).map((b) => (
                  <li key={b.id} className="flex flex-wrap items-center gap-4 py-3">
                    <b className="w-14 tabular-nums">{fmtTime(b.starts_at, tz)}</b>
                    <span className="flex-1"><b>{b.student?.full_name || "Ученик"}</b> <span className="text-mute">· {b.student?.level || "—"}</span><span className="block text-[13px] text-mute">{b.topic || "Без темы"}</span></span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}
