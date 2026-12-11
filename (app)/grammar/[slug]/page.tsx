import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, X, Check } from "lucide-react";
import { GRAMMAR } from "@/lib/grammar";

export function generateMetadata({ params }: { params: { slug: string } }) {
  return { title: GRAMMAR.find((g) => g.slug === params.slug)?.title || "Справочник" };
}

export default function Page({ params }: { params: { slug: string } }) {
  const t = GRAMMAR.find((g) => g.slug === params.slug);
  if (!t) notFound();
  const i = GRAMMAR.indexOf(t);
  const next = GRAMMAR[i + 1];
  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <Link href="/grammar" className="inline-flex items-center gap-1 text-[14px] font-semibold text-mute hover:text-ink"><ArrowLeft className="h-4 w-4" /> Справочник</Link>
      <div>
        <span className="pill !bg-paper !text-ink">{t.level}</span>
        <h1 className="h-page mt-3">{t.title}</h1>
        <p className="mt-2 text-[18px] text-mute">{t.summary}</p>
      </div>
      {t.rules.map((r) => (
        <section key={r.h} className="card">
          <h2 className="h-card">{r.h}</h2>
          <p className="mt-2 text-[16px] leading-relaxed">{r.text}</p>
          <ul className="mt-4 space-y-2 border-l-2 border-cobalt pl-4">
            {r.ex.map((e) => <li key={e} className="font-serif text-[19px] italic text-ink/85">{e}</li>)}
          </ul>
        </section>
      ))}
      <section className="card">
        <h2 className="h-card">Типичные ошибки</h2>
        <ul className="mt-3 divide-y divide-line">
          {t.mistakes.map(([w, r]) => (
            <li key={w} className="grid gap-2 py-3 sm:grid-cols-2">
              <span className="flex items-center gap-2 text-coral"><X className="h-4 w-4 flex-none" /><s className="decoration-coral/40">{w}</s></span>
              <span className="flex items-center gap-2 font-semibold text-mint"><Check className="h-4 w-4 flex-none" />{r}</span>
            </li>
          ))}
        </ul>
      </section>
      {next && <Link href={`/grammar/${next.slug}`} className="card flex items-center justify-between transition hover:border-ink/25"><span><span className="eyebrow">Следующая тема</span><b className="block text-[17px]">{next.title}</b></span><ArrowLeft className="h-5 w-5 rotate-180" /></Link>}
    </article>
  );
}
