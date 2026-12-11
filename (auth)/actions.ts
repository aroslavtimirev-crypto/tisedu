"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";

export type FormState = { error?: string; ok?: string } | undefined;

function site() {
  const env = process.env.NEXT_PUBLIC_SITE_URL;
  if (env) return env.replace(/\/$/, "");
  const h = headers();
  return `${h.get("x-forwarded-proto") || "https"}://${h.get("host")}`;
}

function ruError(msg: string) {
  if (/Invalid login credentials/i.test(msg)) return "Неверный email или пароль";
  if (/already registered|already been registered/i.test(msg)) return "Этот email уже зарегистрирован. Войдите или восстановите пароль";
  if (/Email not confirmed/i.test(msg)) return "Подтвердите email: мы отправили письмо со ссылкой";
  if (/Password should be at least/i.test(msg)) return "Пароль должен быть не короче 8 символов";
  if (/rate limit/i.test(msg)) return "Слишком много попыток. Подождите минуту";
  return msg;
}

export async function signUp(_: FormState, fd: FormData): Promise<FormState> {
  const full_name = String(fd.get("full_name") || "").trim();
  const email = String(fd.get("email") || "").trim().toLowerCase();
  const password = String(fd.get("password") || "");
  if (full_name.length < 2) return { error: "Введите имя" };
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: "Проверьте email" };
  if (password.length < 8) return { error: "Пароль должен быть не короче 8 символов" };
  if (!fd.get("agree")) return { error: "Нужно согласие с условиями и обработкой данных" };

  const ref = String(fd.get("ref") || "").trim().slice(0, 20);
  const account = fd.get("account") === "parent" ? "parent" : "student";
  const supabase = createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name, ref, account }, emailRedirectTo: `${site()}/auth/callback?next=${account === "parent" ? "/parent" : "/onboarding"}` },
  });
  if (error) return { error: ruError(error.message) };
  if (data.user && data.user.identities && data.user.identities.length === 0)
    return { error: "Этот email уже зарегистрирован. Войдите или восстановите пароль" };
  if (!data.session) return { ok: `Почти готово! Мы отправили письмо на ${email}. Откройте ссылку в нём, чтобы подтвердить аккаунт.` };
  redirect(account === "parent" ? "/parent" : "/onboarding");
}

export async function signIn(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") || "").trim().toLowerCase();
  const password = String(fd.get("password") || "");
  const next = String(fd.get("next") || "/dashboard");
  const supabase = createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: ruError(error.message) };
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
}

export async function forgotPassword(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") || "").trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: "Проверьте email" };
  const supabase = createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${site()}/auth/callback?next=/reset-password` });
  if (error) return { error: ruError(error.message) };
  return { ok: "Если такой аккаунт есть, письмо со ссылкой для сброса пароля уже в пути. Проверьте и папку «Спам»." };
}

export async function resetPassword(_: FormState, fd: FormData): Promise<FormState> {
  const password = String(fd.get("password") || "");
  if (password.length < 8) return { error: "Пароль должен быть не короче 8 символов" };
  if (password !== String(fd.get("password2") || "")) return { error: "Пароли не совпадают" };
  const supabase = createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: ruError(error.message) };
  redirect("/dashboard");
}

export async function signOut() {
  const supabase = createClient();
  await supabase.auth.signOut();
  redirect("/");
}
