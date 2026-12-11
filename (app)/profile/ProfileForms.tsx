"use client";
import Link from "next/link";
import { useFormState } from "react-dom";
import { Check, Send, Users } from "lucide-react";
import { updateProfile, changePassword } from "./actions";
import SubmitButton from "@/components/SubmitButton";
import FormMessage from "@/components/FormMessage";
import PasswordInput from "@/components/PasswordInput";
import { TRACKS, type Profile } from "@/lib/types";
import { initials } from "@/lib/format";

const ZONES = ["Asia/Almaty", "Asia/Aqtobe", "Europe/Moscow", "Europe/London", "Asia/Tashkent", "Asia/Dubai", "Europe/Berlin", "America/New_York"];
const ROLE_RU = { student: "Ученик", teacher: "Преподаватель", admin: "Администратор", parent: "Родитель" };

export default function ProfileForms({ profile, email, bot }: { profile: Profile; email: string; bot: string | null }) {
  const [s1, a1] = useFormState(updateProfile, undefined);
  const [s2, a2] = useFormState(changePassword, undefined);
  const zones = Array.from(new Set([profile.timezone || "Asia/Almaty", ...ZONES]));
  const isStaff = profile.role === "teacher" || profile.role === "admin";
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center gap-4">
        <span className="grid h-16 w-16 place-items-center rounded-2xl bg-ink text-xl font-bold text-white">{initials(profile.full_name)}</span>
        <div>
          <h1 className="text-[28px] font-bold tracking-tightest">{profile.full_name}</h1>
          <p className="text-mute">{email} · {ROLE_RU[profile.role]}</p>
        </div>
      </div>

      <section id="telegram" className="card flex flex-wrap items-center gap-5">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#229ED9] text-white"><Send className="h-5 w-5" /></span>
        <div className="min-w-[220px] flex-1">
          <b className="block text-[16px]">Уведомления в Telegram</b>
          <p className="text-[14px] text-mute">Напоминания за 24 часа и за час до урока, новая домашка, отчёты и сообщения.</p>
        </div>
        {profile.telegram_chat_id ? (
          <span className="flex items-center gap-2 rounded-full bg-mint-soft px-4 py-2 text-[14px] font-semibold text-mint"><Check className="h-4 w-4" /> Подключено</span>
        ) : bot ? (
          <a href={`https://t.me/${bot}?start=${profile.telegram_code}`} target="_blank" rel="noreferrer" className="btn-primary">Подключить Telegram</a>
        ) : (
          <span className="text-[13px] text-mute">Скоро будет доступно</span>
        )}
      </section>

      {profile.role === "student" && (
        <section className="card flex flex-wrap items-center gap-5">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-paper"><Users className="h-5 w-5" /></span>
          <div className="min-w-[220px] flex-1">
            <b className="block text-[16px]">Код для родителя</b>
            <p className="text-[14px] text-mute">Родитель регистрируется как «Я родитель» и вводит этот код — он увидит расписание, оценки и отчёты и сможет оплачивать уроки.</p>
          </div>
          <span className="rounded-2xl bg-paper px-5 py-3 text-[22px] font-bold tracking-[.3em]">{profile.invite_code}</span>
        </section>
      )}

      <form action={a1} className="card space-y-4">
        <h2 className="h-card">Личные данные</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label htmlFor="full_name" className="label">Имя и фамилия</label><input id="full_name" name="full_name" defaultValue={profile.full_name} className="input" required /></div>
          <div><label htmlFor="phone" className="label">Телефон</label><input id="phone" name="phone" defaultValue={profile.phone || ""} className="input" inputMode="tel" /></div>
          <div><label htmlFor="timezone" className="label">Часовой пояс</label><select id="timezone" name="timezone" defaultValue={profile.timezone || "Asia/Almaty"} className="input">{zones.map((z) => <option key={z} value={z}>{z.replace("_", " ")}</option>)}</select></div>
          {profile.role === "student" && (
            <div><label htmlFor="track" className="label">Программа</label><select id="track" name="track" defaultValue={profile.track || "adult"} className="input">{Object.entries(TRACKS).map(([k, v]) => <option key={k} value={k}>{v.name}</option>)}</select></div>
          )}
        </div>
        {profile.role === "student" && <div><label htmlFor="goal" className="label">Цель</label><input id="goal" name="goal" defaultValue={profile.goal || ""} className="input" /></div>}
        {isStaff && (
          <>
            <div><label htmlFor="specialization" className="label">Специализация (видят ученики)</label><input id="specialization" name="specialization" defaultValue={profile.specialization || ""} className="input" placeholder="Например: IELTS 8.0, разговорный английский, CELTA" /></div>
            <div><label htmlFor="video_url" className="label">Видео-знакомство (ссылка YouTube)</label><input id="video_url" name="video_url" defaultValue={profile.video_url || ""} className="input" placeholder="https://youtu.be/..." /></div>
            <div><label htmlFor="bio" className="label">О себе</label><textarea id="bio" name="bio" rows={4} defaultValue={profile.bio || ""} className="input py-3" /></div>
          </>
        )}
        <FormMessage state={s1} />
        <SubmitButton>Сохранить</SubmitButton>
      </form>

      {profile.role === "student" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Link href="/teachers" className="card transition hover:border-ink/25"><b className="block">Сменить преподавателя</b><span className="text-[14px] text-mute">История и оценки сохранятся</span></Link>
          <Link href="/progress" className="card transition hover:border-ink/25"><b className="block">Профиль обучения B1+</b><span className="text-[14px] text-mute">Музыка, философия, бизнес</span></Link>
        </div>
      )}

      <form action={a2} className="card space-y-4">
        <h2 className="h-card">Пароль</h2>
        <div><label htmlFor="password" className="label">Новый пароль</label><PasswordInput id="password" name="password" autoComplete="new-password" placeholder="Не короче 8 символов" /></div>
        <FormMessage state={s2} />
        <SubmitButton variant="btn-ghost">Изменить пароль</SubmitButton>
      </form>
    </div>
  );
}
