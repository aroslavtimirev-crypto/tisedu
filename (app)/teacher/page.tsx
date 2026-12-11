import Link from "next/link";
import { AlertCircle, CalendarClock, Star, Users } from "lucide-react";
import { requireRole } from "@/lib/session";
import { fmtTime, initials, plural, relDay } from "@/lib/format";
import JoinButton from "@/components/JoinButton";
import Reveal from "@/components/Reveal";

export const metadata = { title: "Сегодня" };

export default async function Page({ searchParams }: { searchParams: { closed?: string } }) {
  const { supabase, user, profile } = await requireRole(["teacher", "admin"]);
  const tz = profile.timezone;
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();
  const [{ data: upcoming }, { data: pending }, { data: month }, { count: free }] = await Promise.all([
    supabase.from("lessons").select("id, starts_at, duration, content:lesson_content(title, subtitle), student:profiles!lessons_student_id_fkey(full_name, level, goal)").eq("teacher_id", user.id).eq("status", "scheduled").gte("starts_at", new Date(Date.now() - 50 * 6e4).toISOString()).order("starts_at").limit(12),
    supabase.from("lessons").select("id, starts_at, student:profiles!lessons_student_id_fkey(full_name)").eq("teacher_id", user.id).eq("status", "scheduled").lt("starts_at", new Date(Date.now() - 50 * 6e4).toISOString()).order("starts_at"),
    supabase.from("lessons").select("rating, status").eq("teacher_id", user.id).gte("starts_at", monthStart).in("status", ["done", "missed"]),
    supabase.from("slots").select("id", { count: "exact", head: true }).eq("teacher_id", user.id).eq("is_booked", false).gte("starts_at", new Date().toISOString()),
  ]);
  const done = (month || []).filter((l) => l.status === "done");
  const rated = done.filter((l) => l.rating);
  const avg = rated.length ? (rated.reduce((a, l) => a + (l.rating || 0), 0) / rated.length).toFixed(1) : "—";
  type Row = { id: string; starts_at: string; duration: number; content: { title: string; subtitle: string | null } | null; student: { full_name: string; level: string | null; goal: string | null } | null };
  const list = (upcoming || []) as unknown as Row[];
  const [first, ...rest] = list;

  return (
    <div className="space-y-6">
      <Reveal>
        <h1 className="h-page">Добрый день, <span className="font-serif text-[1.1em] font-medium italic tracking-normal">{profile.full_name.split(" ")[0]}</span></h1>
      </Reveal>
      {searchParams.closed && <div className="rounded-2xl bg-mint-soft p-4 font-semibold text-mint">Урок закрыт. Ученик получил отчёт, домашку и новые слова.</div>}
      {pending && pending.length > 0 && (
        <div className="card !bg-coral-soft">
          <p className="flex items-center gap-2 font-semibold text-coral"><AlertCircle className="h-5 w-5" /> {pending.length} {plural(pending.length, "урок ждёт", "урока ждут", "уроков ждут")} отчёта</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {(pending as unknown as { id: string; starts_at: string; student: { full_name: string } | null }[]).map((l) => (
              <li key={l.id}><Link href={`/class/${l.id}`} className="btn bg-white">{l.student?.full_name} · {relDay(l.starts_at, tz)}, {fmtTime(l.starts_at, tz)}</Link></li>
            ))}
          </ul>
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Reveal delay={0.05}>
          {first ? (
            <section className="relative overflow-hidden card-dark">
              <div className="relative">
                <p className="text-white/60">Ближайший урок</p>
                <p className="mt-2 text-[38px] numeral">{relDay(first.starts_at, tz)}, {fmtTime(first.starts_at, tz)}</p>
                <div className="mt-5 flex items-center gap-3">
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-white font-semibold text-ink">{initials(first.student?.full_name)}</span>
                  <div>
                    <b className="block">{first.student?.full_name}</b>
                    <span className="text-sm text-white/60">Уровень {first.student?.level || "—"} · {first.student?.goal || "цель не указана"}</span>
                  </div>
                </div>
                <p className="mt-4 text-white/80">{first.content ? `${first.content.title} — ${first.content.subtitle}` : "Свободный урок"}</p>
                <div className="mt-6"><JoinButton id={first.id} startsAt={first.starts_at} duration={first.duration} /></div>
              </div>
            </section>
          ) : (
            <section className="flex h-full flex-col justify-between card-dark">
              <div>
                <p className="text-white/60">Ближайший урок</p>
                <p className="mt-2 text-[32px] numeral">Записей пока нет</p>
                <p className="mt-2 text-white/70">Откройте свободное время — ученики смогут записаться.</p>
              </div>
              <Link href="/teacher/slots" className="btn-sun mt-6 self-start">Открыть слоты</Link>
            </section>
          )}
        </Reveal>
        <Reveal delay={0.1}>
          <section className="card grid h-full grid-cols-2 gap-3">
            <Box icon={<CalendarClock className="h-5 w-5 text-cobalt" />} v={done.length} l="уроков в этом месяце" />
            <Box icon={<Star className="h-5 w-5 fill-sun text-sun" />} v={avg} l="средняя оценка" />
            <Box icon={<Users className="h-5 w-5 text-mint" />} v={list.length} l="уроков впереди" />
            <Box icon={<CalendarClock className="h-5 w-5 text-coral" />} v={free || 0} l="свободных слотов" />
          </section>
        </Reveal>
      </div>
      {rest.length > 0 && (
        <section className="card">
          <h2 className="h-card">Дальше по расписанию</h2>
          <ul className="mt-3 divide-y divide-line">
            {rest.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center gap-4 py-3">
                <span className="w-36 font-semibold capitalize">{relDay(l.starts_at, tz)}, {fmtTime(l.starts_at, tz)}</span>
                <span className="flex-1">{l.student?.full_name} <span className="text-mute">· {l.content?.title || "Свободный урок"}</span></span>
                <Link href={`/class/${l.id}`} className="font-semibold text-cobalt hover:underline">Материалы</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Box({ icon, v, l }: { icon: React.ReactNode; v: number | string; l: string }) {
  return (
    <div className="rounded-3xl bg-paper p-5">
      {icon}
      <p className="mt-2 text-[32px] numeral tabular-nums">{v}</p>
      <p className="text-sm text-mute">{l}</p>
    </div>
  );
}
