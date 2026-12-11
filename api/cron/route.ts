import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { esc, sendMessage, telegramEnabled } from "@/lib/telegram";

// Запускайте каждые 5–10 минут (cron-job.org, Netlify Scheduled Functions или Vercel Cron):
//   GET /api/cron?secret=CRON_SECRET
// 1) создаёт напоминания об уроках за 24 часа и за 1 час, 2) отправляет новые уведомления в Telegram
export async function GET(req: Request) {
  const url = new URL(req.url);
  const auth = req.headers.get("authorization");
  if (!process.env.CRON_SECRET || (url.searchParams.get("secret") !== process.env.CRON_SECRET && auth !== `Bearer ${process.env.CRON_SECRET}`)) return NextResponse.json({ ok: false }, { status: 401 });
  const db = createAdminClient();
  const now = Date.now();
  let reminders = 0;
  for (const [flag, hours, label] of [["reminded_24", 24, "завтра"], ["reminded_1", 1, "через час"]] as const) {
    const { data: ls } = await db
      .from("lessons")
      .select("id, student_id, teacher_id, starts_at, content:lesson_content(title)")
      .eq("status", "scheduled")
      .eq(flag, false)
      .gte("starts_at", new Date(now).toISOString())
      .lte("starts_at", new Date(now + hours * 36e5).toISOString());
    for (const l of ls || []) {
      const title = (l.content as unknown as { title: string } | null)?.title || "Урок";
      await db.from("notifications").insert([
        { user_id: l.student_id, kind: "reminder", title: `Урок ${label}`, body: title, link: `/class/${l.id}` },
        ...(hours === 1 ? [{ user_id: l.teacher_id, kind: "reminder", title: "Урок через час", body: title, link: `/class/${l.id}` }] : []),
      ]);
      await db.from("lessons").update({ [flag]: true, ...(flag === "reminded_1" ? { reminded_24: true } : {}) }).eq("id", l.id);
      reminders++;
    }
  }
  let sent = 0;
  if (telegramEnabled()) {
    const { data: ns } = await db.from("notifications").select("id, user_id, title, body, link").eq("sent_tg", false).gte("created_at", new Date(now - 2 * 864e5).toISOString()).order("created_at").limit(200);
    const ids = Array.from(new Set((ns || []).map((n) => n.user_id)));
    const { data: users } = ids.length ? await db.from("profiles").select("id, telegram_chat_id").in("id", ids).not("telegram_chat_id", "is", null) : { data: [] };
    const chat = new Map((users || []).map((u) => [u.id, u.telegram_chat_id as number]));
    for (const n of ns || []) {
      const c = chat.get(n.user_id);
      if (c) {
        await sendMessage(c, `<b>${esc(n.title)}</b>${n.body ? `\n${esc(n.body)}` : ""}`, n.link);
        sent++;
      }
    }
    if (ns?.length) await db.from("notifications").update({ sent_tg: true }).in("id", ns.map((n) => n.id));
  }
  return NextResponse.json({ ok: true, reminders, sent });
}
