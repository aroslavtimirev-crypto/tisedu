"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { Send } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type M = { id: string; sender_id: string; recipient_id: string; body: string; created_at: string; read_at: string | null };

// Переписка двух людей в реальном времени (таблица messages + Supabase Realtime)
export default function ChatPanel({ me, other, otherName, className, compact }: { me: string; other: string; otherName: string; className?: string; compact?: boolean }) {
  const supabase = useRef(createClient()).current;
  const [items, setItems] = useState<M[]>([]);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    supabase
      .from("messages")
      .select("*")
      .or(`and(sender_id.eq.${me},recipient_id.eq.${other}),and(sender_id.eq.${other},recipient_id.eq.${me})`)
      .order("created_at", { ascending: true })
      .limit(200)
      .then(({ data }) => {
        if (!alive) return;
        setItems((data as M[]) || []);
        setLoading(false);
        supabase.from("messages").update({ read_at: new Date().toISOString() }).eq("recipient_id", me).eq("sender_id", other).is("read_at", null).then(() => {});
      });
    const ch = supabase
      .channel(`chat-${[me, other].sort().join("-")}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `recipient_id=eq.${me}` }, (p) => {
        const m = p.new as M;
        if (m.sender_id !== other) return;
        setItems((x) => (x.some((y) => y.id === m.id) ? x : [...x, m]));
        supabase.from("messages").update({ read_at: new Date().toISOString() }).eq("id", m.id).then(() => {});
      })
      .subscribe();
    return () => {
      alive = false;
      supabase.removeChannel(ch);
    };
  }, [supabase, me, other]);

  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight, behavior: "smooth" });
  }, [items.length]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setText("");
    setErr("");
    const { data, error } = await supabase.from("messages").insert({ sender_id: me, recipient_id: other, body }).select("*").single();
    if (error) {
      setErr("Не удалось отправить");
      setText(body);
    } else setItems((x) => [...x, data as M]);
  };

  const day = (iso: string) => new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long" }).format(new Date(iso));
  const time = (iso: string) => new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

  return (
    <div className={clsx("flex flex-col", className)}>
      <div ref={box} className={clsx("flex-1 space-y-2 overflow-y-auto", compact ? "p-3" : "p-5")}>
        {loading && <p className="py-10 text-center text-sm text-mute">Загружаем...</p>}
        {!loading && items.length === 0 && <p className="py-10 text-center text-sm text-mute">Напишите {otherName} — ответ придёт сюда и в уведомления.</p>}
        {items.map((m, i) => {
          const mine = m.sender_id === me;
          const showDay = i === 0 || day(items[i - 1].created_at) !== day(m.created_at);
          return (
            <div key={m.id}>
              {showDay && <p className="my-3 text-center text-[11px] font-semibold uppercase tracking-wider text-mute">{day(m.created_at)}</p>}
              <div className={clsx("flex", mine ? "justify-end" : "justify-start")}>
                <div className={clsx("max-w-[80%] rounded-2xl px-4 py-2.5 text-[15px] leading-snug", mine ? "rounded-br-md bg-ink text-white" : "rounded-bl-md bg-paper")}>
                  <p className="whitespace-pre-wrap break-words">{m.body}</p>
                  <p className={clsx("mt-1 text-right text-[10px]", mine ? "text-white/50" : "text-mute")}>{time(m.created_at)}{mine && m.read_at ? " · прочитано" : ""}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <form onSubmit={send} className={clsx("flex items-end gap-2 border-t border-line", compact ? "p-2" : "p-3")}>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send(e as unknown as React.FormEvent);
            }
          }}
          rows={1}
          placeholder="Сообщение..."
          className="input max-h-32 min-h-[44px] flex-1 resize-none py-2.5"
          aria-label="Сообщение"
        />
        <button className="btn-primary h-[44px] w-[44px] !px-0" aria-label="Отправить" disabled={!text.trim()}><Send className="h-4 w-4" /></button>
      </form>
      {err && <p className="px-3 pb-2 text-sm text-coral">{err}</p>}
    </div>
  );
}
