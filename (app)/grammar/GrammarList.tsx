"use client";
import Link from "next/link";
import { useState } from "react";
import clsx from "clsx";
import { ArrowUpRight, Search } from "lucide-react";

export default function GrammarList({ topics }: { topics: { slug: string; title: string; level: string; summary: string }[] }) {
  const [q, setQ] = useState("");
  const [lvl, setLvl] = useState("Все");
  const levels = ["Все", ...Array.from(new Set(topics.map((t) => t.level))).sort()];
  const shown = topics.filter((t) => (lvl === "Все" || t.level === lvl) && (!q || (t.title + t.summary).toLowerCase().includes(q.toLowerCase())));
  return (
    <div className="space-y-6">
      <div>
        <h1 className="h-page">Грамматический справочник</h1>
        <p className="mt-1 text-mute">Коротко, с примерами и типичными ошибками. Открывайте перед уроком или когда сомневаетесь.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-[240px] flex-1">
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" />
          <input className="input pl-10" placeholder="Например: артикли, Present Perfect" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Поиск по справочнику" />
        </div>
        <div className="flex gap-1 rounded-xl bg-white p-1 ring-1 ring-line">
          {levels.map((l) => <button key={l} onClick={() => setLvl(l)} className={clsx("rounded-lg px-3 py-2 text-[13px] font-semibold", lvl === l ? "bg-ink text-white" : "text-mute hover:text-ink")}>{l}</button>)}
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((t) => (
          <Link key={t.slug} href={`/grammar/${t.slug}`} className="card group flex flex-col gap-2 transition hover:border-ink/25">
            <span className="flex items-center justify-between"><span className="pill !bg-paper !text-ink">{t.level}</span><ArrowUpRight className="h-4 w-4 text-mute transition group-hover:text-ink" /></span>
            <b className="mt-2 text-[17px] tracking-tight">{t.title}</b>
            <span className="text-[14px] text-mute">{t.summary}</span>
          </Link>
        ))}
        {!shown.length && <p className="text-mute">Ничего не нашлось.</p>}
      </div>
    </div>
  );
}
