"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Briefcase, GraduationCap, Loader2, Plane, School } from "lucide-react";
import clsx from "clsx";
import { useMemo, useState, useTransition } from "react";
import Logo from "@/components/Logo";
import { LEVEL_TEST, levelFromScore } from "@/lib/levelTest";
import { finishOnboarding } from "./actions";

const TRACKS = [
  { id: "adult", t: "Английский для жизни", d: "Работа, путешествия, общение", icon: Briefcase },
  { id: "teen", t: "Для подростков", d: "Школьники 13–17 лет", icon: School },
  { id: "ielts", t: "Подготовка к IELTS", d: "Academic и General", icon: Plane },
  { id: "sat", t: "Подготовка к SAT", d: "Reading & Writing", icon: GraduationCap },
];
const GOALS = ["Свободно говорить", "Для работы", "Переезд за границу", "Поступление", "Сдать экзамен", "Путешествия", "Для себя"];
const LEVELS = ["A1", "A2", "B1", "B2", "C1"];

export default function Onboarding({ name }: { name: string }) {
  const [step, setStep] = useState(0);
  const [track, setTrack] = useState("");
  const [goals, setGoals] = useState<string[]>([]);
  const [goalText, setGoalText] = useState("");
  const [mode, setMode] = useState<"test" | "know" | "">("");
  const [qi, setQi] = useState(0);
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState("");
  const [phone, setPhone] = useState("");
  const tzDefault = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch {
      return "Asia/Almaty";
    }
  }, []);
  const [timezone, setTimezone] = useState(tzDefault);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const total = 4;
  const answer = (j: number) => {
    const s = score + (j === LEVEL_TEST[qi].a ? 1 : 0);
    setScore(s);
    if (qi + 1 < LEVEL_TEST.length) setQi(qi + 1);
    else {
      setLevel(levelFromScore(s));
      setMode("");
    }
  };
  const submit = () =>
    start(async () => {
      const res = await finishOnboarding({ track, goal: [...goals, goalText].filter(Boolean).join(", "), level, timezone, phone });
      if (res?.error) setError(res.error);
    });

  return (
    <div className="min-h-screen bg-paper">
      <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-6">
        <Logo />
        <div className="flex items-center gap-1.5" aria-label={`Шаг ${step + 1} из ${total}`}>
          {Array.from({ length: total }).map((_, i) => (
            <span key={i} className={clsx("h-1.5 rounded-full transition-all", i <= step ? "w-8 bg-ink" : "w-4 bg-ink/15")} />
          ))}
        </div>
      </div>
      <main className="mx-auto max-w-3xl px-6 pb-16 pt-6">
        <AnimatePresence mode="wait">
          <motion.div key={step + mode + qi} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.25 }}>
            {step === 0 && (
              <section>
                <p className="eyebrow">Привет, {name}!</p>
                <h1 className="mt-2 text-[38px] numeral leading-tight">Что вы хотите от английского?</h1>
                <div className="mt-8 grid gap-3 sm:grid-cols-2">
                  {TRACKS.map(({ id, t, d, icon: Icon }) => (
                    <button key={id} onClick={() => setTrack(id)} className={clsx("card flex items-start gap-4 text-left transition hover:-translate-y-0.5", track === id && "!ring-2 !ring-ink")}>
                      <span className={clsx("grid h-12 w-12 flex-none place-items-center rounded-2xl", track === id ? "bg-ink text-sun" : "bg-paper")}>
                        <Icon className="h-6 w-6" />
                      </span>
                      <span>
                        <b className="block text-lg">{t}</b>
                        <span className="text-mute">{d}</span>
                      </span>
                    </button>
                  ))}
                </div>
                <Nav next={() => setStep(1)} canNext={!!track} />
              </section>
            )}

            {step === 1 && (
              <section>
                <h1 className="text-[38px] numeral leading-tight">Какая у вас цель?</h1>
                <p className="mt-2 text-mute">Можно выбрать несколько — преподаватель построит уроки вокруг неё.</p>
                <div className="mt-8 flex flex-wrap gap-2">
                  {GOALS.map((g) => (
                    <button key={g} onClick={() => setGoals(goals.includes(g) ? goals.filter((x) => x !== g) : [...goals, g])} className={clsx("chip", goals.includes(g) && "!border-ink !bg-ink !text-white")}>
                      {g}
                    </button>
                  ))}
                </div>
                <label htmlFor="goalText" className="label mt-6">Своими словами (необязательно)</label>
                <input id="goalText" className="input" value={goalText} onChange={(e) => setGoalText(e.target.value)} placeholder="Например: пройти собеседование в международную компанию к лету" />
                <Nav back={() => setStep(0)} next={() => setStep(2)} canNext={goals.length > 0 || goalText.trim().length > 2} />
              </section>
            )}

            {step === 2 && mode === "" && (
              <section>
                <h1 className="text-[38px] numeral leading-tight">{level ? `Ваш уровень — ${level}` : "Определим ваш уровень"}</h1>
                {level ? (
                  <p className="mt-2 text-mute">
                    Вы ответили верно на {score} из {LEVEL_TEST.length}. Преподаватель уточнит уровень на первом уроке.
                  </p>
                ) : (
                  <p className="mt-2 text-mute">12 вопросов, около 3 минут. Можно пропустить и выбрать уровень самому.</p>
                )}
                {!level && (
                  <div className="mt-8 grid gap-3 sm:grid-cols-2">
                    <button className="card text-left transition hover:-translate-y-0.5" onClick={() => { setMode("test"); setQi(0); setScore(0); }}>
                      <b className="block text-lg">Пройти тест</b>
                      <span className="text-mute">Рекомендуем: подберём курс точнее</span>
                    </button>
                    <button className="card text-left transition hover:-translate-y-0.5" onClick={() => setMode("know")}>
                      <b className="block text-lg">Я знаю свой уровень</b>
                      <span className="text-mute">A1 — C1</span>
                    </button>
                  </div>
                )}
                {level && (
                  <button className="btn-ghost mt-6" onClick={() => { setLevel(""); setScore(0); }}>Пройти заново</button>
                )}
                <Nav back={() => setStep(1)} next={() => setStep(3)} canNext={!!level} />
              </section>
            )}

            {step === 2 && mode === "test" && (
              <section>
                <p className="eyebrow tabular-nums">Вопрос {qi + 1} из {LEVEL_TEST.length}</p>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink/10">
                  <div className="h-full bg-cobalt transition-all" style={{ width: `${(qi / LEVEL_TEST.length) * 100}%` }} />
                </div>
                <h1 className="mt-8 text-[32px] numeral">{LEVEL_TEST[qi].q}</h1>
                <div className="mt-8 grid gap-3">
                  {LEVEL_TEST[qi].o.map((o, j) => (
                    <button key={j} onClick={() => answer(j)} className="card text-left text-lg font-semibold transition hover:-translate-y-0.5 hover:ring-ink/30">
                      {o}
                    </button>
                  ))}
                </div>
                <button className="btn-ghost mt-6" onClick={() => setMode("")}>Отменить тест</button>
              </section>
            )}

            {step === 2 && mode === "know" && (
              <section>
                <h1 className="text-[38px] numeral">Ваш уровень</h1>
                <div className="mt-8 grid grid-cols-5 gap-2">
                  {LEVELS.map((l) => (
                    <button key={l} onClick={() => { setLevel(l); setMode(""); }} className="card py-6 text-center text-[26px] font-bold tracking-tight transition hover:-translate-y-0.5">
                      {l}
                    </button>
                  ))}
                </div>
                <button className="btn-ghost mt-6" onClick={() => setMode("")}>Назад</button>
              </section>
            )}

            {step === 3 && (
              <section>
                <h1 className="text-[38px] numeral leading-tight">Последний шаг</h1>
                <p className="mt-2 text-mute">Время уроков покажем в вашем часовом поясе.</p>
                <div className="mt-8 grid gap-4">
                  <div>
                    <label htmlFor="tz" className="label">Часовой пояс</label>
                    <select id="tz" className="input" value={timezone} onChange={(e) => setTimezone(e.target.value)}>
                      {Array.from(new Set([tzDefault, "Asia/Almaty", "Asia/Aqtobe", "Europe/Moscow", "Europe/London", "Asia/Tashkent", "Asia/Dubai", "Europe/Berlin", "America/New_York"])).map((z) => (
                        <option key={z} value={z}>{z.replace("_", " ")}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="phone" className="label">Телефон для связи (необязательно)</label>
                    <input id="phone" className="input" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+7 ..." />
                  </div>
                </div>
                {error && <p className="mt-4 font-semibold text-coral">{error}</p>}
                <div className="mt-10 flex justify-between">
                  <button className="btn-ghost" onClick={() => setStep(2)}><ArrowLeft className="h-4 w-4" /> Назад</button>
                  <button className="btn-primary" disabled={pending} onClick={submit}>
                    {pending && <Loader2 className="h-4 w-4 animate-spin" />} Открыть личный кабинет
                  </button>
                </div>
              </section>
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}

function Nav({ back, next, canNext }: { back?: () => void; next: () => void; canNext: boolean }) {
  return (
    <div className="mt-10 flex justify-between">
      {back ? (
        <button className="btn-ghost" onClick={back}><ArrowLeft className="h-4 w-4" /> Назад</button>
      ) : (
        <span />
      )}
      <button className="btn-primary" disabled={!canNext} onClick={next}>
        Дальше <ArrowRight className="h-4 w-4" />
      </button>
    </div>
  );
}
