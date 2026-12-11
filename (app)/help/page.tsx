import Link from "next/link";
import { CalendarClock, CreditCard, MessageCircle, MonitorPlay, Send, ShieldCheck } from "lucide-react";
import { getSession } from "@/lib/session";

export const metadata = { title: "Помощь" };

const FAQ: { icon: typeof CalendarClock; t: string; items: [string, string][] }[] = [
  { icon: CalendarClock, t: "Расписание", items: [
    ["Как записаться на урок?", "Раздел «Расписание» → выберите преподавателя, день и время. Можно сразу записаться на несколько недель вперёд — тогда урок будет каждую неделю в то же время."],
    ["Как перенести или отменить урок?", "В «Расписании» у урока есть кнопки «Перенести» и «Отменить». Если до урока больше 8 часов — бесплатно. Позже — урок списывается."],
    ["Можно ли сменить преподавателя?", "Да, в любой момент: «Мой класс» → «Сменить». История уроков и оценки сохраняются."],
  ] },
  { icon: MonitorPlay, t: "Уроки", items: [
    ["Как войти на урок?", "За 15 минут до начала на главной появится кнопка «Войти в класс». Видео и учебник откроются в браузере — ничего устанавливать не нужно."],
    ["Что если пропадёт связь?", "Обновите страницу — ответы в учебнике сохраняются автоматически. Если видео не подключается, нажмите «Открыть в новой вкладке» или напишите преподавателю в чат урока."],
    ["Как проверить камеру заранее?", "Откройте «Проверка камеры» с главной — тест займёт 30 секунд."],
  ] },
  { icon: CreditCard, t: "Оплата", items: [
    ["Сгорают ли уроки?", "Нет. Купленные уроки остаются на балансе, пока вы их не используете."],
    ["Как вернуть деньги?", "Напишите в поддержку: вернём стоимость неиспользованных уроков по цене вашего пакета."],
    ["Есть ли скидки?", "Пакеты больше — дешевле за урок. Плюс промокоды и программа «Приведи друга»: по уроку в подарок вам и другу."],
  ] },
  { icon: ShieldCheck, t: "Аккаунт", items: [
    ["Как подключить родителя?", "«Профиль и настройки» → код для родителя. Родитель регистрируется как «Я родитель» и вводит код — он увидит расписание, оценки и отчёты."],
    ["Как получать напоминания в Telegram?", "«Профиль и настройки» → «Подключить Telegram». Бот пришлёт напоминания об уроках, домашке и сообщениях."],
    ["Как установить платформу как приложение?", "На iPhone: Safari → «Поделиться» → «На экран Домой». На Android: Chrome → меню → «Установить приложение»."],
  ] },
];

export default async function Page() {
  const { supabase } = await getSession();
  const { data: admin } = await supabase.from("profiles").select("id").eq("role", "admin").order("created_at").limit(1).maybeSingle();
  return (
    <div className="space-y-8">
      <div className="card-dark flex flex-wrap items-center justify-between gap-6">
        <div className="max-w-xl">
          <h1 className="text-[34px] numeral leading-tight">Чем помочь?</h1>
          <p className="mt-2 text-white/60">Ответы на частые вопросы — ниже. Не нашли ответ? Напишите нам, отвечаем в течение рабочего дня.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {admin && <Link href={`/chat?with=${admin.id}`} className="btn-sun"><MessageCircle className="h-4 w-4" /> Написать в поддержку</Link>}
          <Link href="/profile#telegram" className="btn bg-white/10 text-white hover:bg-white/15"><Send className="h-4 w-4" /> Telegram</Link>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {FAQ.map((g) => (
          <section key={g.t} className="card">
            <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-paper"><g.icon className="h-5 w-5" /></span><h2 className="h-card">{g.t}</h2></div>
            <div className="mt-3 divide-y divide-line">
              {g.items.map(([q, a]) => (
                <details key={q} className="group py-3.5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[15px] font-semibold">{q}<span className="text-xl text-mute transition group-open:rotate-45">+</span></summary>
                  <p className="mt-2 text-[14px] leading-relaxed text-ink/75">{a}</p>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
