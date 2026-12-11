"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import clsx from "clsx";
import { LogOut, Menu, Settings, Wallet, X } from "lucide-react";
import Logo from "../Logo";
import Icon from "./Icon";
import Bell, { type Notif } from "./Bell";
import { NAV, MOBILE_TABS } from "@/lib/nav";
import { initials, plural } from "@/lib/format";
import { signOut } from "@/app/(auth)/actions";
import type { Role } from "@/lib/types";

type Props = { role: Role; name: string; userId: string; free: number | null; unreadMessages: number; notifications: Notif[]; children: React.ReactNode };

const ROLE_RU: Record<Role, string> = { student: "Ученик", teacher: "Преподаватель", admin: "Администратор", parent: "Родитель" };

export default function AppShell({ role, name, userId, free, unreadMessages, notifications, children }: Props) {
  const path = usePathname();
  const [more, setMore] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => setMore(false), [path]);
  useEffect(() => {
    const h = (e: MouseEvent) => menuRef.current && !menuRef.current.contains(e.target as Node) && setMenu(false);
    document.addEventListener("click", h);
    return () => document.removeEventListener("click", h);
  }, []);
  const groups = NAV[role];
  const all = groups.flatMap((g) => g.items);
  const isActive = (href: string) => path === href || (!["/teacher", "/admin"].includes(href) && path.startsWith(href + "/"));
  const home = all[0].href;

  const NavList = ({ onDark = true }: { onDark?: boolean }) => (
    <nav className="space-y-6" aria-label="Разделы">
      {groups.map((g, gi) => (
        <div key={gi}>
          {g.title && <p className="mb-2 px-3 text-[10px] font-medium uppercase tracking-[.22em] text-mute">{g.title}</p>}
          <ul className="space-y-0.5">
            {g.items.map((it) => {
              const on = isActive(it.href);
              return (
                <li key={it.href}>
                  <Link
                    href={it.href}
                    className={clsx("group relative flex min-h-[40px] items-center gap-3 px-3 text-[14px] transition-colors", on ? "font-medium text-cobalt" : "text-ink/70 hover:text-ink")}
                  >
                    {on && <motion.span layoutId={onDark ? "nav-marker" : "nav-marker-m"} className="absolute inset-y-1.5 left-0 w-[2px] bg-cobalt" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
                    <Icon name={it.icon} className={clsx("h-[17px] w-[17px] flex-none transition-colors", on ? "text-cobalt" : "text-ink/40 group-hover:text-ink/70")} />
                    <span className="relative flex-1">{it.label}</span>
                    {it.badge === "messages" && unreadMessages > 0 && (
                      <span className="grid h-5 min-w-5 place-items-center relative rounded-full bg-cobalt px-1.5 text-[10.5px] font-semibold text-paper">{unreadMessages}</span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen lg:pl-[260px]">
      {/* Сайдбар */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[260px] flex-col border-r border-line bg-paper px-5 pb-5 pt-7 lg:flex">
        <Logo href={home} />
        <div className="hairline my-7" />
        <div className="no-scrollbar -mx-2 flex-1 overflow-y-auto px-2">
          <NavList />
        </div>
        {role === "student" && free !== null && (
          <Link href="/wallet" className="group mt-4 block border-t border-line pt-4">
            <span className="eyebrow">Баланс</span>
            <span className="mt-1 flex items-baseline gap-2">
              <b className="numeral text-[38px] leading-none text-cobalt">{free}</b> <span className="text-[13px] text-ink/70">{plural(free, "урок", "урока", "уроков")}</span>
            </span>
            <span className={clsx("mt-2 inline-flex text-[12px] font-medium", free <= 2 ? "text-cobalt" : "text-mute group-hover:text-cobalt")}>Пополнить →</span>
          </Link>
        )}
      </aside>

      {/* Верхняя панель */}
      <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1180px] items-center gap-3 px-4 sm:px-8">
          <div className="lg:hidden"><Logo href={home} full={false} /></div>
          <div className="flex-1" />
          {role === "student" && free !== null && (
            <Link href="/wallet" className={clsx("hidden items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold sm:flex lg:hidden", free > 0 ? "border border-line bg-white" : "bg-coral-soft text-coral")}>
              <Wallet className="h-4 w-4" /> {free}
            </Link>
          )}
          <Bell userId={userId} initial={notifications} />
          <div className="relative" ref={menuRef}>
            <button onClick={() => setMenu(!menu)} className="flex items-center gap-3 rounded-[3px] py-1 pl-1 pr-2 transition hover:bg-stone/50" aria-label="Меню профиля" aria-expanded={menu}>
              <span className="grid h-9 w-9 place-items-center rounded-full bg-cobalt font-serif text-[15px] font-medium text-paper">{initials(name)}</span>
              <span className="hidden text-left leading-tight sm:block">
                <b className="block max-w-[160px] truncate text-[14px]">{name || "Профиль"}</b>
                <span className="text-[12px] text-mute">{ROLE_RU[role]}</span>
              </span>
            </button>
            <AnimatePresence>
              {menu && (
                <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="absolute right-0 top-12 w-60 rounded-[4px] border border-line bg-white p-1.5 shadow-pop">
                  <Link href="/profile" onClick={() => setMenu(false)} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[14px] font-medium hover:bg-paper"><Settings className="h-4 w-4" /> Профиль и настройки</Link>
                  {role === "student" && <Link href="/wallet" onClick={() => setMenu(false)} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[14px] font-medium hover:bg-paper"><Wallet className="h-4 w-4" /> Кошелёк</Link>}
                  <form action={signOut}>
                    <button className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[14px] font-medium text-coral hover:bg-coral-soft"><LogOut className="h-4 w-4" /> Выйти</button>
                  </form>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1180px] px-4 pb-28 pt-6 sm:px-8 lg:pb-16 lg:pt-10">{children}</main>

      {/* Мобильное нижнее меню */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden" aria-label="Быстрое меню">
        <div className="grid grid-cols-5">
          {MOBILE_TABS[role].map((href) => {
            const it = all.find((x) => x.href === href)!;
            if (!it) return null;
            const on = isActive(href);
            return (
              <Link key={href} href={href} className={clsx("relative flex min-h-[58px] flex-col items-center justify-center gap-1 text-[10.5px] font-medium tracking-wide", on ? "text-cobalt" : "text-mute")}>
                {on && <span className="absolute inset-x-6 top-0 h-[2px] bg-cobalt" />}
                <Icon name={it.icon} className="h-[19px] w-[19px]" />
                {it.label.replace("Моё расписание", "Расписание")}
              </Link>
            );
          })}
          <button onClick={() => setMore(true)} className="flex min-h-[58px] flex-col items-center justify-center gap-1 text-[10.5px] font-medium tracking-wide text-mute">
            <Menu className="h-[19px] w-[19px]" /> Ещё
          </button>
        </div>
      </nav>
      <AnimatePresence>
        {more && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-sm lg:hidden" onClick={() => setMore(false)}>
            <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", damping: 30, stiffness: 300 }} className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-[8px] bg-paper p-6 pb-10" onClick={(e) => e.stopPropagation()}>
              <div className="mb-4 flex items-center justify-between">
                <b className="font-serif text-[24px] font-medium">Все разделы</b>
                <button onClick={() => setMore(false)} className="grid h-10 w-10 place-items-center rounded-full bg-paper" aria-label="Закрыть"><X className="h-5 w-5" /></button>
              </div>
              <NavList onDark={false} />
              <Link href="/profile" className="mt-4 flex items-center gap-3 rounded-xl px-3 py-3 font-medium hover:bg-paper"><Settings className="h-[18px] w-[18px]" /> Профиль и настройки</Link>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
