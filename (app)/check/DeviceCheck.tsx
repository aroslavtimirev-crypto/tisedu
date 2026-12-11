"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { Camera, Check, Loader2, Mic, Volume2, Wifi, X } from "lucide-react";

type S = "wait" | "ok" | "fail";

export default function DeviceCheck() {
  const video = useRef<HTMLVideoElement>(null);
  const [cam, setCam] = useState<S>("wait");
  const [mic, setMic] = useState<S>("wait");
  const [net, setNet] = useState<S>("wait");
  const [speed, setSpeed] = useState<number | null>(null);
  const [sound, setSound] = useState<S>("wait");
  const [level, setLevel] = useState(0);
  const [err, setErr] = useState("");
  const stop = useRef<() => void>(() => {});

  const run = async () => {
    setErr("");
    setCam("wait");
    setMic("wait");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      if (video.current) video.current.srcObject = stream;
      setCam(stream.getVideoTracks().length ? "ok" : "fail");
      setMic(stream.getAudioTracks().length ? "ok" : "fail");
      const ctx = new AudioContext();
      const an = ctx.createAnalyser();
      an.fftSize = 512;
      ctx.createMediaStreamSource(stream).connect(an);
      const buf = new Uint8Array(an.frequencyBinCount);
      let raf = 0;
      const tick = () => {
        an.getByteTimeDomainData(buf);
        let m = 0;
        buf.forEach((v) => (m = Math.max(m, Math.abs(v - 128))));
        setLevel(Math.min(1, m / 60));
        raf = requestAnimationFrame(tick);
      };
      tick();
      stop.current = () => {
        cancelAnimationFrame(raf);
        stream.getTracks().forEach((t) => t.stop());
        ctx.close();
      };
    } catch {
      setCam("fail");
      setMic("fail");
      setErr("Браузер не дал доступ к камере и микрофону. Нажмите на значок замка в адресной строке и разрешите доступ, затем нажмите «Проверить снова».");
    }
  };

  const testNet = async () => {
    setNet("wait");
    try {
      const t = performance.now();
      const r = await fetch(`/icon-512.png?nocache=${Date.now()}`, { cache: "no-store" });
      const b = await r.blob();
      const sec = (performance.now() - t) / 1000;
      const mbps = (b.size * 8) / sec / 1e6;
      setSpeed(Math.round(mbps * 10) / 10);
      setNet(mbps > 1 ? "ok" : "fail");
    } catch {
      setNet("fail");
    }
  };

  const beep = () => {
    const ctx = new AudioContext();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = 660;
    g.gain.setValueAtTime(0.2, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.8);
  };

  useEffect(() => {
    run();
    testNet();
    return () => stop.current();
  }, []);

  const Row = ({ icon, t, s, note }: { icon: React.ReactNode; t: string; s: S; note: string }) => (
    <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-4">
      <span className="grid h-11 w-11 flex-none place-items-center rounded-xl bg-paper">{icon}</span>
      <span className="flex-1"><b className="block">{t}</b><span className="text-[13px] text-mute">{note}</span></span>
      <span className={clsx("grid h-8 w-8 place-items-center rounded-full", s === "ok" ? "bg-mint text-white" : s === "fail" ? "bg-coral text-white" : "bg-paper")}>
        {s === "ok" ? <Check className="h-4 w-4" strokeWidth={3} /> : s === "fail" ? <X className="h-4 w-4" strokeWidth={3} /> : <Loader2 className="h-4 w-4 animate-spin text-mute" />}
      </span>
    </div>
  );

  const allOk = cam === "ok" && mic === "ok" && net !== "fail";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="h-page">Проверка перед уроком</h1>
        <p className="mt-1 text-mute">30 секунд — и урок начнётся без «вы меня слышите?».</p>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-ink">
          <video ref={video} autoPlay playsInline muted className="h-full w-full -scale-x-100 object-cover" />
          <div className="absolute inset-x-4 bottom-4 flex items-center gap-3 rounded-2xl bg-ink/70 px-4 py-3 text-white backdrop-blur">
            <Mic className="h-4 w-4 flex-none" />
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-mint transition-[width] duration-75" style={{ width: `${level * 100}%` }} /></div>
            <span className="text-[12px] text-white/60">скажите что-нибудь</span>
          </div>
        </div>
        <div className="space-y-3">
          <Row icon={<Camera className="h-5 w-5" />} t="Камера" s={cam} note={cam === "ok" ? "Вас видно" : "Проверяем доступ"} />
          <Row icon={<Mic className="h-5 w-5" />} t="Микрофон" s={mic} note={mic === "ok" ? "Полоска двигается, когда вы говорите" : "Проверяем доступ"} />
          <Row icon={<Wifi className="h-5 w-5" />} t="Интернет" s={net} note={speed === null ? "Измеряем скорость" : speed > 1 ? `Около ${speed} Мбит/с — достаточно` : `Около ${speed} Мбит/с — может прерываться видео`} />
          <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-4">
            <span className="grid h-11 w-11 flex-none place-items-center rounded-xl bg-paper"><Volume2 className="h-5 w-5" /></span>
            <span className="flex-1"><b className="block">Звук</b><span className="text-[13px] text-mute">Слышите сигнал?</span></span>
            <button className="btn-ghost min-h-[36px] px-3 text-[13px]" onClick={beep}>Сигнал</button>
            <button className={clsx("btn min-h-[36px] px-3 text-[13px]", sound === "ok" ? "bg-mint text-white" : "bg-ink/5")} onClick={() => setSound("ok")}>Слышу</button>
          </div>
          {err && <p className="rounded-2xl bg-coral-soft p-4 text-[14px] text-coral">{err}</p>}
          <div className="flex gap-2 pt-2">
            <button className="btn-ghost flex-1" onClick={() => { stop.current(); run(); testNet(); }}>Проверить снова</button>
            <Link href="/schedule" className={clsx("flex-1", allOk ? "btn-primary" : "btn-outline")}>{allOk ? "Всё готово" : "К расписанию"}</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
