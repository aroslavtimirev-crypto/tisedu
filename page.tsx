import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import Logo, { Emblem } from "@/components/Logo";
import { createClient } from "@/lib/supabase/server";
import { money } from "@/lib/format";
import Marquee from "@/components/landing/Marquee";
import FadeIn from "@/components/landing/FadeIn";
import Photo from "@/components/landing/Photo";
import { PHOTOS } from "@/lib/photos";

const USED = ["longRoom", "arch", "readingRoom", "studentLibrary", "radcliffe", "lawn"] as const;

export const revalidate = 300;

const STEPS = [
  { n: "I", t: "До урока", d: "Короткое объяснение правила и пара упражнений на понимание. Десять минут дома, в удобное время." },
  { n: "II", t: "Урок", d: "Пятьдесят минут один на один с преподавателем. Теорию с нуля не разбираем — почти всё время говорите вы." },
  { n: "III", t: "После урока", d: "Отчёт с вашими ошибками, домашнее задание с проверкой и новые слова в тренажёре интервальных повторений." },
];

const FEATURES = [
  { t: "Виртуальный класс", d: "Видеосвязь и интерактивный учебник на одной странице. Преподаватель видит ваши ответы в реальном времени." },
  { t: "Оценки A–F и GPA", d: "Американская шкала: буква за каждый урок и домашнее задание, средний балл в журнале." },
  { t: "Домашние задания", d: "Тесты проверяются сразу, эссе и голосовые ответы — преподавателем, с комментарием." },
  { t: "Тренажёр слов", d: "Перевод, написание, восприятие на слух и произношение с распознаванием речи." },
  { t: "Практика с ИИ", d: "Разговор голосом в любое время и проверка эссе по критериям IELTS." },
  { t: "Прогресс и банк ошибок", d: "Путь по уровням, достижения, сертификат и все ошибки с уроков в одном месте." },
];

const PROGRAMS = [
  { t: "Английский для жизни", d: "Работа, путешествия, переезд, свободное общение", tag: "Взрослые" },
  { t: "Английский для подростков", d: "Темы, которые им интересны, и много разговора", tag: "13–17 лет" },
  { t: "Подготовка к IELTS", d: "Все части экзамена, стратегии, проверка эссе", tag: "B1+" },
  { t: "Подготовка к SAT", d: "Reading & Writing, лексика в контексте, грамматика", tag: "B2+" },
];

const FAQ = [
  ["Как проходит урок?", "Вы входите в класс из личного кабинета: видеосвязь и учебник открываются в браузере, ничего устанавливать не нужно. Урок длится 50 минут."],
  ["Есть ли пробный урок?", "Да. После регистрации и короткой анкеты пробный урок появляется на балансе — выбирайте преподавателя и время."],
  ["Что если я не смогу прийти?", "Перенесите или отмените урок в расписании не позже чем за 8 часов — он останется на балансе."],
  ["Сгорают ли уроки?", "Нет. Купленные уроки остаются на балансе, пока вы их не используете."],
  ["Могут ли родители видеть прогресс?", "Да. У родителя свой кабинет: расписание, оценки, отчёты преподавателя и оплата."],
];

const Label = ({ n, children, className = "" }: { n: string; children: React.ReactNode; className?: string }) => (
  <p className={`flex items-center gap-3 text-[11px] font-medium uppercase tracking-[.22em] text-mute ${className}`}>
    <span className="font-serif text-[15px] normal-case italic tracking-normal text-cobalt">{n}</span>
    <span className="h-px w-8 bg-ink/20" />
    {children}
  </p>
);

export default async function Home() {
  let packages: { id: string; title: string; lessons: number; price: number; currency: string; badge: string | null }[] = [];
  try {
    const supabase = createClient();
    const { data } = await supabase.from("packages").select("id,title,lessons,price,currency,badge").eq("active", true).order("sort");
    packages = data || [];
  } catch {}

  return (
    <div className="overflow-x-clip bg-paper text-ink">
      {/* ——— Шапка ——— */}
      <div className="border-b border-line">
        <div className="mx-auto flex h-9 max-w-[1320px] items-center justify-between px-5 text-[10.5px] uppercase tracking-[.22em] text-mute sm:px-10">
          <span>Онлайн-школа английского языка</span>
          <span className="hidden sm:inline">Методика «Перевёрнутый Инглиш»</span>
        </div>
      </div>
      <header className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-[72px] max-w-[1320px] items-center gap-8 px-5 sm:px-10">
          <Logo />
          <nav className="ml-auto hidden items-center gap-9 text-[13.5px] text-ink/75 lg:flex">
            {[["#method", "Методика"], ["#platform", "Платформа"], ["#programs", "Программы"], ["#prices", "Обучение"]].map(([h, l]) => (
              <a key={h} href={h} className="link-u !text-ink/75 hover:!text-cobalt">{l}</a>
            ))}
          </nav>
          <Link href="/login" className="ml-auto text-[13.5px] font-medium lg:ml-0">Войти</Link>
          <Link href="/register" className="btn-primary hidden min-h-[42px] sm:inline-flex">Записаться</Link>
        </div>
      </header>

      {/* ——— I. Обложка ——— */}
      <section className="mx-auto max-w-[1320px] px-5 pb-24 pt-14 sm:px-10 lg:pb-32 lg:pt-20">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7 lg:pt-10">
            <FadeIn><Label n="I.">Школа</Label></FadeIn>
            <FadeIn delay={0.08}>
              <h1 className="mt-8 text-[56px] leading-[.95] sm:text-[84px] xl:text-[112px]">
                Английский,<br />на котором<br />вы <span className="font-serif italic">говорите</span>
              </h1>
            </FadeIn>
            <FadeIn delay={0.16}>
              <p className="mt-12 max-w-md text-[17px] leading-[1.7] text-ink/70">
                Индивидуальные уроки, где правила остаются дома, а живое время с преподавателем отдано речи. Личный кабинет с оценками, домашними заданиями и тренажёром слов.
              </p>
              <div className="mt-10 flex flex-wrap items-center gap-8">
                <Link href="/register" className="btn-primary h-[52px] px-7">Пробный урок <ArrowRight className="h-4 w-4" /></Link>
                <a href="#method" className="link-u text-[14px]">Как устроено обучение</a>
              </div>
            </FadeIn>
          </div>
          <div className="relative lg:col-span-5">
            <Photo k="longRoom" w={1200} ratio="aspect-[4/5]" caption n="Fig. 1" eager />
            <div className="absolute -bottom-14 -left-14 hidden w-[40%] border-[10px] border-paper xl:block">
              <Photo k="arch" w={700} ratio="aspect-[3/4]" />
            </div>
          </div>
        </div>
        <FadeIn delay={0.1}>
          <dl className="mt-20 grid grid-cols-2 border-t border-ink/15 sm:grid-cols-4">
            {[["50", "минут — урок один на один"], ["80%", "урока говорите вы"], ["A–F", "американская шкала оценок"], ["9", "типов интерактивных заданий"]].map(([v, l], i) => (
              <div key={l} className={`py-7 pr-6 ${i ? "sm:border-l sm:border-ink/10 sm:pl-7" : ""}`}>
                <dt className="numeral text-[52px] leading-none text-cobalt">{v}</dt>
                <dd className="mt-3 max-w-[180px] text-[13px] leading-snug text-ink/60">{l}</dd>
              </div>
            ))}
          </dl>
        </FadeIn>
      </section>

      <Marquee />

      {/* ——— II. Манифест ——— */}
      <section className="mx-auto grid max-w-[1320px] gap-10 px-5 py-28 sm:px-10 lg:grid-cols-12 lg:py-40">
        <div className="lg:col-span-3"><FadeIn><Label n="II.">Манифест</Label></FadeIn></div>
        <FadeIn className="lg:col-span-8">
          <p className="font-serif text-[30px] leading-[1.3] text-ink sm:text-[42px]">
            <span className="float-left mr-4 mt-2 font-serif text-[104px] leading-[.8] text-cobalt sm:text-[132px]">М</span>
            ы верим, что язык выучивают не на уроке грамматики, а в разговоре. Поэтому мы <em className="text-cobalt">перевернули</em> урок: правило вы прочтёте сами за десять минут, а пятьдесят минут с преподавателем потратите на то, ради чего учите английский, — на свою речь.
          </p>
          <p className="mt-10 max-w-xl text-[11px] font-medium uppercase tracking-[.2em] text-mute">Из методики «Перевёрнутый Инглиш»</p>
        </FadeIn>
      </section>

      {/* ——— III. Метод ——— */}
      <section id="method" className="border-t border-line">
        <div className="mx-auto max-w-[1320px] px-5 py-24 sm:px-10 lg:py-32">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
            <FadeIn className="lg:col-span-6"><Label n="III.">Методика</Label><h2 className="mt-6 text-[44px] leading-[1] sm:text-[64px]">Урок в трёх <span className="font-serif italic">действиях</span></h2></FadeIn>
            <FadeIn delay={0.1} className="lg:col-span-4 lg:col-start-9"><p className="text-[15.5px] leading-[1.75] text-ink/65">Каждое занятие строится одинаково — подготовка, разговор, закрепление. Так время с преподавателем работает в полную силу.</p></FadeIn>
          </div>
          <div className="mt-16 grid border-t border-ink/15 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <FadeIn key={s.n} delay={i * 0.1} className={`group py-10 md:px-8 ${i ? "md:border-l md:border-ink/10" : "md:pl-0"}`}>
                <span className="block font-serif text-[88px] italic leading-none text-cobalt/90 transition-transform duration-700 group-hover:-translate-y-1">{s.n}</span>
                <h3 className="mt-8 font-serif text-[30px] font-medium">{s.t}</h3>
                <p className="mt-3 max-w-sm text-[15px] leading-[1.75] text-ink/65">{s.d}</p>
              </FadeIn>
            ))}
          </div>
        </div>
        <div className="mx-auto max-w-[1320px] px-5 sm:px-10">
          <Photo k="readingRoom" w={2000} ratio="aspect-[16/9] sm:aspect-[21/9]" caption n="Fig. 2" />
        </div>
      </section>

      {/* ——— IV. Платформа ——— */}
      <section id="platform" className="mx-auto max-w-[1320px] px-5 py-28 sm:px-10 lg:py-40">
        <div className="grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-28">
              <FadeIn><Label n="IV.">Платформа</Label><h2 className="mt-6 text-[44px] leading-[1] sm:text-[60px]">Всё обучение — в одном <span className="font-serif italic">кабинете</span></h2></FadeIn>
              <Photo k="studentLibrary" w={1000} ratio="aspect-[4/5]" className="mt-12 hidden lg:block" caption n="Fig. 3" />
            </div>
          </div>
          <ol className="lg:col-span-6 lg:col-start-7">
            {FEATURES.map((f, i) => (
              <FadeIn key={f.t} delay={i * 0.04}>
                <li className="group grid grid-cols-[56px_1fr] gap-4 border-t border-ink/15 py-9 transition-colors last:border-b hover:bg-white/60 sm:grid-cols-[80px_1fr]">
                  <span className="numeral pt-1 text-[22px] text-mute transition-colors group-hover:text-cobalt">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <h3 className="font-serif text-[30px] font-medium leading-tight transition-transform duration-500 group-hover:translate-x-1">{f.t}</h3>
                    <p className="mt-2 max-w-md text-[15px] leading-[1.75] text-ink/65">{f.d}</p>
                  </div>
                </li>
              </FadeIn>
            ))}
          </ol>
        </div>
      </section>

      {/* ——— V. Программы ——— */}
      <section id="programs" className="border-y border-line bg-white">
        <div className="mx-auto max-w-[1320px] px-5 py-24 sm:px-10 lg:py-32">
          <FadeIn className="flex flex-wrap items-end justify-between gap-6">
            <div><Label n="V.">Программы</Label><h2 className="mt-6 text-[44px] leading-[1] sm:text-[64px]">Под вашу <span className="font-serif italic">цель</span></h2></div>
            <p className="max-w-sm text-[15px] leading-[1.75] text-ink/60">С уровня B1 к основному курсу можно добавить профиль: английский через музыку, философию или бизнес.</p>
          </FadeIn>
          <div className="mt-14 border-t border-ink/15">
            {PROGRAMS.map((p, i) => (
              <FadeIn key={p.t} delay={i * 0.05}>
                <Link href="/register" className="group relative grid items-baseline gap-2 border-b border-ink/10 py-8 transition-colors hover:bg-paper sm:grid-cols-[90px_minmax(0,1.3fr)_minmax(0,1fr)_120px_40px] sm:px-4">
                  <span className="numeral text-[18px] text-mute">{String(i + 1).padStart(2, "0")}</span>
                  <span className="font-serif text-[32px] font-medium leading-tight transition-transform duration-500 group-hover:translate-x-2 sm:text-[40px]">{p.t}</span>
                  <span className="text-[15px] text-ink/60">{p.d}</span>
                  <span className="text-[11px] font-medium uppercase tracking-[.18em] text-cobalt">{p.tag}</span>
                  <ArrowUpRight className="hidden h-5 w-5 text-ink/30 transition-all duration-500 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-cobalt sm:block" />
                </Link>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ——— VI. Office hours и профили ——— */}
      <section className="mx-auto max-w-[1320px] px-5 py-28 sm:px-10 lg:py-40">
        <div className="grid gap-14 lg:grid-cols-12 lg:items-center">
          <Photo k="radcliffe" w={1300} ratio="aspect-[5/6]" className="lg:col-span-6" caption n="Fig. 4" />
          <div className="lg:col-span-5 lg:col-start-8">
            <FadeIn><Label n="VI.">Office hours</Label>
              <h2 className="mt-6 text-[44px] leading-[1.02] sm:text-[58px]">Открытые часы <span className="font-serif italic">основателя</span></h2>
              <p className="mt-8 text-[16px] leading-[1.8] text-ink/65">Как в британских университетах: время, когда к автору методики можно прийти с любым вопросом — разобрать трудную тему, обсудить цель, подготовку к экзамену или поступлению. Бесплатно для учеников школы.</p>
            </FadeIn>
            <FadeIn delay={0.1}>
              <div className="mt-12 border-t border-ink/15 pt-8">
                <p className="text-[11px] font-medium uppercase tracking-[.2em] text-mute">Профили с уровня B1</p>
                <ul className="mt-4 space-y-1 font-serif text-[30px] italic leading-snug">
                  {["Музыка", "Философия", "Бизнес"].map((t) => <li key={t} className="flex items-baseline gap-4"><span className="h-px w-6 bg-cobalt" />{t}</li>)}
                </ul>
              </div>
            </FadeIn>
          </div>
        </div>
      </section>

      {/* ——— VII. Родителям ——— */}
      <section className="border-t border-line">
        <div className="mx-auto grid max-w-[1320px] lg:grid-cols-2">
          <div className="flex flex-col justify-center px-5 py-24 sm:px-10 lg:py-32 lg:pr-20">
            <FadeIn><Label n="VII.">Родителям</Label>
              <h2 className="mt-6 text-[44px] leading-[1.02] sm:text-[58px]">Прогресс ребёнка — <span className="font-serif italic">прозрачно</span></h2>
              <p className="mt-8 max-w-lg text-[16px] leading-[1.8] text-ink/65">Отдельный кабинет для родителя: расписание и посещаемость, оценки по американской шкале, отчёт преподавателя после каждого урока. Оплата — прямо из кабинета.</p>
              <Link href="/register?account=parent" className="link-u mt-10 text-[15px]">Регистрация для родителей <ArrowRight className="h-4 w-4" /></Link>
            </FadeIn>
          </div>
          <Photo k="lawn" w={1400} ratio="aspect-[4/3] lg:aspect-auto lg:h-full" className="lg:min-h-[620px] [&>div]:h-full" />
        </div>
      </section>

      {/* ——— VIII. Обучение ——— */}
      {packages.length > 0 && (
        <section id="prices" className="border-t border-line bg-white">
          <div className="mx-auto max-w-[1320px] px-5 py-24 sm:px-10 lg:py-32">
            <FadeIn className="grid gap-6 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-7"><Label n="VIII.">Обучение</Label><h2 className="mt-6 text-[44px] leading-[1] sm:text-[64px]">Пакеты <span className="font-serif italic">уроков</span></h2></div>
              <p className="text-[15px] leading-[1.75] text-ink/60 lg:col-span-4 lg:col-start-9">Уроки по 50 минут и не сгорают. Кабинет, домашние задания, тренажёр, разговорные клубы и office hours — в каждом пакете.</p>
            </FadeIn>
            <div className="mt-16 grid border-t border-ink/15 md:grid-cols-3">
              {packages.map((p, i) => {
                const hi = i === 1;
                return (
                  <FadeIn key={p.id} delay={i * 0.08} className={`relative flex flex-col py-10 md:px-10 ${i ? "md:border-l md:border-ink/10" : "md:pl-0"}`}>
                    {hi && <span className="absolute left-0 top-0 h-[3px] w-full bg-cobalt md:left-10 md:w-[calc(100%-80px)]" />}
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium uppercase tracking-[.2em] text-ink/70">{p.title}</span>
                      {p.badge && <span className="font-serif text-[16px] italic text-cobalt">{p.badge}</span>}
                    </div>
                    <p className="numeral mt-10 text-[110px] leading-[.85] text-ink">{p.lessons}</p>
                    <p className="mt-2 text-[14px] text-mute">уроков по 50 минут</p>
                    <div className="mt-10 border-t border-ink/10 pt-6">
                      <p className="numeral text-[34px] leading-none">{money(p.price, p.currency)}</p>
                      <p className="mt-2 text-[13px] text-mute">{money(Math.round(p.price / p.lessons), p.currency)} за урок</p>
                    </div>
                    <Link href="/register" className={`mt-10 ${hi ? "btn-primary" : "btn-outline"}`}>Выбрать</Link>
                  </FadeIn>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ——— IX. Вопросы ——— */}
      <section className="border-t border-line">
        <div className="mx-auto grid max-w-[1320px] gap-12 px-5 py-24 sm:px-10 lg:grid-cols-12 lg:py-32">
          <FadeIn className="lg:col-span-4"><Label n="IX.">Вопросы</Label><h2 className="mt-6 text-[44px] leading-[1] sm:text-[56px]">Часто <span className="font-serif italic">спрашивают</span></h2></FadeIn>
          <div className="border-t border-ink/15 lg:col-span-7 lg:col-start-6">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group border-b border-ink/10 py-7">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 font-serif text-[25px] font-medium leading-snug transition-colors hover:text-cobalt">
                  {q}
                  <span className="relative h-4 w-4 flex-none"><span className="absolute top-1/2 h-px w-4 bg-current" /><span className="absolute left-1/2 h-4 w-px bg-current transition-transform duration-300 group-open:rotate-90 group-open:opacity-0" /></span>
                </summary>
                <p className="mt-4 max-w-2xl text-[15.5px] leading-[1.8] text-ink/65">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ——— Финал ——— */}
      <section className="border-t border-line bg-white">
        <div className="mx-auto max-w-[1320px] px-5 py-28 text-center sm:px-10 lg:py-36">
          <FadeIn><Emblem className="mx-auto w-[260px] sm:w-[320px]" /></FadeIn>
          <FadeIn delay={0.1}>
            <h2 className="mx-auto mt-14 max-w-3xl text-[44px] leading-[1.02] sm:text-[68px]">Узнайте свой уровень <span className="font-serif italic">за три минуты</span></h2>
            <p className="mx-auto mt-6 max-w-xl text-[16px] leading-[1.8] text-ink/60">Регистрация, тест уровня и личный кабинет — сразу. Пробный урок уже будет на балансе.</p>
            <Link href="/register" className="btn-primary mt-12 h-[54px] px-9">Начать обучение <ArrowRight className="h-4 w-4" /></Link>
          </FadeIn>
        </div>
      </section>

      <footer className="border-t border-line bg-stone/60">
        <div className="mx-auto grid max-w-[1320px] gap-10 px-5 py-14 sm:px-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Logo />
            <p className="mt-6 max-w-sm text-[14px] leading-[1.7] text-ink/60">Онлайн-школа английского языка по методике «Перевёрнутый Инглиш». Индивидуальные уроки, IELTS и SAT.</p>
          </div>
          <div className="text-[14px] md:col-span-3">
            <p className="eyebrow">Школа</p>
            <ul className="mt-4 space-y-2">{[["#method", "Методика"], ["#programs", "Программы"], ["#prices", "Обучение"], ["/login", "Личный кабинет"]].map(([h, l]) => <li key={h}><a href={h} className="link-u !text-ink/75">{l}</a></li>)}</ul>
          </div>
          <div className="text-[14px] md:col-span-4">
            <p className="eyebrow">Документы</p>
            <ul className="mt-4 space-y-2"><li><Link href="/terms" className="link-u !text-ink/75">Оферта</Link></li><li><Link href="/privacy" className="link-u !text-ink/75">Персональные данные</Link></li></ul>
          </div>
        </div>
        <div className="mx-auto flex max-w-[1320px] flex-wrap justify-between gap-3 border-t border-ink/10 px-5 py-6 text-[12px] text-mute sm:px-10">
          <span>© {new Date().getFullYear()} Timiryov Intellectual School</span>
          <span>Фотографии: {USED.map((k) => PHOTOS[k].credit).join(", ")} / Unsplash</span>
        </div>
      </footer>
    </div>
  );
}
