"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { Loader2, Mic, RotateCcw, Square } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

// Запись голосового ответа → приватное хранилище Supabase (bucket "answers", папка = id ученика)
export default function Recorder({ path, name, readOnly, onSaved }: { path: string | null; name: string; readOnly?: boolean; onSaved: (path: string) => void }) {
  const supabase = useRef(createClient()).current;
  const [state, setState] = useState<"idle" | "rec" | "saving" | "error">("idle");
  const [secs, setSecs] = useState(0);
  const [url, setUrl] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const rec = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const timer = useRef<ReturnType<typeof setInterval>>();

  useEffect(() => {
    if (!path) return setUrl(null);
    supabase.storage.from("answers").createSignedUrl(path, 3600).then(({ data }) => setUrl(data?.signedUrl || null));
  }, [path, supabase]);

  const start = async () => {
    setErr("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunks.current = [];
      mr.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        clearInterval(timer.current);
        setState("saving");
        const blob = new Blob(chunks.current, { type: mr.mimeType || "audio/webm" });
        const { data: u } = await supabase.auth.getUser();
        const ext = (mr.mimeType || "audio/webm").includes("mp4") ? "m4a" : "webm";
        const p = `${u.user?.id}/${name}-${Date.now()}.${ext}`;
        const { error } = await supabase.storage.from("answers").upload(p, blob, { contentType: blob.type, upsert: true });
        if (error) {
          setErr("Не удалось сохранить запись. Попробуйте ещё раз");
          setState("error");
          return;
        }
        setState("idle");
        onSaved(p);
      };
      mr.start();
      rec.current = mr;
      setSecs(0);
      setState("rec");
      timer.current = setInterval(() => setSecs((s) => (s >= 179 ? (rec.current?.stop(), s) : s + 1)), 1000);
    } catch {
      setErr("Нет доступа к микрофону. Разрешите его в настройках браузера");
      setState("error");
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      {url && <audio controls src={url} className="h-10 max-w-full" />}
      {!readOnly && state !== "rec" && state !== "saving" && (
        <button onClick={start} className={clsx(path ? "btn-ghost" : "btn-primary")}>
          {path ? <RotateCcw className="h-4 w-4" /> : <Mic className="h-4 w-4" />} {path ? "Перезаписать" : "Записать ответ"}
        </button>
      )}
      {state === "rec" && (
        <button onClick={() => rec.current?.stop()} className="btn bg-coral text-white">
          <Square className="h-4 w-4 fill-white" /> Остановить · <span className="tabular-nums">{Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}</span>
        </button>
      )}
      {state === "saving" && <span className="flex items-center gap-2 text-sm text-mute"><Loader2 className="h-4 w-4 animate-spin" /> Сохраняем...</span>}
      {!path && readOnly && <span className="text-sm text-mute">Ответ не записан</span>}
      {err && <span className="text-sm font-semibold text-coral">{err}</span>}
    </div>
  );
}
