export type Stats = { lessons: number; streak: number; words: number; learned: number; homework: number; perfect: number; points: number; clubs: number };

export const ACHIEVEMENTS: { id: string; title: string; note: string; done: (s: Stats) => boolean; progress: (s: Stats) => [number, number] }[] = [
  { id: "first", title: "Первый урок", note: "Провести первый урок", done: (s) => s.lessons >= 1, progress: (s) => [Math.min(s.lessons, 1), 1] },
  { id: "ten", title: "10 уроков", note: "Позади 10 уроков", done: (s) => s.lessons >= 10, progress: (s) => [Math.min(s.lessons, 10), 10] },
  { id: "fifty", title: "Полсотни", note: "50 проведённых уроков", done: (s) => s.lessons >= 50, progress: (s) => [Math.min(s.lessons, 50), 50] },
  { id: "week", title: "Неделя подряд", note: "7 дней занятий подряд", done: (s) => s.streak >= 7, progress: (s) => [Math.min(s.streak, 7), 7] },
  { id: "month", title: "Месяц подряд", note: "30 дней подряд", done: (s) => s.streak >= 30, progress: (s) => [Math.min(s.streak, 30), 30] },
  { id: "words100", title: "100 слов", note: "100 слов в словаре", done: (s) => s.words >= 100, progress: (s) => [Math.min(s.words, 100), 100] },
  { id: "learned50", title: "Память", note: "Выучить 50 слов до конца", done: (s) => s.learned >= 50, progress: (s) => [Math.min(s.learned, 50), 50] },
  { id: "hw10", title: "Дисциплина", note: "Сдать 10 домашек", done: (s) => s.homework >= 10, progress: (s) => [Math.min(s.homework, 10), 10] },
  { id: "perfect", title: "Отличник", note: "Домашка на A+", done: (s) => s.perfect >= 1, progress: (s) => [Math.min(s.perfect, 1), 1] },
  { id: "club", title: "Общительный", note: "Сходить в разговорный клуб", done: (s) => s.clubs >= 1, progress: (s) => [Math.min(s.clubs, 1), 1] },
  { id: "points", title: "1000 баллов", note: "Набрать 1000 баллов", done: (s) => s.points >= 1000, progress: (s) => [Math.min(s.points, 1000), 1000] },
];

// «Я могу» — описание навыков по уровням CEFR
export const CAN_DO: Record<string, string[]> = {
  A1: ["Представиться и рассказать о себе", "Заказать еду и спросить цену", "Понять простые вопросы о себе"],
  A2: ["Рассказать о своём дне и хобби", "Объясниться в магазине и аэропорту", "Написать короткое сообщение другу"],
  B1: ["Поддержать разговор на знакомую тему", "Рассказать о поездке и впечатлениях", "Решить бытовую проблему в отеле или банке", "Написать простое письмо по работе"],
  B2: ["Обсуждать новости и отстаивать мнение", "Пройти собеседование на английском", "Смотреть сериалы с английскими субтитрами", "Писать эссе с аргументами"],
  C1: ["Свободно вести переговоры", "Понимать фильмы без субтитров", "Выступать с презентацией", "Писать сложные тексты без ошибок"],
};
export const LEVELS = ["A1", "A2", "B1", "B2", "C1"];
