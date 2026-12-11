const API = "https://api.yookassa.ru/v3";

export function yookassaEnabled() {
  return !!(process.env.YOOKASSA_SHOP_ID && process.env.YOOKASSA_SECRET_KEY);
}

function auth() {
  return "Basic " + Buffer.from(`${process.env.YOOKASSA_SHOP_ID}:${process.env.YOOKASSA_SECRET_KEY}`).toString("base64");
}

export async function createPayment(o: { orderId: string; amount: number; currency: string; description: string; returnUrl: string; email?: string | null }) {
  const body: Record<string, unknown> = {
    amount: { value: o.amount.toFixed(2), currency: o.currency },
    capture: true,
    confirmation: { type: "redirect", return_url: o.returnUrl },
    description: o.description.slice(0, 128),
    metadata: { order_id: o.orderId },
  };
  if (process.env.YOOKASSA_RECEIPT === "1" && o.email) {
    body.receipt = {
      customer: { email: o.email },
      items: [{ description: o.description.slice(0, 128), quantity: "1.00", amount: body.amount, vat_code: Number(process.env.YOOKASSA_VAT_CODE || 1), payment_mode: "full_prepayment", payment_subject: "service" }],
    };
  }
  const res = await fetch(`${API}/payments`, {
    method: "POST",
    headers: { Authorization: auth(), "Idempotence-Key": o.orderId, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`ЮKassa: ${res.status} ${await res.text()}`);
  return (await res.json()) as { id: string; status: string; confirmation?: { confirmation_url: string } };
}

export async function getPayment(id: string) {
  const res = await fetch(`${API}/payments/${encodeURIComponent(id)}`, { headers: { Authorization: auth() }, cache: "no-store" });
  if (!res.ok) return null;
  return (await res.json()) as { id: string; status: string; paid: boolean; amount: { value: string; currency: string }; metadata?: { order_id?: string } };
}
