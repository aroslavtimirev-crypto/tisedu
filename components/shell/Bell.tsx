"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import clsx from "clsx";
import { Bell as BellIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export type Notif = { id: string; title: string; body: string | null; link: string | null; read_at: string | null; created_at: string };

function ago(iso: string) {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 6e4);
  if (m < 1) return "только что";
  if (m < 60) return `${m} мин назад`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} ч назад`;
  return `${Math.round(h / 24)} дн назад`;
}

export default function Bell({ userId, initial }: { userId: string; initial: Notif[] }) {
  const supabase = useRef(createClient()).current;
  const [items, setItems] = useState(initial);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const unread = items.filter((n) => !n.read_at).length;

  useEffect(() => {
    const ch = supabase
      .channel(`notif-${userId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` }, (p) => setItems((x) => [p.new as Notif, ...x].slice(0, 20)))
      .subscribe();
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("click", h);
    return () => {
      supabase.removeChannel(ch);
      document.removeEventListener("click", h);
    };
  }, [supabase, userId]);

  const toggle = async () => {
    setOpen(!open);
    if (!open && unread) {
      const now = new Date().toISOString();
      setItems((x) => x.map((n) => ({ ...n, read_at: n.read_at || now })));
      await supabase.from("notifications").update({ read_at: now }).eq("user_id", userId).is("read_at", null);
    }
  };

  return (
    <div className="relative" ref={ref}>
      <button onClick={toggle} className="relative grid h-10 w-10 place-items-center rounded-xl transition hover:bg-ink/5" aria-label={`Уведомления${unread ? `: ${unread} новых` : ""}`} aria-expanded={open}>
        <BellIcon className="h-5 w-5" strokeWidth={1.8} />
        {unread > 0 && <span className="absolute right-1.5 top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-coral px-1 text-[10px] font-bold text-white ring-2 ring-paper">{unread}</span>}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="absolute -right-14 top-12 w-[min(380px,92vw)] overflow-hidden rounded-2xl bg-white shadow-pop sm:right-0">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <b>Уведомления</b>
              <span className="text-[12px] text-mute">последние 20</span>
            </div>
            <ul className="max-h-[420px] divide-y divide-line overflow-y-auto">
              {items.length === 0 && <li className="px-4 py-10 text-center text-mute">Пока тихо. Здесь появятся записи, отчёты и сообщения.</li>}
              {items.map((n) => (
                <li key={n.id}>
                  <Link href={n.link || "#"} onClick={() => setOpen(false)} className={clsx("block px-4 py-3 transition hover:bg-paper", !n.read_at && "bg-cobalt-soft/50")}>
                    <span className="flex items-start justify-between gap-3">
                      <b className="text-[14px] leading-snug">{n.title}</b>
                      <span className="flex-none text-[11px] text-mute">{ago(n.created_at)}</span>
                    </span>
                    {n.body && <span className="mt-0.5 block text-[13px] text-mute">{n.body}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
