import { getSession } from "@/lib/session";
import ScheduleView from "./ScheduleView";

export const metadata = { title: "Расписание" };

export default async function Page({ searchParams }: { searchParams: { teacher?: string } }) {
  const { supabase, user, profile } = await getSession();
  const from = new Date(Date.now() + 60 * 6e4).toISOString();
  const to = new Date(Date.now() + 28 * 864e5).toISOString();
  const [{ data: slots }, { data: lessons }, { data: wallet }, { data: pc }] = await Promise.all([
    supabase.from("slots").select("id, starts_at, duration, teacher_id, teacher:profiles!slots_teacher_id_fkey(id, full_name, specialization)").eq("is_booked", false).gte("starts_at", from).lte("starts_at", to).order("starts_at"),
    supabase.from("lessons").select("id, starts_at, duration, status, kind, content:lesson_content(title), teacher:profiles!lessons_teacher_id_fkey(full_name)").eq("student_id", user.id).order("starts_at", { ascending: false }).limit(40),
    supabase.rpc("my_wallet"),
    profile.profile_course_id ? supabase.from("courses").select("title").eq("id", profile.profile_course_id).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const w = (wallet as { balance: number; scheduled: number } | null) || { balance: 0, scheduled: 0 };
  return (
    <ScheduleView
      tz={profile.timezone || "Asia/Almaty"}
      myTeacher={searchParams.teacher || profile.teacher_id}
      free={w.balance - w.scheduled}
      profileCourse={(pc as { title: string } | null)?.title || null}
      slots={(slots || []) as never}
      lessons={(lessons || []) as never}
    />
  );
}
