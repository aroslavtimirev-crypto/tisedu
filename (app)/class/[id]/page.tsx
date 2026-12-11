import { notFound } from "next/navigation";
import { getSession } from "@/lib/session";
import Classroom from "./Classroom";
import type { Step } from "@/lib/exercise";

export const metadata = { title: "Класс" };

export default async function Page({ params }: { params: { id: string } }) {
  const { supabase, user, profile } = await getSession();
  const { data: l } = await supabase
    .from("lessons")
    .select("*, content:lesson_content(title, subtitle, steps), student:profiles!lessons_student_id_fkey(id, full_name, level, goal), teacher:profiles!lessons_teacher_id_fkey(id, full_name)")
    .eq("id", params.id)
    .maybeSingle();
  if (!l) notFound();
  const isTeacher = l.teacher_id === user.id || profile.role === "admin";
  const role = isTeacher ? "teacher" : profile.role === "parent" ? "parent" : "student";
  return (
    <Classroom
      lesson={{
        id: l.id,
        status: l.status,
        starts_at: l.starts_at,
        duration: l.duration,
        state: l.state || {},
        report: l.report,
        rating: l.rating,
        points: l.points,
        max_points: l.max_points,
        mistakes: l.mistakes || [],
        student_rating: l.student_rating,
        student_comment: l.student_comment,
      }}
      title={l.content?.title || "Свободный урок"}
      subtitle={l.content?.subtitle || null}
      steps={(l.content?.steps || []) as Step[]}
      role={role}
      me={{ id: user.id, name: profile.full_name }}
      student={{ id: l.student?.id || l.student_id, name: l.student?.full_name || "Ученик", level: l.student?.level || null, goal: l.student?.goal || null }}
      teacher={{ id: l.teacher?.id || l.teacher_id, name: l.teacher?.full_name || "Преподаватель" }}
      tz={profile.timezone || "Asia/Almaty"}
      jitsi={process.env.NEXT_PUBLIC_JITSI_DOMAIN || "meet.jit.si"}
    />
  );
}
