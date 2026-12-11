import Link from "next/link";
import clsx from "clsx";
import { getSession } from "@/lib/session";
import { fmtDate, plural } from "@/lib/format";
import { SCALE, gpa, gpaOf, gradeOf, gradeTone, percent } from "@/lib/grades";
import Reveal from "@/components/Reveal";

export const metadata = { title: "Оценки" };

type Row = { id: string; date: string; title: string; type: "Урок" | "Домашка"; pts: number; max: number; letter: string | null; href: string; teacher: boolean; comment?: string | null };

export default async function Page() {
  const { supabase, user, profile } = await getSession();
  const tz = profile.timezone;
  const [{ data: lessons }, { data: hw }] = await Promise.all([
    supabase.from("lessons").select("id, starts_at, points, max_points, content:lesson_content(title)").eq("student_id", user.id).eq("status", "done").order("starts_at", { ascending: false }),
    supabase.from("homework").select("id, title, points, max_points, grade, teacher_comment, completed_at, status").eq("student_id", user.id).eq("status", "done").order("completed_at", { ascending: false }),
  ]);
  const rows: Row[] = [
    ...((lessons || []) as unknown as { id: string; starts_at: string; points: number; max_points: number; content: { title: string } | null }[])
      .filter((l) => l.max_points > 0)
      .map((l) => ({ id: l.id, date: l.starts_at, title: l.content?.title || "Урок", type: "Урок" as const, pts: l.points, max: l.max_points, letter: gradeOf(l.points, l.max_points), href: `/lessons/${l.id}`, teacher: false })),
    ...(hw || []).map((h) => ({ id: h.id, date: h.completed_at!, title: h.title, type: "Домашка" as const, pts: h.points, max: h.max_points, letter: gradeOf(h.points, h.max_points, h.grade), href: `/homework/${h.id}`, teacher: !!h.grade, comment: h.teacher_comment })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  const letters = rows.map((r) => r.letter);
  const total = gpa(letters);
  const recent = gpa(rows.slice(0, 5).map((r) => r.letter));
  const prev = gpa(rows.slice(5, 10).map((r) => r.letter));
  const dist = SCALE.map((s) => s.letter[0]).filter((v, i, a) => a.indexOf(v) === i).map((L) => ({ L, n: letters.filter((x) => x && x[0] === L).length }));
  const maxN = Math.max(1, ...dist.map((d) => d.n));
  const avgPct = rows.length ? Math.round(rows.reduce((a, r) => a + (percent(r.pts, r.max) ?? 0), 0) / rows.length) : null;

  return (
    <div className="space-y-6">
      <Reveal>
        <p className="eyebrow">Американская шкала: A — F, GPA 4.0</p>
        <h1 className="h-page mt-1">Оценки</h1>
      </Reveal>

      <div className="grid gap-6 lg:grid-cols-12">
        <Reveal delay={0.05} className="lg:col-span-5">
          <section className="card-dark h-full">
            <p className="text-[13px] font-semibold text-white/50">Средний балл (GPA)</p>
            <p className="mt-3 text-[72px] numeral leading-none tabular-nums">{total === null ? "—" : total.toFixed(2)}</p>
            <p className="mt-1 text-white/50">из 4.00 · {rows.length} {plural(rows.length, "оценка", "оценки", "оценок")}</p>
            <div className="mt-8 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white/[.06] p-4">
                <p className="text-[12px] text-white/50">Последние 5 работ</p>
                <p className="text-[24px] font-bold tabular-nums">{recent === null ? "—" : recent.toFixed(2)}</p>
                {recent !== null && prev !== null && <p className={clsx("text-[12px] font-semibold", recent >= prev ? "text-mint" : "text-coral")}>{recent >= prev ? "▲" : "▼"} {Math.abs(recent - prev).toFixed(2)} к предыдущим</p>}
              </div>
              <div className="rounded-2xl bg-white/[.06] p-4">
                <p className="text-[12px] text-white/50">Верных ответов</p>
                <p className="text-[24px] font-bold tabular-nums">{avgPct === null ? "—" : `${avgPct}%`}</p>
              </div>
            </div>
          </section>
        </Reveal>
        <Reveal delay={0.1} className="lg:col-span-7">
          <section className="card h-full">
            <h2 className="h-card">Распределение оценок</h2>
            <div className="mt-6 flex h-40 items-end gap-4">
              {dist.map((d) => (
                <div key={d.L} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                  <span className="text-[13px] font-semibold tabular-nums">{d.n || ""}</span>
                  <div className={clsx("w-full rounded-t-xl", gradeTone(d.L).split(" ")[0])} style={{ height: `${Math.max(4, (d.n / maxN) * 100)}%` }} />
                  <span className="text-[15px] font-bold">{d.L}</span>
                </div>
              ))}
            </div>
            <p className="mt-4 text-[13px] text-mute">Оценка ставится автоматически по доле верных ответов. За письменные и устные задания букву ставит преподаватель.</p>
          </section>
        </Reveal>
      </div>

      <Reveal delay={0.15}>
        <section className="card !p-0">
          <div className="flex items-center justify-between px-6 py-5">
            <h2 className="h-card">Журнал</h2>
          </div>
          {rows.length === 0 ? (
            <p className="px-6 pb-6 text-mute">Оценки появятся после первого урока и первой домашки.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-[14px]">
                <thead className="border-y border-line bg-paper/60 text-[12px] uppercase tracking-wider text-mute">
                  <tr><th className="px-6 py-3 font-semibold">Дата</th><th className="px-3 py-3 font-semibold">Работа</th><th className="px-3 py-3 font-semibold">Тип</th><th className="px-3 py-3 text-right font-semibold">Баллы</th><th className="px-3 py-3 text-right font-semibold">%</th><th className="px-6 py-3 text-right font-semibold">Оценка</th></tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map((r) => (
                    <tr key={r.type + r.id} className="transition hover:bg-paper/50">
                      <td className="whitespace-nowrap px-6 py-3.5 text-mute">{fmtDate(r.date, tz, { month: "short" })}</td>
                      <td className="px-3 py-3.5"><Link href={r.href} className="font-semibold hover:underline">{r.title}</Link>{r.comment && <p className="text-[12px] text-mute">«{r.comment}»</p>}</td>
                      <td className="px-3 py-3.5 text-mute">{r.type}{r.teacher && " · учитель"}</td>
                      <td className="px-3 py-3.5 text-right tabular-nums">{r.max ? `${r.pts}/${r.max}` : "—"}</td>
                      <td className="px-3 py-3.5 text-right tabular-nums">{percent(r.pts, r.max) ?? "—"}</td>
                      <td className="px-6 py-3.5 text-right"><span className={clsx("inline-grid h-8 min-w-[44px] place-items-center rounded-lg px-2 font-bold", gradeTone(r.letter))}>{r.letter || "—"}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </Reveal>

      <Reveal delay={0.2}>
        <details className="card">
          <summary className="cursor-pointer text-[15px] font-semibold">Как считаются оценки</summary>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
            {SCALE.map((s) => (
              <div key={s.letter} className="rounded-xl bg-paper px-3 py-2.5 text-[13px]">
                <b className={clsx("mr-1 inline-block min-w-[28px] rounded-md px-1.5 text-center", gradeTone(s.letter))}>{s.letter}</b>
                <span className="tabular-nums text-mute">{s.min}%+ · {gpaOf(s.letter).toFixed(1)}</span>
              </div>
            ))}
          </div>
        </details>
      </Reveal>
    </div>
  );
}
