"use client";
import Link from "next/link";
import { Suspense, useState } from "react";
import { useFormState } from "react-dom";
import { useSearchParams } from "next/navigation";
import clsx from "clsx";
import { Gift } from "lucide-react";
import { signUp } from "../actions";
import SubmitButton from "@/components/SubmitButton";
import FormMessage from "@/components/FormMessage";
import PasswordInput from "@/components/PasswordInput";

function Form() {
  const [state, action] = useFormState(signUp, undefined);
  const sp = useSearchParams();
  const ref = sp.get("ref") || "";
  const [account, setAccount] = useState<"student" | "parent">(sp.get("account") === "parent" ? "parent" : "student");
  if (state?.ok)
    return (
      <>
        <h1 className="text-[46px] leading-none">Проверьте почту</h1>
        <div className="mt-6"><FormMessage state={state} /></div>
        <p className="mt-6 text-mute">Не пришло письмо? Проверьте «Спам» или <Link href="/register" className="font-semibold text-ink hover:underline">попробуйте ещё раз</Link>.</p>
      </>
    );
  return (
    <>
      <h1 className="text-[34px] numeral leading-tight">Создайте аккаунт</h1>
      <p className="mt-2 text-mute">2 минуты — личный кабинет, тест уровня и пробный урок в подарок.</p>
      {ref && <p className="mt-4 flex items-center gap-2 rounded-2xl bg-gold-soft px-4 py-3 text-[14px] font-semibold"><Gift className="h-4 w-4 text-gold" /> Вас пригласил друг: +1 урок после первой оплаты</p>}
      <div className="mt-6 grid grid-cols-2 gap-1 rounded-2xl bg-paper-2 p-1" role="radiogroup" aria-label="Тип аккаунта">
        {(["student", "parent"] as const).map((a) => (
          <button key={a} type="button" onClick={() => setAccount(a)} className={clsx("rounded-xl py-2.5 text-[14px] font-semibold transition", account === a ? "bg-white shadow-sm" : "text-mute")}>{a === "student" ? "Я ученик" : "Я родитель"}</button>
        ))}
      </div>
      <form action={action} className="mt-5 space-y-4">
        <input type="hidden" name="ref" value={ref} />
        <input type="hidden" name="account" value={account} />
        <div>
          <label htmlFor="full_name" className="label">Имя и фамилия</label>
          <input id="full_name" name="full_name" required autoComplete="name" className="input" placeholder={account === "parent" ? "Айгерим Нурланова" : "Алия Нурланова"} />
        </div>
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" name="email" type="email" required autoComplete="email" className="input" placeholder="you@example.com" />
        </div>
        <div>
          <label htmlFor="password" className="label">Пароль</label>
          <PasswordInput id="password" name="password" autoComplete="new-password" placeholder="Не короче 8 символов" />
        </div>
        <label className="flex gap-3 text-[13px] text-mute">
          <input type="checkbox" name="agree" required className="mt-0.5 h-5 w-5 flex-none accent-ink" />
          <span>Принимаю <Link href="/terms" className="font-semibold text-ink underline">условия оферты</Link> и даю согласие на <Link href="/privacy" className="font-semibold text-ink underline">обработку персональных данных</Link>. Если ученику нет 18 лет, согласие даёт родитель.</span>
        </label>
        <FormMessage state={state} />
        <SubmitButton className="w-full">Зарегистрироваться</SubmitButton>
      </form>
      <p className="mt-6 text-center text-mute">Уже есть аккаунт? <Link href="/login" className="font-semibold text-ink underline-offset-4 hover:underline">Войти</Link></p>
    </>
  );
}

export default function RegisterPage() {
  return <Suspense><Form /></Suspense>;
}
