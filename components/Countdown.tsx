"use client";
import { useEffect, useState } from "react";
import { plural } from "@/lib/format";

export default function Countdown({ to }: { to: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (now === null) return <span className="tabular-nums">—</span>;
  const d = Math.max(0, new Date(to).getTime() - now);
  if (d === 0) return <span>урок начался</span>;
  const days = Math.floor(d / 864e5);
  const h = Math.floor((d % 864e5) / 36e5);
  const m = Math.floor((d % 36e5) / 6e4);
  const s = Math.floor((d % 6e4) / 1e3);
  if (days > 0) return <span className="tabular-nums">{days} {plural(days, "день", "дня", "дней")} {h} ч</span>;
  return <span className="tabular-nums">{String(h).padStart(2, "0")}:{String(m).padStart(2, "0")}:{String(s).padStart(2, "0")}</span>;
}
