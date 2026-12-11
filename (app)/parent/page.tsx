import Link from "next/link";
import clsx from "clsx";
import { MessageCircle } from "lucide-react";
import { requireRole } from "@/lib/session";
import { fmtDate, fmtTime, initials, plural, relDay } from "@/lib/format";
import { gpa, gradeOf, gradeTone } from "@/lib/grades";
import Reveal from "@/components/Reveal";
import LinkChild from "./LinkChild";
import WalletPackages from "../wallet/WalletPackages";

export const metadata = { title: "Мои дети" };

export default async function Page({ searchParams }: { searchParams: { paid?: string } }) {
  const { supabase, user, profile } = await requireRole(["parent", "admin"]);
  const tz = profile.timezone || "Asia/Almaty";
  const { data: links } = await supabase.from("parent_links").select("student_id").eq("parent_id", user.id);
  const ids = (links || []).map((l) => l.student_id);
  const [{ data: kids }, { data: lessons }, { data: hw }, { data: ledger }, { data: packages }] = ids.length
    ? await Promise.all([
        supabase.from("profiles").select("id, full_name, level, streak, points, teacher_id, teacher:profiles!profiles_teacher_id_fkey(id, full_name)").in("id", ids),
        supabase.from("lessons").select("id, student_id, starts_at, status, report, points, max_points, content:lesson_content(title)").in("student_id", ids).order("starts_at", { ascending: false }).limit(200),
        supabase.from("homework").select("student_id, status, points, max_points, grade, due_at").in("student_id", ids),
        supabase.from("ledger").select("student_id, delta").in("student_id", ids),
        supabase.from("packages").select("*").eq("active", true).order("sort"),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }, { data: [] }, { data: [] }];
  type K = { id: string; full_name: string; level: string | null; streak: number; points: number; teacher: { id: string; full_name: string } | null };
  type L = { id: string; student_id: string; starts_at: string; status: string; report: string | null; points: number; max_points: number; content: { title: string } | null };
  return (
    <div className="space-y-8">
      <Reveal>
        <p className="eyebrow">Кабинет родителя</p>
        <h1 className="h-page mt-1">Здравствуйте, <span className="font-serif text-[1.1em] font-medium italic tracking-normal">{profile.full_name.split(" ")[0]}</span></h1>
      </Reveal>
      {searchParams.paid && <div className="rounded-2xl bg-mint-soft p-4 font-semibold text-mint">Спасибо! Уроки появятся на балансе ребёнка сразу после подтверждения оплаты.</div>}
      {((kids || []) as unknown as K[]).map((k) => {
        const ls = ((lessons || []) as unknown as L[]).filter((l) => l.student_id === k.id);
        const next = ls.filter((l) => l.status === "scheduled").sort((a, b) => a.starts_at.localeCompare(b.starts_at))[0];
        const done = ls.filter((l) => l.status === "done");
        const missed = ls.filter((l) => l.status === "missed").length;
        const h = (hw || []).filter((x) => x.student_id === k.id);
        const letters = [...h.filter((x) => x.status === "done").map((x) => gradeOf(x.points, x.max_points, x.grade)), ...done.filter((l) => l.max_points).map((l) => gradeOf(l.points, l.max_points))];
        const g = gpa(letters);
        const bal = (ledger || []).filter((x) => x.student_id === k.id).reduce((a, x) => a + x.delta, 0) - ls.filter((l) => l.status === "scheduled").length;
        const pending = h.filter((x) => x.status === "assigned").length;
        return (
          <section key={k.id} className="space-y-4">
            <div className="flex flex-wrap items-center gap-4">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-ink text-[16px] font-bold text-white">{initials(k.full_name)}</span>
              <div className="flex-1"><b className="block text-[22px] tracking-tight">{k.full_name}</b><span className="text-[14px] text-mute">Уровень {k.level || "—"} · преподаватель {k.teacher?.full_name || "не выбран"}</span></div>
              {k.teacher && <Link href={`/chat?with=${k.teacher.id}`} className="btn-outline"><MessageCircle className="h-4 w-4" /> Написать преподавателю</Link>}
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="card"><p className="eyebrow">Следующий урок</p><p className="mt-2 text-[22px] font-bold capitalize">{next ? `${relDay(next.starts_at, tz)}, ${fmtTime(next.starts_at, tz)}` : "—"}</p></div>
              <div className="card"><p className="eyebrow">GPA</p><p className="mt-2 text-[22px] font-bold tabular-nums">{g === null ? "—" : g.toFixed(2)} <span className="text-[14px] font-medium text-mute">/ 4.00</span></p></div>
              <div className="card"><p className="eyebrow">Посещаемость</p><p className="mt-2 text-[22px] font-bold tabular-nums">{done.length} <span className="text-[14px] font-medium text-mute">проведено · {missed} пропусков</span></p></div>
              <div className={clsx("card", bal <= 1 && "!border-coral/30 !bg-coral-soft")}><p className="eyebrow">Баланс</p><p className="mt-2 text-[22px] font-bold tabular-nums">{bal} <span className="text-[14px] font-medium text-mute">{plural(bal, "урок", "урока", "уроков")}</span></p></div>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="card">
                <h3 className="h-card">Отчёты преподавателя</h3>
                <ul className="mt-3 divide-y divide-line">
                  {done.filter((l) => l.report).slice(0, 4).map((l) => (
                    <li key={l.id} className="py-3">
                      <div className="flex items-center justify-between gap-2"><span className="text-[13px] text-mute">{fmtDate(l.starts_at, tz)} · {l.content?.title}</span>{l.max_points > 0 && <span className={clsx("rounded-lg px-2 py-0.5 text-[12px] font-bold", gradeTone(gradeOf(l.points, l.max_points)))}>{gradeOf(l.points, l.max_points)}</span>}</div>
                      <p className="mt-1 text-[14px]">{l.report}</p>
                    </li>
                  ))}
                  {!done.some((l) => l.report) && <li className="py-3 text-mute">Отчёты появятся после уроков.</li>}
                </ul>
                {pending > 0 && <p className="mt-3 rounded-xl bg-gold-soft px-3 py-2 text-[13px] font-semibold">Не сдано домашних заданий: {pending}</p>}
              </div>
              <WalletPackages packages={(packages || []).map((p) => ({ id: p.id, title: p.title, lessons: p.lessons, price: p.price, currency: p.currency, badge: p.badge }))} studentId={k.id} />
            </div>
          </section>
        );
      })}
      <LinkChild />
    </div>
  );
}
