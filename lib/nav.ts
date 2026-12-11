import type { Role } from "./types";

export type NavItem = { href: string; label: string; icon: string; badge?: "messages" };
export type NavGroup = { title?: string; items: NavItem[] };

export const NAV: Record<Role, NavGroup[]> = {
  student: [
    { items: [
      { href: "/dashboard", label: "Главная", icon: "home" },
      { href: "/classroom", label: "Мой класс", icon: "class" },
      { href: "/schedule", label: "Расписание", icon: "calendar" },
      { href: "/homework", label: "Домашка", icon: "book" },
      { href: "/grades", label: "Оценки", icon: "grade" },
      { href: "/words", label: "Словарь", icon: "words" },
    ] },
    { title: "Практика", items: [
      { href: "/practice", label: "ИИ-практика", icon: "spark" },
      { href: "/grammar", label: "Справочник", icon: "library" },
      { href: "/clubs", label: "Клубы", icon: "users" },
      { href: "/office-hours", label: "Office hours", icon: "door" },
    ] },
    { title: "Аккаунт", items: [
      { href: "/chat", label: "Сообщения", icon: "chat", badge: "messages" },
      { href: "/progress", label: "Прогресс", icon: "chart" },
      { href: "/wallet", label: "Кошелёк", icon: "wallet" },
      { href: "/help", label: "Помощь", icon: "help" },
    ] },
  ],
  parent: [
    { items: [
      { href: "/parent", label: "Мои дети", icon: "home" },
      { href: "/chat", label: "Сообщения", icon: "chat", badge: "messages" },
      { href: "/help", label: "Помощь", icon: "help" },
    ] },
  ],
  teacher: [
    { items: [
      { href: "/teacher", label: "Сегодня", icon: "home" },
      { href: "/teacher/slots", label: "Моё расписание", icon: "calendar" },
      { href: "/teacher/students", label: "Ученики", icon: "users" },
      { href: "/teacher/lessons", label: "Мои уроки", icon: "builder" },
      { href: "/teacher/review", label: "Проверка работ", icon: "grade" },
      { href: "/teacher/office-hours", label: "Office hours", icon: "door" },
      { href: "/chat", label: "Сообщения", icon: "chat", badge: "messages" },
      { href: "/clubs", label: "Клубы", icon: "class" },
    ] },
  ],
  admin: [
    { items: [
      { href: "/admin", label: "Обзор", icon: "chart" },
      { href: "/admin/users", label: "Пользователи", icon: "users" },
      { href: "/admin/orders", label: "Оплаты", icon: "wallet" },
      { href: "/admin/promo", label: "Промокоды", icon: "grade" },
      { href: "/admin/content", label: "Курсы", icon: "library" },
      { href: "/admin/clubs", label: "Клубы", icon: "class" },
      { href: "/chat", label: "Сообщения", icon: "chat", badge: "messages" },
    ] },
    { title: "Преподавание", items: [
      { href: "/teacher", label: "Сегодня", icon: "home" },
      { href: "/teacher/lessons", label: "Конструктор уроков", icon: "builder" },
      { href: "/teacher/slots", label: "Расписание", icon: "calendar" },
      { href: "/teacher/review", label: "Проверка работ", icon: "book" },
      { href: "/teacher/office-hours", label: "Office hours", icon: "door" },
    ] },
  ],
};

export const MOBILE_TABS: Record<Role, string[]> = {
  student: ["/dashboard", "/classroom", "/schedule", "/words"],
  parent: ["/parent", "/chat", "/help"],
  teacher: ["/teacher", "/teacher/slots", "/teacher/lessons", "/teacher/students"],
  admin: ["/admin", "/admin/users", "/admin/orders", "/teacher"],
};
