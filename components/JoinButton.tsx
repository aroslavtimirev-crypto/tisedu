"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Video } from "lucide-react";

// кнопка активна за 15 минут до начала и до конца урока
export default function JoinButton({ id, startsAt, duration, href }: { id: string; startsAt: string; duration: number; href?: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(t);
  }, []);
  const start = new Date(startsAt).getTime();
  const open = now !== null && now >= start - 15 * 6e4 && now <= start + duration * 6e4;
  const url = href || `/class/${id}`;
  return open ? (
    <Link href={url} className="btn-sun"><Video className="h-4 w-4" /> Войти в класс</Link>
  ) : (
    <span className="flex flex-col items-start gap-1">
      <Link href={url} className="btn bg-white/10 text-white hover:bg-white/20"><Video className="h-4 w-4" /> Открыть учебник урока</Link>
      <span className="text-xs text-white/50">Видеосвязь откроется за 15 минут до начала</span>
    </span>
  );
}
