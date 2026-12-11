"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/session";
import { sanitizeSteps, sanitizeWords, COVERS, LEVELS, type Draft } from "@/lib/builder";

export async function saveLibraryLesson(d: Draft): Promise<{ error?: string; id?: string }> {
  const { supabase, user } = await requireRole(["teacher", "admin"]);
  const steps = sanitizeSteps(d.steps);
  if (!d.title?.trim()) return { error: "Добавьте название урока" };
  if (!steps.length) return { error: "В уроке нет ни одного заполненного задания" };
  const row = {
    title: d.title.trim().slice(0, 120),
    subtitle: (d.subtitle || "").trim().slice(0, 160),
    level: LEVELS.includes(d.level) ? d.level : "B1",
    cover: d.cover in COVERS ? d.cover : "violet",
    steps,
    homework: sanitizeSteps(d.homework),
    words: sanitizeWords(d.words),
    ai_generated: !!d.ai_generated,
  };
  if (d.id) {
    const { data, error } = await supabase.from("lesson_content").update(row).eq("id", d.id).eq("owner_id", user.id).select("id").maybeSingle();
    if (error) return { error: error.message };
    if (!data) return { error: "Урок не найден или принадлежит другому преподавателю" };
    revalidatePath("/teacher/lessons");
    return { id: d.id };
  }
  const { data, error } = await supabase.from("lesson_content").insert({ ...row, owner_id: user.id }).select("id").single();
  if (error) return { error: error.message };
  revalidatePath("/teacher/lessons");
  return { id: data.id };
}

export async function deleteLibraryLesson(id: string) {
  const { supabase, user } = await requireRole(["teacher", "admin"]);
  await supabase.from("lesson_content").delete().eq("id", id).eq("owner_id", user.id);
  revalidatePath("/teacher/lessons");
  redirect("/teacher/lessons");
}

export async function copyToLibrary(id: string) {
  const { supabase, user } = await requireRole(["teacher", "admin"]);
  const { data: src } = await supabase.from("lesson_content").select("title, subtitle, level, cover, steps, homework, words").eq("id", id).single();
  if (!src) return;
  const { data } = await supabase.from("lesson_content").insert({ ...src, title: `${src.title} (копия)`, level: src.level || "B1", owner_id: user.id }).select("id").single();
  revalidatePath("/teacher/lessons");
  if (data) redirect(`/teacher/lessons/${data.id}`);
}

export async function assignAsHomework(studentId: string, contentId: string, days: number) {
  const { supabase } = await requireRole(["teacher", "admin"]);
  const { error } = await supabase.rpc("assign_homework", { p_student: studentId, p_content: contentId, p_days: days });
  if (error) return { error: error.message };
  revalidatePath("/teacher/students");
  return { ok: true };
}

export async function putOnLesson(lessonId: string, contentId: string) {
  const { supabase } = await requireRole(["teacher", "admin"]);
  const { error } = await supabase.rpc("set_lesson_content", { p_lesson: lessonId, p_content: contentId });
  if (error) return { error: error.message };
  revalidatePath("/teacher");
  return { ok: true };
}
