import { NextResponse } from "next/server";
import { tg, telegramEnabled } from "@/lib/telegram";

// Однократная настройка вебхука: откройте /api/telegram/setup?secret=CRON_SECRET
export async function GET(req: Request) {
  const url = new URL(req.url);
  if (!telegramEnabled() || !process.env.CRON_SECRET || url.searchParams.get("secret") !== process.env.CRON_SECRET) return NextResponse.json({ ok: false }, { status: 401 });
  const site = (process.env.NEXT_PUBLIC_SITE_URL || url.origin).replace(/\/$/, "");
  const r = await tg("setWebhook", { url: `${site}/api/telegram/webhook`, secret_token: process.env.TELEGRAM_WEBHOOK_SECRET || undefined, allowed_updates: ["message"] });
  await tg("setMyCommands", { commands: [{ command: "schedule", description: "Ближайшие уроки" }] });
  return NextResponse.json(r);
}
