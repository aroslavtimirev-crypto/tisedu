import Link from "next/link";
import clsx from "clsx";
import { Award, Check, Lock, Trophy } from "lucide-react";
import { getSession } from "@/lib/session";
import { fmtDate, plural } from "@/lib/format";
import { ACHIEVEMENTS, CAN_DO, LEVELS, type Stats } from "@/lib/achievements";
import { gradeOf } from "@/lib/grades";
import Reveal from "@/components/Reveal";
import ProfileChooser from "./ProfileChooser";

export const metadata = { title: "Прогресс" };

export default async function Page() {
  const { supabase, user, profile } = await getSession();
  const tz = profile.timezone;
  const [{ data: course }, { data: lessons }, { data: hw }, { count: words }, { count: learned }, { count: clubs }, { data: profiles }] = await Promise.all([
    profile.course_id ? supabase.from("courses").select("title, level, units(idx, lesson_content(id))").eq("id", profile.course_id).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from("lessons").select("id, status, starts_at, points").eq("student_id", user.id).eq("status", "done"),
    supabase.from("homework").select("points, max_points, grade, completed_at").eq("student_id", user.id).eq("status", "done"),
    supabase.from("words").select("id", { count: "exact", head: true }).eq("student_id", user.id),
    supabase.from("words").select("id", { count: "exact", head: true }).eq("student_id", user.id).gte("stage", 5),
    supabase.from("club_members").select("club_id", { count: "exact", head: true }).eq("student_id", user.id),
    supabase.from("courses").select("id, title, description, min_level, slug").eq("kind", "profile").order("sort"),
  ]);
  const done = lessons || [];
  const c = course as { title: string; units: { lesson_content: { id: string }[] }[] } | null;
  const total = c?.units.reduce((a, u) => a + u.lesson_content.length, 0) || 0;
  const pct = total ? Math.round((done.length / total) * 100) : 0;
  const stats: Stats = { lessons: done.length, streak: profile.streak, words: words || 0, learned: learned || 0, homework: (hw || []).length, perfect: (hw || []).filter((h) => gradeOf(h.points, h.max_points, h.grade) === "A+").length, points: profile.points, clubs: clubs || 0 };
  const weeks = Array.from({ length: 10 }, (_, i) => {
    const end = Date.now() - (9 - i) * 7 * 864e5;
    return { end, v: 0 };
  });
  done.forEach((l) => { const t = new Date(l.starts_at).getTime(); const w = weeks.find((x) => t > x.end - 7 * 864e5 && t <= x.end); if (w) w.v += l.points; });
  (hw || []).forEach((h) => { const t = new Date(h.completed_at!).getTime(); const w = weeks.find((x) => t > x.end - 7 * 864e5 && t <= x.end); if (w) w.v += h.points; });
  const maxW = Math.max(10, ...weeks.map((w) => w.v));
  const lvl = profile.level || "A1";
  const li = LEVELS.indexOf(lvl);
  const showProfiles = li >= LEVELS.indexOf("B1");

  return (
    <div className="space-y-6">
      <Reveal>
        <p className="eyebrow">{c?.title || "Курс"} · уровень {lvl}</p>
        <h1 className="h-page mt-1">Вы прошли {pct}% курса</h1>
      </Reveal>

      <Reveal delay={0.05}>
        <section className="card">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="h-card">Путь по уровням</h2>
            {done.length >= 5 && <Link href="/certificate" className="btn-outline min-h-[38px] px-3 text-[13px]"><Award className="h-4 w-4" /> Сертификат</Link>}
          </div>
          <div className="mt-6 grid grid-cols-5 gap-2">
            {LEVELS.map((L, i) => (
              <div key={L} className="text-center">
                <div className={clsx("h-2 rounded-full", i < li ? "bg-ink" : i === li ? "bg-cobalt" : "bg-paper-2")} />
                <b className={clsx("mt-2 block text-[15px]", i > li && "text-mute")}>{L}</b>
              </div>
            ))}
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <div>
              <p className="eyebrow mb-3">Вы уже можете · {lvl}</p>
              <ul className="space-y-2">
                {(CAN_DO[lvl] || []).map((t) => <li key={t} className="flex gap-3 text-[15px]"><span className="mt-0.5 grid h-5 w-5 flex-none place-items-center rounded-full bg-mint text-white"><Check className="h-3 w-3" strokeWidth={3} /></span>{t}</li>)}
              </ul>
            </div>
            {LEVELS[li + 1] && (
              <div>
                <p className="eyebrow mb-3">Следующий уровень · {LEVELS[li + 1]}</p>
                <ul className="space-y-2">
                  {(CAN_DO[LEVELS[li + 1]] || []).map((t) => <li key={t} className="flex gap-3 text-[15px] text-mute"><span className="mt-0.5 grid h-5 w-5 flex-none place-items-center rounded-full border border-line"><Lock className="h-2.5 w-2.5" /></span>{t}</li>)}
                </ul>
              </div>
            )}
          </div>
        </section>
      </Reveal>

      <div className="grid gap-6 lg:grid-cols-12">
        <Reveal delay={0.1} className="lg:col-span-7">
          <section className="card h-full">
            <h2 className="h-card">Баллы по неделям</h2>
            <div className="mt-6 flex h-44 items-end gap-2">
              {weeks.map((w, i) => (
                <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                  <span className="text-[11px] font-semibold tabular-nums">{w.v || ""}</span>
                  <div className={clsx("w-full rounded-t-lg", i === weeks.length - 1 ? "bg-ink" : "bg-ink/15")} style={{ height: `${Math.max(3, (w.v / maxW) * 100)}%` }} />
                  <span className="whitespace-nowrap text-[10px] text-mute">{fmtDate(new Date(w.end).toISOString(), tz, { month: "short" }).replace(".", "")}</span>
                </div>
              ))}
            </div>
          </section>
        </Reveal>
        <Reveal delay={0.14} className="lg:col-span-5">
          <section className="card grid h-full grid-cols-2 gap-3">
            {[[done.length, plural(done.length, "урок проведён", "урока проведено", "уроков проведено")], [profile.points, "баллов"], [words || 0, "слов в словаре"], [profile.streak, plural(profile.streak, "день подряд", "дня подряд", "дней подряд")]].map(([v, l]) => (
              <div key={String(l)} className="rounded-2xl bg-paper p-5"><p className="text-[30px] numeral leading-none tabular-nums">{v}</p><p className="mt-1 text-[13px] text-mute">{l}</p></div>
            ))}
          </section>
        </Reveal>
      </div>

      <Reveal delay={0.18}>
        <section id="achievements" className="card">
          <div className="flex items-center justify-between">
            <h2 className="h-card">Достижения</h2>
            <span className="text-[13px] text-mute">{ACHIEVEMENTS.filter((a) => a.done(stats)).length} из {ACHIEVEMENTS.length}</span>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {ACHIEVEMENTS.map((a) => {
              const ok = a.done(stats);
              const [v, m] = a.progress(stats);
              return (
                <div key={a.id} className={clsx("rounded-2xl border p-4", ok ? "border-gold/30 bg-gold-soft" : "border-line")}>
                  <span className={clsx("grid h-10 w-10 place-items-center rounded-xl", ok ? "bg-gold text-white" : "bg-paper text-mute")}><Trophy className="h-5 w-5" /></span>
                  <b className="mt-3 block text-[15px]">{a.title}</b>
                  <span className="text-[12px] text-mute">{a.note}</span>
                  {!ok && <div className="mt-3 h-1 overflow-hidden rounded-full bg-paper-2"><div className="h-full bg-ink" style={{ width: `${(v / m) * 100}%` }} /></div>}
                </div>
              );
            })}
          </div>
        </section>
      </Reveal>

      <Reveal delay={0.22}>
        <section className="card">
          <h2 className="h-card">Профиль обучения</h2>
          <p className="mb-5 mt-1 max-w-2xl text-[14px] text-mute">С уровня B1 к основному курсу можно добавить профиль — английский через то, что вам интересно.{!showProfiles && ` Откроется, когда ваш уровень станет B1 (сейчас ${lvl}).`}</p>
          <ProfileChooser courses={profiles || []} current={profile.profile_course_id || null} level={profile.level} />
        </section>
      </Reveal>
    </div>
  );
}
