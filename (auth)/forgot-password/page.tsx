"use client";
import Link from "next/link";
import { useFormState } from "react-dom";
import { forgotPassword } from "../actions";
import SubmitButton from "@/components/SubmitButton";
import FormMessage from "@/components/FormMessage";

export default function ForgotPage() {
  const [state, action] = useFormState(forgotPassword, undefined);
  return (
    <>
      <h1 className="text-[32px] numeral">Восстановление пароля</h1>
      <p className="mt-2 text-mute">Пришлём ссылку для нового пароля.</p>
      <form action={action} className="mt-8 space-y-4">
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" name="email" type="email" required autoComplete="email" className="input" />
        </div>
        <FormMessage state={state} />
        <SubmitButton className="w-full">Отправить ссылку</SubmitButton>
      </form>
      <p className="mt-6 text-center"><Link href="/login" className="font-semibold hover:underline">← Ко входу</Link></p>
    </>
  );
}
