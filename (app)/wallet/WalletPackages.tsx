"use client";
import { useState, useTransition } from "react";
import clsx from "clsx";
import { Check, Loader2, Tag } from "lucide-react";
import { money } from "@/lib/format";
import { buyPackage, checkPromo } from "./actions";

type P = { id: string; title: string; lessons: number; price: number; currency: string; badge: string | null };

export default function WalletPackages({ packages, studentId }: { packages: P[]; studentId?: string }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ error?: string; manual?: string }>({});
  const [promo, setPromo] = useState("");
  const [pct, setPct] = useState(0);
  const [promoMsg, setPromoMsg] = useState("");
  const [, start] = useTransition();
  const base = packages.length ? Math.max(...packages.map((p) => p.price / p.lessons)) : 0;
  const buy = (id: string) =>
    start(async () => {
      setBusy(id);
      setMsg({});
      const r = await buyPackage(id, pct ? promo : "", studentId);
      if (r.redirect) window.location.href = r.redirect;
      else {
        setBusy(null);
        setMsg(r);
      }
    });
  const apply = () =>
    start(async () => {
      const r = await checkPromo(promo);
      setPct(r.percent);
      setPromoMsg(r.percent ? `Скидка ${r.percent}% применена` : "Промокод не найден или истёк");
    });
  return (
    <section className="card h-full">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="h-card">Пакеты уроков</h2>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Tag className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" />
            <input value={promo} onChange={(e) => { setPromo(e.target.value.toUpperCase()); setPct(0); setPromoMsg(""); }} placeholder="Промокод" className="input min-h-[40px] w-40 pl-9 text-[14px] uppercase" aria-label="Промокод" />
          </div>
          <button className="btn-outline min-h-[40px] px-3 text-[13px]" disabled={!promo} onClick={apply}>Применить</button>
        </div>
      </div>
      {promoMsg && <p className={clsx("mt-2 text-[13px] font-semibold", pct ? "text-mint" : "text-coral")}>{promoMsg}</p>}
      <div className="mt-5 grid gap-3 md:grid-cols-3">
        {packages.map((p, i) => {
          const per = Math.round(p.price / p.lessons);
          const save = base ? Math.round((1 - per / base) * 100) : 0;
          const hot = i === 1;
          const final = Math.round((p.price * (100 - pct)) / 100);
          return (
            <div key={p.id} className={clsx("relative flex flex-col gap-1 rounded-2xl p-5 transition", hot ? "bg-ink text-white" : "border border-line")}>
              {p.badge ? <span className={clsx("mb-2 self-start rounded-full px-2.5 py-1 text-[11px] font-bold", hot ? "bg-white text-ink" : "bg-paper")}>{p.badge}</span> : <span className="mb-2 h-[26px]" />}
              <span className={clsx("text-[14px] font-semibold", hot ? "text-white/60" : "text-mute")}>{p.title}</span>
              <span className="text-[44px] numeral leading-none tabular-nums">{p.lessons}</span>
              <span className={clsx("text-[13px]", hot ? "text-white/50" : "text-mute")}>уроков по 50 минут</span>
              <span className="mt-4 text-[22px] font-bold tabular-nums">{money(final, p.currency)}</span>
              {pct > 0 && <s className={clsx("text-[13px] tabular-nums", hot ? "text-white/40" : "text-mute")}>{money(p.price, p.currency)}</s>}
              <span className={clsx("text-[13px]", hot ? "text-white/50" : "text-mute")}>{money(Math.round(final / p.lessons), p.currency)} за урок{save > 0 && <b className={clsx("ml-1", hot ? "text-sun" : "text-mint")}>−{save}%</b>}</span>
              <ul className={clsx("my-4 space-y-1.5 text-[13px]", hot ? "text-white/70" : "")}>
                {["Домашка с проверкой", "Тренажёр слов", "Клубы и office hours"].map((t) => <li key={t} className="flex gap-2"><Check className={clsx("h-4 w-4", hot ? "text-sun" : "text-mint")} /> {t}</li>)}
              </ul>
              <button className={clsx("mt-auto", hot ? "btn-sun" : "btn-primary")} disabled={!!busy} onClick={() => buy(p.id)}>{busy === p.id && <Loader2 className="h-4 w-4 animate-spin" />} Выбрать</button>
            </div>
          );
        })}
      </div>
      {(msg.error || msg.manual) && <p className={clsx("mt-4 rounded-2xl p-4 font-semibold", msg.error ? "bg-coral-soft text-coral" : "bg-mint-soft text-mint")}>{msg.error || msg.manual}</p>}
    </section>
  );
}
