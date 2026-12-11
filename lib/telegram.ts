const TOKEN = () => process.env.TELEGRAM_BOT_TOKEN;

export const telegramEnabled = () => !!TOKEN();

export async function tg(method: string, body: Record<string, unknown>) {
  const res = await fetch(`https://api.telegram.org/bot${TOKEN()}/${method}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  return res.json().catch(() => null);
}

export function sendMessage(chatId: number, text: string, link?: string | null) {
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
  return tg("sendMessage", {
    chat_id: chatId,
    text,
    parse_mode: "HTML",
    disable_web_page_preview: true,
    ...(link && site ? { reply_markup: { inline_keyboard: [[{ text: "Открыть в TIS", url: site + link }]] } } : {}),
  });
}

export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
