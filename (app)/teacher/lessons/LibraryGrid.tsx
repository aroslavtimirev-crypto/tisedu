"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import clsx from "clsx";
import { Search, Sparkles } from "lucide-react";
import { LEVELS } from "@/lib/builder";

type Item = { id: string; title: string; subtitle: string | null; level: string | null; cover: string; steps: number; homework: number; words: number; ai: boolean; updated: string };

export default function LibraryGrid({ items }: { items: Item[] }) {
  const [q, setQ] = useState("");
  const [lvl, setLvl] = useState("");
  const list = useMemo(() => items.filter((x) => (!lvl || x.level === lvl) && (!q || `${x.title} ${x.subtitle}`.toLowerCase().includes(q.toLowerCase()))), [items, q, lvl]);
  const levels = LEVELS.filter((l) => items.some((x) => x.level === l));
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-[220px] flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" />
          <input className="input pl-10" placeholder="Поиск по урокам" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Поиск" />
        </label>
        {levels.length > 1 && ["", ...levels].map((l) => (
          <button key={l || "all"} type="button" onClick={() => setLvl(l)} className={clsx("h-10 rounded-full px-4 text-[14px] font-semibold transition", lvl === l ? "bg-ink text-white" : "bg-white ring-1 ring-line hover:ring-ink/30")}>{l || "Все"}</button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((x) => (
          <Link key={x.id} href={`/teacher/lessons/${x.id}`} className="group overflow-hidden rounded-[6px] border border-line bg-white shadow-card transition hover:-translate-y-1 hover:shadow-lift">
            <div className={clsx("relative h-32 p-5 text-white", x.cover)}>
              <div className="relative flex items-center gap-2">
                {x.level && <span className="rounded-full bg-white/25 px-2.5 py-1 text-[12px] font-bold backdrop-blur">{x.level}</span>}
                {x.ai && <span className="flex items-center gap-1 rounded-full bg-white/25 px-2.5 py-1 text-[12px] font-bold backdrop-blur"><Sparkles className="h-3 w-3" /> ИИ</span>}
              </div>
              <b className="relative mt-3 line-clamp-2 block text-[20px] leading-tight tracking-tight">{x.title}</b>
            </div>
            <div className="p-5">
              <p className="truncate text-[14px] text-mute">{x.subtitle || "Без подзаголовка"}</p>
              <div className="mt-4 flex flex-wrap gap-1.5 text-[12px] font-semibold">
                <span className="rounded-full bg-cobalt-soft px-2.5 py-1 text-cobalt">{x.steps} заданий</span>
                {x.homework > 0 && <span className="rounded-full bg-pink-soft px-2.5 py-1 text-pink">домашка {x.homework}</span>}
                {x.words > 0 && <span className="rounded-full bg-mint-soft px-2.5 py-1 text-mint">{x.words} слов</span>}
                <span className="ml-auto py-1 text-mute">{x.updated}</span>
              </div>
            </div>
          </Link>
        ))}
        {!list.length && <p className="text-mute">Ничего не найдено</p>}
      </div>
    </section>
  );
}
