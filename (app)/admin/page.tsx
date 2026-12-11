import Link from "next/link";
import { requireRole } from "@/lib/session";
import { fmtDate, money } from "@/lib/format";
import Reveal from "@/components/Reveal";

export const metadata = { title: "Админка" };

export default async function Page() {
  const { supabase, profile } = await requireRole(["admin"]);
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();
  const [{ count: students }, { count: teachers }, { count: scheduled }, { data: paid }, { count: pending }, { count: doneMonth }, { data: recent }] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "student"),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "teacher"),
    supabase.from("lessons").select("id", { count: "exact", head: true }).eq("status", "scheduled"),
    supabase.from("orders").select("amount, currency").eq("status", "paid").gte("paid_at", monthStart),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("lessons").select("id", { count: "exact", head: true }).eq("status", "done").gte("starts_at", monthStart),
    supabase.from("profiles").select("id, full_name, email, created_at, role, onboarded").order("created_at", { ascending: false }).limit(8),
  ]);
  const revenue = (paid || []).reduce((a, o) => a + o.amount, 0);
  const cards = [
    { l: "Выручка за месяц", v: money(revenue, paid?.[0]?.currency || "RUB"), href: "/admin/orders" },
    { l: "Ждут оплаты", v: pending || 0, href: "/admin/orders" },
    { l: "Уроков проведено за месяц", v: doneMonth || 0 },
    { l: "Уроков запланировано", v: scheduled || 0 },
    { l: "Учеников", v: students || 0, href: "/admin/users" },
    { l: "Преподавателей", v: teachers || 0, href: "/admin/users" },
  ];
  return (
    <div className="space-y-6">
      <h1 className="h-page">Школа сегодня</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c, i) => (
          <Reveal key={c.l} delay={i * 0.04}>
            {c.href ? (
              <Link href={c.href} className="card block transition hover:-translate-y-0.5"><p className="text-mute">{c.l}</p><p className="mt-2 text-[38px] numeral tabular-nums">{c.v}</p></Link>
            ) : (
              <div className="card"><p className="text-mute">{c.l}</p><p className="mt-2 text-[38px] numeral tabular-nums">{c.v}</p></div>
            )}
          </Reveal>
        ))}
      </div>
      <section className="card">
        <h2 className="h-card">Новые регистрации</h2>
        <ul className="mt-3 divide-y divide-line">
          {(recent || []).map((u) => (
            <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <span><b>{u.full_name || "Без имени"}</b> <span className="text-mute">· {u.email}</span></span>
              <span className="text-sm text-mute">{fmtDate(u.created_at, profile.timezone)} · {u.role === "student" ? (u.onboarded ? "ученик" : "не прошёл анкету") : u.role}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
