export type Role = "student" | "teacher" | "admin" | "parent";
export type Track = "adult" | "teen" | "ielts" | "sat";

export type Profile = {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  role: Role;
  track: Track | null;
  goal: string | null;
  level: string | null;
  timezone: string | null;
  teacher_id: string | null;
  course_id: string | null;
  bio: string | null;
  onboarded: boolean;
  streak: number;
  last_active: string | null;
  points: number;
  created_at: string;
  specialization?: string | null;
  video_url?: string | null;
  profile_course_id?: string | null;
  streak_freezes?: number;
  referral_code?: string | null;
  invite_code?: string | null;
  telegram_chat_id?: number | null;
  telegram_code?: string | null;
  trial_granted?: boolean;
};

export type LessonStatus = "scheduled" | "done" | "cancelled" | "late_cancel" | "missed";

export type Lesson = {
  id: string;
  student_id: string;
  teacher_id: string;
  slot_id: string | null;
  content_id: string | null;
  starts_at: string;
  duration: number;
  status: LessonStatus;
  state: Record<string, unknown>;
  points: number;
  max_points: number;
  notes: string | null;
  report: string | null;
  rating: number | null;
};

export const TRACKS: Record<Track, { name: string; note: string }> = {
  adult: { name: "Взрослые", note: "Разговорный английский для работы и жизни" },
  teen: { name: "Подростки", note: "Для школьников 13–17 лет" },
  ielts: { name: "IELTS", note: "Подготовка к экзамену IELTS" },
  sat: { name: "SAT", note: "Reading & Writing для поступления в США" },
};

export const STATUS_RU: Record<LessonStatus, string> = {
  scheduled: "Запланирован",
  done: "Проведён",
  cancelled: "Отменён",
  late_cancel: "Поздняя отмена",
  missed: "Неявка",
};
