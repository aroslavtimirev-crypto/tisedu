"use client";
import { useEffect, useState } from "react";
import clsx from "clsx";
import { ArrowLeft, MessageCircle } from "lucide-react";
import ChatPanel from "@/components/ChatPanel";
import { initials } from "@/lib/format";

type C = { id: string; name: string; note: string; last: string | null; at: string | null; unread: number };

export default function ChatView({ me, contacts, initial }: { me: string; contacts: C[]; initial: string | null }) {
  const [sel, setSel] = useState<string | null>(initial);
  const [mobileOpen, setMobileOpen] = useState(false);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("with")) setMobileOpen(true);
  }, []);
  const cur = contacts.find((c) => c.id === sel);
  return (
    <div className="space-y-6">
      <h1 className="h-page">Сообщения</h1>
      <div className="grid h-[calc(100vh-220px)] min-h-[480px] overflow-hidden rounded-xl3 border border-line bg-white lg:grid-cols-[320px_1fr]">
        <aside className={clsx("flex-col border-r border-line", mobileOpen ? "hidden lg:flex" : "flex")}>
          <ul className="flex-1 overflow-y-auto">
            {contacts.length === 0 && <li className="p-6 text-center text-mute">Контактов пока нет</li>}
            {contacts.map((c) => (
              <li key={c.id}>
                <button onClick={() => { setSel(c.id); setMobileOpen(true); }} className={clsx("flex w-full items-center gap-3 px-4 py-3.5 text-left transition", sel === c.id ? "bg-paper" : "hover:bg-paper/60")}>
                  <span className="grid h-11 w-11 flex-none place-items-center rounded-full bg-ink text-[13px] font-bold text-white">{initials(c.name)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2"><b className="truncate text-[15px]">{c.name}</b>{c.unread > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-cobalt px-1.5 text-[11px] font-bold text-white">{c.unread}</span>}</span>
                    <span className="block truncate text-[13px] text-mute">{c.last || c.note}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </aside>
        <section className={clsx("min-h-0 flex-col", mobileOpen ? "flex" : "hidden lg:flex")}>
          {cur ? (
            <>
              <div className="flex items-center gap-3 border-b border-line px-4 py-3">
                <button className="grid h-9 w-9 place-items-center rounded-xl hover:bg-paper lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Назад"><ArrowLeft className="h-5 w-5" /></button>
                <span className="grid h-9 w-9 place-items-center rounded-full bg-ink text-[12px] font-bold text-white">{initials(cur.name)}</span>
                <span><b className="block text-[15px] leading-tight">{cur.name}</b><span className="text-[12px] text-mute">{cur.note}</span></span>
              </div>
              <ChatPanel key={cur.id} me={me} other={cur.id} otherName={cur.name} className="min-h-0 flex-1" />
            </>
          ) : (
            <div className="grid flex-1 place-items-center text-mute"><div className="text-center"><MessageCircle className="mx-auto h-8 w-8" /><p className="mt-2">Выберите диалог</p></div></div>
          )}
        </section>
      </div>
    </div>
  );
}
