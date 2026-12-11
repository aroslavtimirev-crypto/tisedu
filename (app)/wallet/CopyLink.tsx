"use client";
import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";

export default function CopyLink({ url }: { url: string }) {
  const [full, setFull] = useState(url);
  const [ok, setOk] = useState(false);
  useEffect(() => { if (url.startsWith("/")) setFull(window.location.origin + url); }, [url]);
  return (
    <div className="flex w-full max-w-md items-center gap-2 rounded-2xl bg-white p-1.5 pl-4 ring-1 ring-line sm:w-auto">
      <span className="min-w-0 flex-1 truncate text-[13px] text-mute">{full.replace(/^https?:\/\//, "")}</span>
      <button className="btn-primary min-h-[38px] px-3 text-[13px]" onClick={() => navigator.clipboard.writeText(full).then(() => { setOk(true); setTimeout(() => setOk(false), 2000); }).catch(() => {})}>
        {ok ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {ok ? "Скопировано" : "Копировать"}
      </button>
    </div>
  );
}
