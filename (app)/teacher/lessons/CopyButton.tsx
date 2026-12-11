"use client";
import { useTransition } from "react";
import { Copy, Loader2 } from "lucide-react";
import { copyToLibrary } from "./actions";

export default function CopyButton({ id }: { id: string }) {
  const [p, start] = useTransition();
  return (
    <button type="button" onClick={() => start(() => copyToLibrary(id))} disabled={p} className="btn-ghost min-h-[36px] flex-none px-3 text-[13px]">
      {p ? <Loader2 className="h-4 w-4 animate-spin" /> : <Copy className="h-4 w-4" />} В мои
    </button>
  );
}
