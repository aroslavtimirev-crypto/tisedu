"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import clsx from "clsx";

export default function ClassTabs({ tabs }: { tabs: { id: string; label: string; content: React.ReactNode }[] }) {
  const [t, setT] = useState(tabs[0].id);
  return (
    <div>
      <div className="no-scrollbar mb-5 flex gap-1 overflow-x-auto border-b border-line" role="tablist">
        {tabs.map((x) => (
          <button key={x.id} role="tab" aria-selected={t === x.id} onClick={() => setT(x.id)} className={clsx("relative flex-none px-4 pb-3 pt-1 text-[15px] font-semibold transition", t === x.id ? "text-ink" : "text-mute hover:text-ink")}>
            {x.label}
            {t === x.id && <motion.span layoutId="class-tab" className="absolute inset-x-2 -bottom-px h-[2px] rounded-full bg-ink" />}
          </button>
        ))}
      </div>
      {tabs.find((x) => x.id === t)?.content}
    </div>
  );
}
