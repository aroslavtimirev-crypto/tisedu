import { requireRole } from "@/lib/session";
import { fmtDate, money } from "@/lib/format";
import OrderButtons from "./OrderButtons";

export const metadata = { title: "Оплаты" };

export default async function Page() {
  const { supabase, profile } = await requireRole(["admin"]);
  const { data } = await supabase.from("orders").select("*, student:profiles!orders_student_id_fkey(full_name, email, phone)").order("created_at", { ascending: false }).limit(200);
  const tz = profile.timezone;
  const pending = (data || []).filter((o) => o.status === "pending");
  const rest = (data || []).filter((o) => o.status !== "pending");
  return (
    <div className="space-y-6">
      <h1 className="h-page">Оплаты</h1>
      <p className="text-mute">Оплаты через ЮKassa подтверждаются автоматически. Здесь — заявки, оплаченные вручную (перевод, Kaspi, наличные): подтвердите, и уроки сразу появятся у ученика.</p>
      <section className="card">
        <h2 className="h-card">Ждут подтверждения · {pending.length}</h2>
        {pending.length === 0 && <p className="mt-2 text-mute">Нет заявок.</p>}
        <ul className="mt-2 divide-y divide-line">
          {pending.map((o) => (
            <li key={o.id} className="flex flex-wrap items-center gap-3 py-4">
              <div className="min-w-0 flex-1">
                <b>{o.student?.full_name}</b> <span className="text-mute">· {o.student?.email}{o.student?.phone ? ` · ${o.student.phone}` : ""}</span>
                <p className="text-sm text-mute">{fmtDate(o.created_at, tz)} · {o.lessons} уроков</p>
              </div>
              <b className="tabular-nums">{money(o.amount, o.currency)}</b>
              <OrderButtons id={o.id} />
            </li>
          ))}
        </ul>
      </section>
      <section className="card">
        <h2 className="h-card">История</h2>
        <ul className="mt-2 divide-y divide-line">
          {rest.map((o) => (
            <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
              <span>{fmtDate(o.created_at, tz)} · <b>{o.student?.full_name}</b> · {o.lessons} уроков</span>
              <span className="flex items-center gap-3"><b className="tabular-nums">{money(o.amount, o.currency)}</b><span className={`pill ${o.status === "paid" ? "!bg-mint-soft !text-mint" : "!bg-paper !text-mute"}`}>{o.status === "paid" ? "оплачен" : "отменён"}</span></span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
