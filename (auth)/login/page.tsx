"use client";
import Link from "next/link";
import { useFormState } from "react-dom";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { signIn } from "../actions";
import SubmitButton from "@/components/SubmitButton";
import FormMessage from "@/components/FormMessage";
import PasswordInput from "@/components/PasswordInput";

function LoginForm() {
  const [state, action] = useFormState(signIn, undefined);
  const sp = useSearchParams();
  const linkErr = sp.get("error") === "link" ? { error: "Ссылка устарела или уже использована. Войдите или запросите новую." } : undefined;
  return (
    <>
      <h1 className="text-[46px] leading-none">С возвращением</h1>
      <p className="mt-2 text-mute">Войдите, чтобы продолжить обучение.</p>
      <form action={action} className="mt-8 space-y-4">
        <input type="hidden" name="next" value={sp.get("next") || "/dashboard"} />
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" name="email" type="email" required autoComplete="email" className="input" placeholder="you@example.com" />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="password" className="label">Пароль</label>
            <Link href="/forgot-password" className="mb-1.5 text-sm font-semibold text-cobalt hover:underline">Забыли пароль?</Link>
          </div>
          <PasswordInput id="password" name="password" autoComplete="current-password" />
        </div>
        <FormMessage state={state || linkErr} />
        <SubmitButton className="w-full">Войти</SubmitButton>
      </form>
      <p className="mt-6 text-center text-mute">
        Нет аккаунта? <Link href="/register" className="font-semibold text-ink underline-offset-4 hover:underline">Зарегистрироваться</Link>
      </p>
    </>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
