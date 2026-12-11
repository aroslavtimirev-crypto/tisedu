import { requireRole } from "@/lib/session";
import type { Step } from "@/lib/exercise";
import ReviewList from "./ReviewList";

export const metadata = { title: "Проверка работ" };

export default async function Page() {
  const { supabase, user, profile } = await requireRole(["teacher", "admin"]);
  const { data: ls } = await supabase.from("lessons").select("id").eq("teacher_id", user.id).limit(2000);
  const ids = (ls || []).map((l) => l.id);
  // домашки с уроков + заданные напрямую из конструктора
  const scope = ids.length ? `teacher_id.eq.${user.id},lesson_id.in.(${ids.join(",")})` : `teacher_id.eq.${user.id}`;
  const { data } = await supabase.from("homework").select("id, title, steps, state, points, max_points, grade, teacher_comment, reviewed, completed_at, student:profiles!homework_student_id_fkey(full_name)").or(scope).eq("status", "done").order("completed_at", { ascending: false }).limit(100);
  const items = ((data || []) as unknown as { id: string; title: string; steps: Step[]; state: Record<string, unknown>; points: number; max_points: number; grade: string | null; teacher_comment: string | null; reviewed: boolean; completed_at: string; student: { full_name: string } | null }[]).map((h) => ({
    ...h,
    needs: h.steps.some((s) => s.kind === "write" || s.kind === "record"),
  }));
  return <ReviewList items={items} tz={profile.timezone || "Asia/Almaty"} />;
}
