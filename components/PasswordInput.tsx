"use client";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

export default function PasswordInput({ name, id, autoComplete, placeholder }: { name: string; id: string; autoComplete: string; placeholder?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input id={id} name={name} type={show ? "text" : "password"} required minLength={8} autoComplete={autoComplete} placeholder={placeholder} className="input pr-12" />
      <button type="button" onClick={() => setShow(!show)} className="absolute right-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-xl text-mute hover:text-ink" aria-label={show ? "Скрыть пароль" : "Показать пароль"}>
        {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
      </button>
    </div>
  );
}
