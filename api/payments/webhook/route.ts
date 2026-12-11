import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPayment, yookassaEnabled } from "@/lib/yookassa";

// Вебхук ЮKassa: в личном кабинете ЮKassa укажите https://ВАШ_ДОМЕН/api/payments/webhook (событие payment.succeeded)
export async function POST(req: Request) {
  if (!yookassaEnabled()) return NextResponse.json({ ok: false }, { status: 404 });
  const body = (await req.json().catch(() => null)) as { event?: string; object?: { id?: string } } | null;
  const id = body?.object?.id;
  if (!id) return NextResponse.json({ ok: false }, { status: 400 });
  // не доверяем телу запроса — перепроверяем платёж напрямую в ЮKassa
  const p = await getPayment(id);
  if (!p || p.status !== "succeeded" || !p.paid || !p.metadata?.order_id) return NextResponse.json({ ok: true });
  const db = createAdminClient();
  const { data: o } = await db.from("orders").select("*").eq("id", p.metadata.order_id).maybeSingle();
  if (!o || o.status === "paid") return NextResponse.json({ ok: true });
  if (Number(p.amount.value) < o.amount || p.amount.currency !== o.currency) return NextResponse.json({ ok: false }, { status: 400 });
  const { data: upd } = await db.from("orders").update({ status: "paid", paid_at: new Date().toISOString() }).eq("id", o.id).eq("status", "pending").select("id");
  if (upd && upd.length) {
    await db.from("ledger").insert({ student_id: o.student_id, delta: o.lessons, reason: `Оплата пакета: ${o.lessons} уроков`, order_id: o.id });
  }
  return NextResponse.json({ ok: true });
}
