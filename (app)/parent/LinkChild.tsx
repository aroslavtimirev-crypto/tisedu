"use client";
import { useFormState } from "react-dom";
import { linkChild } from "./actions";
import SubmitButton from "@/components/SubmitButton";
import FormMessage from "@/components/FormMessage";

export default function LinkChild() {
  const [state, action] = useFormState(linkChild, undefined);
  return (
    <form action={action} className="card space-y-4">
      <div>
        <h2 className="h-card">Подключить ребёнка</h2>
        <p className="mt-1 text-[14px] text-mute">Попросите ребёнка открыть «Профиль и настройки» в его кабинете — там есть код для родителя из 6 символов.</p>
      </div>
      <div className="flex gap-2">
        <input name="code" required maxLength={6} className="input max-w-[200px] text-center text-[20px] font-bold uppercase tracking-[.3em]" placeholder="A1B2C3" aria-label="Код ученика" />
        <SubmitButton>Подключить</SubmitButton>
      </div>
      <FormMessage state={state as never} />
    </form>
  );
}
