import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { esc, sendMessage, telegramEnabled } from "@/lib/telegram";

// Telegram-бот: привязка аккаунта (/start КОД) и команды /schedule, /help
export async function POST(req: Request) {
  if (!telegramEnabled()) return NextResponse.json({ ok: false }, { status: 404 });
  if (process.env.TELEGRAM_WEBHOOK_SECRET && req.headers.get("x-telegram-bot-api-secret-token") !== process.env.TELEGRAM_WEBHOOK_SECRET) return NextResponse.json({ ok: false }, { status: 401 });
  const u = (await req.json().catch(() => null)) as { message?: { chat: { id: number }; text?: string } } | null;
  const chat = u?.message?.chat.id;
  const text = (u?.message?.text || "").trim();
  if (!chat) return NextResponse.json({ ok: true });
  const db = createAdminClient();

  if (text.startsWith("/start")) {
    const code = text.split(/\s+/)[1];
    if (!code) {
      await sendMessage(chat, "Здравствуйте! Это бот школы TIS.\n\nЧтобы получать напоминания, откройте «Профиль и настройки» в личном кабинете и нажмите «Подключить Telegram».");
      return NextResponse.json({ ok: true });
    }
    const { data: p } = await db.from("profiles").select("id, full_name").eq("telegram_code", code).maybeSingle();
    if (!p) {
      await sendMessage(chat, "Ссылка устарела. Нажмите «Подключить Telegram» в профиле ещё раз.");
      return NextResponse.json({ ok: true });
    }
    await db.from("profiles").update({ telegram_chat_id: null }).eq("telegram_chat_id", chat);
    await db.from("profiles").update({ telegram_chat_id: chat }).eq("id", p.id);
    await sendMessage(chat, `Готово, ${esc(p.full_name.split(" ")[0] || "")}! 🎉\n\nБуду присылать напоминания об уроках, новую домашку, отчёты и сообщения.\n\n/schedule — ближайшие уроки`, "/dashboard");
    return NextResponse.json({ ok: true });
  }

  const { data: me } = await db.from("profiles").select("id, role, timezone").eq("telegram_chat_id", chat).maybeSingle();
  if (!me) {
    await sendMessage(chat, "Аккаунт не подключён. Откройте «Профиль и настройки» на сайте и нажмите «Подключить Telegram».");
    return NextResponse.json({ ok: true });
  }
  if (text.startsWith("/schedule")) {
    const col = me.role === "student" ? "student_id" : "teacher_id";
    const { data: ls } = await db.from("lessons").select("starts_at, content:lesson_content(title)").eq(col, me.id).eq("status", "scheduled").gte("starts_at", new Date().toISOString()).order("starts_at").limit(5);
    const tz = me.timezone || "Asia/Almaty";
    const f = new Intl.DateTimeFormat("ru-RU", { timeZone: tz, weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
    const lines = (ls || []).map((l) => `• ${f.format(new Date(l.starts_at))} — ${esc((l.content as unknown as { title: string } | null)?.title || "Урок")}`);
    await sendMessage(chat, lines.length ? `<b>Ближайшие уроки</b>\n${lines.join("\n")}` : "Запланированных уроков нет.", "/schedule");
    return NextResponse.json({ ok: true });
  }
  await sendMessage(chat, "Команды:\n/schedule — ближайшие уроки\n\nВсё остальное — в личном кабинете.", "/dashboard");
  return NextResponse.json({ ok: true });
}
