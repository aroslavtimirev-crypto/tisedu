"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function commentHomework(id: string, comment: string) {
  const supabase = createClient();
  const { error } = await supabase.from("homework").update({ teacher_comment: comment.slice(0, 1000) || null }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/teacher/students");
  return { ok: true };
}
