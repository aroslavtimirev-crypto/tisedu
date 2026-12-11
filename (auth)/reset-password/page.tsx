"use client";
import { useFormState } from "react-dom";
import { resetPassword } from "../actions";
import SubmitButton from "@/components/SubmitButton";
import FormMessage from "@/components/FormMessage";
import PasswordInput from "@/components/PasswordInput";

export default function ResetPage() {
  const [state, action] = useFormState(resetPassword, undefined);
  return (
    <>
      <h1 className="text-[32px] numeral">Новый пароль</h1>
      <form action={action} className="mt-8 space-y-4">
        <div>
          <label htmlFor="password" className="label">Пароль</label>
          <PasswordInput id="password" name="password" autoComplete="new-password" placeholder="Не короче 8 символов" />
        </div>
        <div>
          <label htmlFor="password2" className="label">Повторите пароль</label>
          <PasswordInput id="password2" name="password2" autoComplete="new-password" />
        </div>
        <FormMessage state={state} />
        <SubmitButton className="w-full">Сохранить и войти</SubmitButton>
      </form>
    </>
  );
}
