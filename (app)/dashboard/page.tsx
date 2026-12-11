import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, ArrowUpRight, BookOpen, Camera, Check, DoorOpen, Flame, Gift, Layers, Snowflake, Sparkles, Trophy } from "lucide-react";
import clsx from "clsx";
import { getSession } from "@/lib/session";
import { fmtDate, fmtTime, initials, plural, relDay } from "@/lib/format";
import { gpa, gradeOf, gradeTone } from "@/lib/grades";
import { ACHIEVEMENTS, type Stats } from "@/lib/achievements";
import Countdown from "@/components/Countdown";
import JoinButton from "@/components/JoinButton";
import Reveal from "@/components/Reveal";

export const metadata = { title: "Главная" };

function greeting(tz: string) {
  const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: tz }).format(new Date()));
  return h < 5 ? "Доброй ночи" : h < 12 ? "Доброе утро" : h < 18 ? "Добрый день" : "Добрый вечер";
}

export default async function Dashboard() {
  const { supabase, profile, user } = await getSession();
  if (profile.role === "teacher") redirect("/teacher");
  if (profile.role === "admin") redirect("/admin");
  if (profile.role === "parent") redirect("/parent");
  const tz = profile.timezone || "Asia/Almaty";
  const now = Date.now();
  const weekAgo = new Date(now - 7 * 864e5).toISOString();

  const [{ data: next }, { data: hw }, { count: due }, { data: wallet }, { data: course }, { data: lessons }, { count: wordsTotal }, { count: learned }, { data: oh }, { count: clubs }] = await Promise.all([
    supabase.from("lessons").select("id, starts_at, duration, kind, content:lesson_content(title, subtitle, steps), teacher:profiles!lessons_teacher_id_fkey(full_name, specialization)").eq("student_id", user.id).eq("status", "scheduled").gte("starts_at", new Date(now - 60 * 6e4).toISOString()).order("starts_at").limit(1).maybeSingle(),
    supabase.from("homework").select("id,title,status,due_at,points,max_points,grade,completed_at").eq("student_id", user.id).order("created_at", { ascending: false }).limit(40),
    supabase.from("words").select("id", { count: "exact", head: true }).eq("student_id", user.id).lte("due_at", new Date().toISOString()),
    supabase.rpc("my_wallet"),
    profile.course_id ? supabase.from("courses").select("title, level, units(lesson_content(id))").eq("id", profile.course_id).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from("lessons").select("id, status, starts_at, points, max_points").eq("student_id", user.id).eq("status", "done").order("starts_at", { ascending: false }),
    supabase.from("words").select("id", { count: "exact", head: true }).eq("student_id", user.id),
    supabase.from("words").select("id", { count: "exact", head: true }).eq("student_id", user.id).gte("stage", 5),
    supabase.from("office_hours").select("id, starts_at, title, host:profiles!office_hours_host_id_fkey(full_name)").gte("starts_at", new Date().toISOString()).order("starts_at").limit(1).maybeSingle(),
    supabase.from("club_members").select("club_id", { count: "exact", head: true }).eq("student_id", user.id),
  ]);

  const w = (wallet as { balance: number; scheduled: number } | null) || { balance: 0, scheduled: 0 };
  const free = w.balance - w.scheduled;
  const c = course as { title: string; level: string; units: { lesson_content: { id: string }[] }[] } | null;
  const total = c?.units.reduce((a, u) => a + u.lesson_content.length, 0) || 0;
  const doneN = lessons?.length || 0;
  const n = next as unknown as { id: string; starts_at: string; duration: number; kind: string; content: { title: string; subtitle: string | null; steps: { kind: string }[] } | null; teacher: { full_name: string; specialization: string | null } | null } | null;
  const homework = hw || [];
  const todo = homework.filter((h) => h.status === "assigned");
  const letters = [...homework.filter((h) => h.status === "done").map((h) => gradeOf(h.points, h.max_points, h.grade)), ...(lessons || []).filter((l) => l.max_points > 0).map((l) => gradeOf(l.points, l.max_points))];
  const g = gpa(letters);
  const avgLetter = g === null ? null : g >= 3.85 ? "A" : g >= 3.5 ? "A-" : g >= 3.15 ? "B+" : g >= 2.85 ? "B" : g >= 2.5 ? "B-" : g >= 2.15 ? "C+" : g >= 1.85 ? "C" : g >= 1.0 ? "D" : "F";
  const weekLessons = (lessons || []).filter((l) => l.starts_at >= weekAgo).length;
  const weekHw = homework.filter((h) => h.completed_at && h.completed_at >= weekAgo).length;
  const stats: Stats = { lessons: doneN, streak: profile.streak, words: wordsTotal || 0, learned: learned || 0, homework: homework.filter((h) => h.status === "done").length, perfect: homework.filter((h) => gradeOf(h.points, h.max_points, h.grade) === "A+").length, points: profile.points, clubs: clubs || 0 };
  const nextAch = ACHIEVEMENTS.filter((a) => !a.done(stats)).slice(0, 3);
  const prep = n && n.starts_at && new Date(n.starts_at).getTime() - now < 2 * 864e5 && n.content?.steps?.some((s) => s.kind === "theory");
  const first = profile.full_name.split(" ")[0] || "друг";
  const plan = [
    prep && { done: false, title: "Подготовиться к уроку", note: "Короткая теория в учебнике урока", href: `/class/${n!.id}` },
    todo.length > 0 && { done: false, title: `Сдать домашку (${todo.length})`, note: todo[0].title, href: `/homework/${todo[0].id}` },
    (due || 0) > 0 && { done: false, title: `Повторить ${due} ${plural(due || 0, "слово", "слова", "слов")}`, note: "5 минут в тренажёре", href: "/words" },
    { done: !!profile.last_active, title: "Зайти на платформу", note: `Серия ${profile.streak} ${plural(profile.streak, "день", "дня", "дней")}`, href: "/progress" },
  ].filter(Boolean) as { done: boolean; title: string; note: string; href: string }[];

  return (
    <div className="space-y-6">
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow capitalize">{fmtDate(new Date().toISOString(), tz, { weekday: "long" })}</p>
            <h1 className="mt-1 text-[34px] numeral leading-[1.05] sm:text-[44px]">
              {greeting(tz)}, <span className="font-serif text-[1.12em] font-medium italic tracking-normal">{first}</span>
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-2 rounded-full bg-mesh-warm px-4 py-2 text-[14px] text-white ">
              <Flame className="h-4 w-4" /> <b className="tabular-nums">{profile.streak}</b> {plural(profile.streak, "день", "дня", "дней")} подряд
            </span>
            <span className="hidden items-center gap-1.5 rounded-full bg-sky-soft px-3 py-2 text-[13px] font-semibold text-sky sm:flex" title="Заморозки серии: пропуск одного дня не обнуляет серию">
              <Snowflake className="h-4 w-4" /> {profile.streak_freezes ?? 2}
            </span>
          </div>
        </div>
      </Reveal>

      {!n && free > 0 && doneN === 0 && (
        <Reveal delay={0.04}>
          <Link href="/schedule" className="group flex flex-wrap items-center justify-between gap-4 rounded-[6px] bg-mesh-warm p-5 text-white sm:p-6">
            <span className="flex items-center gap-4">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-pink"><Gift className="h-6 w-6" /></span>
              <span>
                <b className="block text-[17px]">Пробный урок уже на балансе</b>
                <span className="text-[14px] text-white/85">Выберите преподавателя и время — познакомимся и уточним уровень</span>
              </span>
            </span>
            <span className="btn-sun">Выбрать время <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" /></span>
          </Link>
        </Reveal>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <Reveal delay={0.06} className="lg:col-span-8">
          <section className="card-dark relative h-full overflow-hidden p-7 sm:p-9">
            {n ? (
              <div className="relative flex h-full flex-col">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-white/75">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-lime" /> Следующий урок {n.kind === "profile" && <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-white/80">профиль</span>}
                </div>
                <p className="mt-4 text-[36px] numeral leading-[1.05] sm:leading-none sm:text-[56px]">
                  <span className="capitalize">{relDay(n.starts_at, tz)}</span>, <span className="tabular-nums">{fmtTime(n.starts_at, tz)}</span>
                </p>
                <p className="mt-3 text-[17px] text-white/85">{n.content ? <>{n.content.title} <span className="text-white/60">· {n.content.subtitle}</span></> : "Урок с преподавателем"}</p>
                <div className="mt-auto flex flex-wrap items-end justify-between gap-6 pt-8">
                  <div className="flex items-center gap-3">
                    <span className="grid h-11 w-11 place-items-center rounded-full bg-white text-[13px] font-bold text-ink">{initials(n.teacher?.full_name)}</span>
                    <span className="leading-tight">
                      <b className="block">{n.teacher?.full_name}</b>
                      <span className="text-[13px] text-white/70">{n.teacher?.specialization || "Преподаватель"}</span>
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[12px] text-white/70">до начала</span>
                    <p className="text-[26px] font-bold tabular-nums"><Countdown to={n.starts_at} /></p>
                  </div>
                </div>
                <div className="mt-6 flex flex-wrap gap-2 border-t border-white/20 pt-5">
                  <JoinButton id={n.id} startsAt={n.starts_at} duration={n.duration} />
                  <Link href="/check" className="btn bg-white/15 text-white backdrop-blur hover:bg-white/25"><Camera className="h-4 w-4" /> Проверить камеру</Link>
                </div>
              </div>
            ) : (
              <div className="relative flex h-full flex-col">
                <p className="text-[13px] font-semibold text-white/50">Следующий урок</p>
                <p className="mt-4 text-[34px] numeral leading-tight">Пока не запланирован</p>
                <p className="mt-2 max-w-md text-white/60">{free > 0 ? `Можно записаться на ${free} ${plural(free, "урок", "урока", "уроков")}. Удобнее всего — постоянное расписание на несколько недель вперёд.` : "Пополните баланс, чтобы записаться на урок."}</p>
                <div className="mt-auto pt-8">
                  <Link href={free > 0 ? "/schedule" : "/wallet"} className="btn-sun">{free > 0 ? "Записаться на урок" : "Пополнить баланс"} <ArrowRight className="h-4 w-4" /></Link>
                </div>
              </div>
            )}
          </section>
        </Reveal>

        <Reveal delay={0.1} className="lg:col-span-4">
          <Link href="/grades" className="card group flex h-full flex-col">
            <div className="flex items-center justify-between">
              <h2 className="h-card">Успеваемость</h2>
              <ArrowUpRight className="h-4 w-4 text-mute transition group-hover:text-ink" />
            </div>
            <div className="mt-6 flex items-center gap-5">
              <span className={clsx("grid h-24 w-24 place-items-center rounded-3xl text-[40px] numeral", gradeTone(avgLetter))}>{avgLetter || "—"}</span>
              <div>
                <p className="text-[13px] text-mute">GPA</p>
                <p className="text-[34px] numeral leading-none tabular-nums">{g === null ? "—" : g.toFixed(2)}</p>
                <p className="mt-1 text-[13px] text-mute">из 4.00 · {letters.length} {plural(letters.length, "оценка", "оценки", "оценок")}</p>
              </div>
            </div>
            <div className="mt-6">
              <div className="h-2 overflow-hidden rounded-full bg-paper-2"><div className="h-full rounded-full bg-cobalt" style={{ width: `${((g ?? 0) / 4) * 100}%` }} /></div>
              <div className="mt-1.5 flex justify-between text-[11px] font-semibold text-mute"><span>F</span><span>D</span><span>C</span><span>B</span><span>A</span></div>
            </div>
            <div className="mt-auto grid grid-cols-3 gap-2 pt-6 text-center">
              <Mini v={weekLessons} l="уроков за неделю" tone="bg-sky-soft text-sky" />
              <Mini v={weekHw} l="домашек" tone="bg-pink-soft text-pink" />
              <Mini v={profile.points} l="баллов" tone="bg-lime-soft text-lime-deep" />
            </div>
          </Link>
        </Reveal>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Reveal delay={0.14} className="lg:col-span-7">
          <section className="card h-full">
            <div className="flex items-center justify-between">
              <h2 className="h-card">План на сегодня</h2>
              <span className="text-[13px] text-mute">{plan.filter((p) => p.done).length} из {plan.length}</span>
            </div>
            <ul className="mt-4 space-y-2">
              {plan.map((p) => (
                <li key={p.title}>
                  <Link href={p.href} className="group flex items-center gap-4 rounded-2xl border border-line px-4 py-3.5 transition hover:-translate-y-0.5 hover:border-cobalt/40 hover:shadow-pop">
                    <span className={clsx("grid h-6 w-6 flex-none place-items-center rounded-full border-2", p.done ? "border-mint bg-mint text-white" : "border-cobalt/40")}>{p.done && <Check className="h-3.5 w-3.5" strokeWidth={3} />}</span>
                    <span className="min-w-0 flex-1">
                      <b className={clsx("block text-[15px]", p.done && "text-mute line-through")}>{p.title}</b>
                      <span className="block truncate text-[13px] text-mute">{p.note}</span>
                    </span>
                    <ArrowRight className="h-4 w-4 text-mute transition group-hover:translate-x-0.5 group-hover:text-ink" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </Reveal>

        <Reveal delay={0.18} className="lg:col-span-5">
          <div className="grid h-full gap-6">
            <Link href="/words" className="group relative overflow-hidden rounded-[6px] bg-mesh-cool p-6 text-white transition hover:-translate-y-0.5 hover:shadow-lift">
              <span className="pointer-events-none absolute -bottom-10 right-2 font-serif text-[150px] italic leading-none text-white/20">Aa</span>
              <div className="flex items-center justify-between">
                <h2 className="h-card">Словарь</h2>
                <Layers className="h-5 w-5 text-white/60" />
              </div>
              <p className="mt-4 text-[44px] numeral leading-none tabular-nums">{due || 0}</p>
              <p className="text-white/90">{plural(due || 0, "слово ждёт", "слова ждут", "слов ждут")} повторения · всего {wordsTotal || 0}</p>
              <span className="mt-5 inline-flex items-center gap-1 text-[14px] font-semibold">Тренировать <ArrowUpRight className="h-4 w-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></span>
            </Link>
            <section className="card">
              <div className="flex items-center justify-between">
                <h2 className="h-card">Мой курс</h2>
                <Link href="/progress" className="text-[13px] font-semibold text-cobalt hover:underline">Прогресс</Link>
              </div>
              <p className="mt-2 text-[15px] font-semibold">{c?.title || "Курс назначит преподаватель"}</p>
              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-paper-2">
                <div className="h-full rounded-full bg-cobalt" style={{ width: `${total ? Math.round((doneN / total) * 100) : 0}%` }} />
              </div>
              <p className="mt-2 text-[13px] text-mute">{doneN} из {total} {plural(total, "урока", "уроков", "уроков")} · уровень {profile.level || "—"}</p>
            </section>
          </div>
        </Reveal>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Reveal delay={0.22} className="lg:col-span-7">
          <section className="card h-full">
            <div className="flex items-center justify-between">
              <h2 className="h-card">Ближайшие достижения</h2>
              <Link href="/progress#achievements" className="text-[13px] font-semibold text-cobalt hover:underline">Все</Link>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {nextAch.map((a) => {
                const [v, m] = a.progress(stats);
                return (
                  <div key={a.id} className={clsx("rounded-2xl p-4", ["bg-sun-soft", "bg-pink-soft", "bg-sky-soft"][nextAch.indexOf(a) % 3])}>
                    <span className={clsx("tile h-9 w-9 text-white", ["bg-orange", "bg-pink", "bg-sky"][nextAch.indexOf(a) % 3])}><Trophy className="h-[18px] w-[18px]" /></span>
                    <b className="mt-3 block text-[15px]">{a.title}</b>
                    <span className="text-[12px] text-mute">{a.note}</span>
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white"><div className={clsx("h-full rounded-full", ["bg-orange", "bg-pink", "bg-sky"][nextAch.indexOf(a) % 3])} style={{ width: `${(v / m) * 100}%` }} /></div>
                    <span className="mt-1 block text-[11px] tabular-nums text-mute">{v} / {m}</span>
                  </div>
                );
              })}
            </div>
          </section>
        </Reveal>
        <Reveal delay={0.26} className="lg:col-span-5">
          <div className="grid h-full gap-6">
            <Link href="/office-hours" className="card group flex items-center gap-4 transition hover:-translate-y-0.5 hover:shadow-pop">
              <span className="grid h-12 w-12 flex-none place-items-center rounded-2xl bg-pink text-white"><DoorOpen className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1">
                <b className="block">Office hours</b>
                <span className="block truncate text-[13px] text-mute">
                  {oh ? `${relDay((oh as { starts_at: string }).starts_at, tz)}, ${fmtTime((oh as { starts_at: string }).starts_at, tz)} · ${(oh as unknown as { host: { full_name: string } | null }).host?.full_name || ""}` : "Личные вопросы основателю школы"}
                </span>
              </span>
              <ArrowRight className="h-4 w-4 text-mute transition group-hover:translate-x-0.5" />
            </Link>
            <Link href="/practice" className="card group flex items-center gap-4 transition hover:-translate-y-0.5 hover:shadow-pop">
              <span className="grid h-12 w-12 flex-none place-items-center rounded-2xl bg-wine text-white"><Sparkles className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1">
                <b className="block">Разговор с ИИ</b>
                <span className="block truncate text-[13px] text-mute">Практика речи в любое время</span>
              </span>
              <ArrowRight className="h-4 w-4 text-mute transition group-hover:translate-x-0.5" />
            </Link>
            <Link href="/homework" className="card group flex items-center gap-4 transition hover:-translate-y-0.5 hover:shadow-pop">
              <span className="grid h-12 w-12 flex-none place-items-center rounded-2xl bg-orange text-white"><BookOpen className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1">
                <b className="block">Домашка</b>
                <span className="block truncate text-[13px] text-mute">{todo.length ? `${todo.length} ${plural(todo.length, "задание ждёт", "задания ждут", "заданий ждут")}` : "Всё сдано"}</span>
              </span>
              <ArrowRight className="h-4 w-4 text-mute transition group-hover:translate-x-0.5" />
            </Link>
          </div>
        </Reveal>
      </div>
    </div>
  );
}

function Mini({ v, l, tone }: { v: number; l: string; tone: string }) {
  return (
    <div className={clsx("rounded-2xl px-2 py-3", tone)}>
      <b className="block text-[20px] tabular-nums">{v}</b>
      <span className="text-[11px] font-medium leading-tight text-ink/60">{l}</span>
    </div>
  );
}
