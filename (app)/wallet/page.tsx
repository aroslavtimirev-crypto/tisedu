import { getSession } from "@/lib/session";
import { fmtDate, money, plural } from "@/lib/format";
import WalletPackages from "./WalletPackages";
import CopyLink from "./CopyLink";
import Reveal from "@/components/Reveal";

export const metadata = { title: "Кошелёк" };

export default async function Page({ searchParams }: { searchParams: { paid?: string } }) {
  const { supabase, user, profile } = await getSession();
  const [{ data: w }, { data: packages }, { data: ledger }, { data: orders }, { count: invited }] = await Promise.all([
    supabase.rpc("my_wallet"),
    supabase.from("packages").select("*").eq("active", true).order("sort"),
    supabase.from("ledger").select("*").eq("student_id", user.id).order("created_at", { ascending: false }).limit(50),
    supabase.from("orders").select("*").eq("student_id", user.id).eq("status", "pending").order("created_at", { ascending: false }),
    supabase.from("ledger").select("id", { count: "exact", head: true }).eq("student_id", user.id).like("reason", "Бонус: друг%"),
  ]);
  const wallet = (w as { balance: number; scheduled: number } | null) || { balance: 0, scheduled: 0 };
  const tz = profile.timezone;
  const site = process.env.NEXT_PUBLIC_SITE_URL || "";
  return (
    <div className="space-y-6">
      <Reveal><h1 className="h-page">Кошелёк</h1></Reveal>
      {searchParams.paid && <div className="rounded-2xl bg-mint-soft p-4 font-semibold text-mint">Спасибо! Как только платёж подтвердится, уроки появятся на балансе — обычно это меньше минуты.</div>}
      <div className="grid gap-6 lg:grid-cols-12">
        <Reveal delay={0.05} className="lg:col-span-4">
          <section className="card-dark flex h-full flex-col">
            <p className="text-[13px] text-white/50">На балансе</p>
            <p className="mt-2 text-[88px] numeral leading-none tabular-nums">{wallet.balance}</p>
            <p className="text-white/60">{plural(wallet.balance, "урок", "урока", "уроков")} по 50 минут</p>
            <div className="mt-6 grid grid-cols-2 gap-2">
              <div className="rounded-2xl bg-white/[.06] p-3"><b className="block text-[20px] tabular-nums">{wallet.scheduled}</b><span className="text-[12px] text-white/50">запланировано</span></div>
              <div className="rounded-2xl bg-white/[.06] p-3"><b className="block text-[20px] tabular-nums">{Math.max(0, wallet.balance - wallet.scheduled)}</b><span className="text-[12px] text-white/50">можно записаться</span></div>
            </div>
            <p className="mt-auto pt-6 text-[12px] text-white/40">Уроки не сгорают. Отмена или перенос позже чем за 8 часов — урок списывается.</p>
          </section>
        </Reveal>
        <Reveal delay={0.1} className="lg:col-span-8">
          <WalletPackages packages={(packages || []).map((p) => ({ id: p.id, title: p.title, lessons: p.lessons, price: p.price, currency: p.currency, badge: p.badge }))} />
        </Reveal>
      </div>
      <Reveal delay={0.15}>
        <section className="card flex flex-wrap items-center gap-6 border-gold/30 bg-gold-soft">
          <div className="min-w-[240px] flex-1">
            <h2 className="h-card">Приведите друга — урок в подарок вам обоим</h2>
            <p className="mt-1 text-[14px] text-ink/70">Друг регистрируется по вашей ссылке. После его первой оплаты на ваши балансы придёт по 1 уроку. Приглашено и оплатило: <b>{invited || 0}</b>.</p>
          </div>
          <CopyLink url={`${site}/register?ref=${profile.referral_code || ""}`} />
        </section>
      </Reveal>
      {orders && orders.length > 0 && (
        <section className="card">
          <h2 className="h-card">Ожидают оплаты</h2>
          <ul className="mt-2 divide-y divide-line">
            {orders.map((o) => (
              <li key={o.id} className="flex flex-wrap justify-between gap-2 py-3 text-[14px]">
                <span>{o.lessons} {plural(o.lessons, "урок", "урока", "уроков")} · заявка от {fmtDate(o.created_at, tz)}{o.promo_code ? ` · промокод ${o.promo_code}` : ""}</span>
                <b className="tabular-nums">{money(o.amount, o.currency)}</b>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="card">
        <h2 className="h-card">История операций</h2>
        {ledger && ledger.length ? (
          <ul className="mt-2 divide-y divide-line">
            {ledger.map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-3 py-3 text-[14px]">
                <span><span className="text-mute">{fmtDate(l.created_at, tz)}</span> · {l.reason}</span>
                <b className={`tabular-nums ${l.delta > 0 ? "text-mint" : ""}`}>{l.delta > 0 ? "+" : ""}{l.delta}</b>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-mute">Операций пока не было.</p>
        )}
      </section>
    </div>
  );
}
