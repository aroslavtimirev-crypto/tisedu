import Link from "next/link";
import { ArrowRight, MessageCircle, Repeat, Star } from "lucide-react";
import clsx from "clsx";
import { getSession } from "@/lib/session";
import { fmtDate, fmtTime, initials, relDay } from "@/lib/format";
import { gradeOf, gradeTone } from "@/lib/grades";
import { STATUS_RU, type LessonStatus } from "@/lib/types";
import Reveal from "@/components/Reveal";
import ClassTabs from "./ClassTabs";

export const metadata = { title: "Мой класс" };

type L = { id: string; starts_at: string; status: LessonStatus; kind: string; points: number; max_points: number; report: string | null; mistakes: { wrong: string; right: string; note?: string }[]; student_rating: number | null; content: { title: string; subtitle: string | null } | null };

export default async function Page() {
  const { supabase, user, profile } = await getSession();
  const tz = profile.timezone || "Asia/Almaty";
  const [{ data: teacher }, { data: lessons }, { data: course }, { data: rating }] = await Promise.all([
    profile.teacher_id ? supabase.from("profiles").select("id, full_name, specialization, bio").eq("id", profile.teacher_id).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from("lessons").select("id, starts_at, status, kind, points, max_points, report, mistakes, student_rating, content:lesson_content(title, subtitle)").eq("student_id", user.id).order("starts_at", { ascending: false }).limit(100),
    profile.course_id ? supabase.from("courses").select("title, level, units(idx, title, lesson_content(id, idx, title, subtitle))").eq("id", profile.course_id).maybeSingle() : Promise.resolve({ data: null }),
    profile.teacher_id ? supabase.from("lessons").select("student_rating").eq("teacher_id", profile.teacher_id).not("student_rating", "is", null).limit(500) : Promise.resolve({ data: [] }),
  ]);
  const all = (lessons || []) as unknown as L[];
  const upcoming = all.filter((l) => l.status === "scheduled").sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const past = all.filter((l) => l.status !== "scheduled");
  const mistakes = past.flatMap((l) => (l.mistakes || []).map((m) => ({ ...m, date: l.starts_at, lesson: l.content?.title || "Урок" })));
  const doneIds = new Set(past.filter((l) => l.status === "done").map((l) => l.content?.title));
  const avg = rating && rating.length ? (rating.reduce((a: number, r: { student_rating: number }) => a + r.student_rating, 0) / rating.length).toFixed(1) : null;
  type U = { idx: number; title: string; lesson_content: { id: string; idx: number; title: string; subtitle: string | null }[] };
  const units = (((course as { units: U[] } | null)?.units) || []).sort((a, b) => a.idx - b.idx);

  const lessonsTab = (
    <div className="space-y-6">
      {upcoming.length > 0 && (
        <div>
          <p className="eyebrow mb-3">Впереди · {upcoming.length}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {upcoming.slice(0, 6).map((l) => (
              <Link key={l.id} href={`/class/${l.id}`} className="group flex items-center gap-4 rounded-2xl border border-line bg-white p-4 transition hover:border-ink/25">
                <span className="w-16 flex-none text-center">
                  <b className="block text-[22px] leading-none tabular-nums">{fmtTime(l.starts_at, tz)}</b>
                  <span className="text-[12px] capitalize text-mute">{relDay(l.starts_at, tz)}</span>
                </span>
                <span className="min-w-0 flex-1 border-l border-line pl-4">
                  <b className="block truncate">{l.content?.title || "Урок"}</b>
                  <span className="block truncate text-[13px] text-mute">{l.content?.subtitle}{l.kind === "profile" ? " · профиль" : ""}</span>
                </span>
                <ArrowRight className="h-4 w-4 text-mute transition group-hover:translate-x-0.5" />
              </Link>
            ))}
          </div>
        </div>
      )}
      <div>
        <p className="eyebrow mb-3">Пройденные уроки · {past.length}</p>
        {past.length === 0 ? (
          <p className="rounded-2xl bg-paper p-6 text-mute">Здесь появятся пройденные уроки с материалами, отчётом преподавателя, оценкой и ошибками.</p>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
            {past.map((l) => {
              const g = l.status === "done" && l.max_points ? gradeOf(l.points, l.max_points) : null;
              return (
                <li key={l.id}>
                  <Link href={`/lessons/${l.id}`} className="flex flex-wrap items-center gap-4 px-5 py-4 transition hover:bg-paper/60">
                    <span className="w-24 flex-none text-[13px] text-mute">{fmtDate(l.starts_at, tz, { month: "short" })}</span>
                    <span className="min-w-0 flex-1">
                      <b className="block truncate">{l.content?.title || "Урок"}</b>
                      <span className="block truncate text-[13px] text-mute">{l.report || STATUS_RU[l.status]}</span>
                    </span>
                    {(l.mistakes || []).length > 0 && <span className="pill !bg-coral-soft !text-coral">{l.mistakes.length} ошибок</span>}
                    {l.status === "done" && !l.student_rating && <span className="pill !bg-gold-soft !text-gold"><Star className="h-3 w-3" /> оценить</span>}
                    <span className={clsx("grid h-9 w-11 place-items-center rounded-xl text-[14px] font-bold", g ? gradeTone(g) : "bg-paper text-mute")}>{g || "—"}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );

  const mistakesTab = (
    <div>
      <p className="mb-4 text-mute">Все ошибки, которые преподаватель отметил на уроках. Перечитывайте перед следующим занятием — так они уходят быстрее всего.</p>
      {mistakes.length === 0 ? (
        <p className="rounded-2xl bg-paper p-6 text-mute">Ошибок пока нет. Они появятся после уроков.</p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
          {mistakes.map((m, i) => (
            <li key={i} className="grid gap-2 px-5 py-4 sm:grid-cols-[1fr_1fr_160px] sm:items-center">
              <s className="text-coral decoration-coral/50">{m.wrong}</s>
              <b className="text-mint">{m.right}</b>
              <span className="text-[12px] text-mute sm:text-right">{m.lesson} · {fmtDate(m.date, tz, { month: "short" })}</span>
              {m.note && <span className="text-[13px] text-mute sm:col-span-3">{m.note}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  const programTab = (
    <div>
      <p className="mb-4 text-mute">{(course as { title: string } | null)?.title || "Курс ещё не назначен"}</p>
      <div className="grid gap-4 md:grid-cols-2">
        {units.map((u) => (
          <div key={u.idx} className="rounded-2xl border border-line bg-white p-5">
            <p className="eyebrow">Unit {u.idx}</p>
            <b className="text-[17px]">{u.title}</b>
            <ol className="mt-3 space-y-2">
              {u.lesson_content.sort((a, b) => a.idx - b.idx).map((lc) => (
                <li key={lc.id} className="flex items-center gap-3 text-[14px]">
                  <span className={clsx("h-2 w-2 flex-none rounded-full", doneIds.has(lc.title) ? "bg-mint" : "bg-line")} />
                  <span className={clsx(!doneIds.has(lc.title) && "text-mute")}>{lc.title} <span className="text-mute">· {lc.subtitle}</span></span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <Reveal>
        <p className="eyebrow">Ваш класс с преподавателем</p>
        <h1 className="h-page mt-1">Мой класс</h1>
      </Reveal>
      <Reveal delay={0.05}>
        <section className="card flex flex-wrap items-center gap-5">
          {teacher ? (
            <>
              <span className="grid h-16 w-16 flex-none place-items-center rounded-2xl bg-ink text-[18px] font-bold text-white">{initials(teacher.full_name)}</span>
              <div className="min-w-0 flex-1">
                <b className="block text-[20px] tracking-tight">{teacher.full_name}</b>
                <p className="text-[14px] text-mute">{teacher.specialization || "Преподаватель английского"}{avg && <> · <Star className="mb-0.5 inline h-3.5 w-3.5 fill-gold text-gold" /> {avg}</>}</p>
                {teacher.bio && <p className="mt-1 line-clamp-2 max-w-2xl text-[14px]">{teacher.bio}</p>}
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href={`/chat?with=${teacher.id}`} className="btn-primary"><MessageCircle className="h-4 w-4" /> Написать</Link>
                <Link href="/teachers" className="btn-outline"><Repeat className="h-4 w-4" /> Сменить</Link>
              </div>
            </>
          ) : (
            <>
              <div className="flex-1">
                <b className="block text-[18px]">Преподаватель ещё не выбран</b>
                <p className="text-mute">Выберите преподавателя — посмотрите специализацию, рейтинг и свободное время.</p>
              </div>
              <Link href="/teachers" className="btn-primary">Выбрать преподавателя</Link>
            </>
          )}
        </section>
      </Reveal>
      <Reveal delay={0.1}>
        <ClassTabs tabs={[{ id: "lessons", label: "Уроки", content: lessonsTab }, { id: "mistakes", label: `Банк ошибок${mistakes.length ? ` · ${mistakes.length}` : ""}`, content: mistakesTab }, { id: "program", label: "Программа", content: programTab }]} />
      </Reveal>
    </div>
  );
}
