"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function gradeHomework(id: string, grade: string | null, comment: string) {
  const supabase = createClient();
  const { error } = await supabase.rpc("grade_homework", { p_hw: id, p_grade: grade, p_comment: comment });
  if (error) return { error: error.message };
  revalidatePath("/teacher/review");
  return { ok: true };
}
