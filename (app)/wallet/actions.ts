"use server";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createPayment, yookassaEnabled } from "@/lib/yookassa";

export async function checkPromo(code: string) {
  const supabase = createClient();
  const { data } = await supabase.rpc("check_promo", { p_code: code });
  return { percent: (data as number | null) || 0 };
}

export async function buyPackage(packageId: string, promo = "", studentId?: string): Promise<{ error?: string; redirect?: string; manual?: string }> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Войдите в аккаунт" };
  const { data, error } = await supabase.rpc("create_order", { p_package: packageId, p_promo: promo || null, p_student: studentId || null });
  if (error || !data) return { error: error?.message || "Не удалось создать заказ" };
  const o = data as { id: string; amount: number; currency: string; lessons: number; title: string };
  revalidatePath("/wallet");
  if (yookassaEnabled()) {
    const h = headers();
    const site = process.env.NEXT_PUBLIC_SITE_URL || `${h.get("x-forwarded-proto") || "https"}://${h.get("host")}`;
    try {
      const p = await createPayment({ orderId: o.id, amount: o.amount, currency: o.currency, description: `TIS: пакет «${o.title}», ${o.lessons} уроков`, returnUrl: `${site}/${studentId ? "parent" : "wallet"}?paid=${o.id}`, email: user.email });
      if (p.confirmation?.confirmation_url) return { redirect: p.confirmation.confirmation_url };
    } catch {
      return { error: "Платёжная система временно недоступна. Попробуйте позже." };
    }
  }
  return { manual: process.env.MANUAL_PAYMENT_NOTE || "Заявка на оплату создана. Менеджер школы свяжется с вами и пришлёт реквизиты; уроки появятся на балансе сразу после оплаты." };
}
