"use client";
import { useEffect, useRef, useState } from "react";
import { Loader2, VideoOff } from "lucide-react";

type JitsiApi = { dispose: () => void };
declare global {
  interface Window {
    JitsiMeetExternalAPI?: new (domain: string, opts: Record<string, unknown>) => JitsiApi;
  }
}

// Видеосвязь через Jitsi. Домен задаётся в NEXT_PUBLIC_JITSI_DOMAIN (свой сервер или meet.jit.si)
export default function Video({ domain, room, name }: { domain: string; room: string; name: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  useEffect(() => {
    let api: JitsiApi | null = null;
    let cancelled = false;
    const mount = () => {
      if (cancelled || !box.current || !window.JitsiMeetExternalAPI) return;
      api = new window.JitsiMeetExternalAPI(domain, {
        roomName: room,
        parentNode: box.current,
        width: "100%",
        height: "100%",
        userInfo: { displayName: name },
        configOverwrite: { prejoinPageEnabled: false, disableDeepLinking: true, startWithAudioMuted: false },
        interfaceConfigOverwrite: { MOBILE_APP_PROMO: false, SHOW_JITSI_WATERMARK: false },
      });
      setState("ready");
    };
    if (window.JitsiMeetExternalAPI) mount();
    else {
      const s = document.createElement("script");
      s.src = `https://${domain}/external_api.js`;
      s.async = true;
      s.onload = mount;
      s.onerror = () => setState("error");
      document.body.appendChild(s);
    }
    return () => {
      cancelled = true;
      api?.dispose();
    };
  }, [domain, room, name]);
  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-ink">
      <div ref={box} className="absolute inset-0" />
      {state !== "ready" && (
        <div className="absolute inset-0 grid place-items-center text-center text-white/70">
          {state === "loading" ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : (
            <div className="p-6">
              <VideoOff className="mx-auto h-8 w-8" />
              <p className="mt-2">Не удалось подключить видео.</p>
              <a className="mt-3 inline-block font-semibold text-sun underline" href={`https://${domain}/${room}`} target="_blank" rel="noreferrer">Открыть в новой вкладке</a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
