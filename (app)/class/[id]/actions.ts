"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type Mistake = { wrong: string; right: string; note?: string };

export async function completeLesson(id: string, status: "done" | "missed", report: string, rating: number | null, mistakes: Mistake[] = []) {
  const supabase = createClient();
  const clean = mistakes.filter((m) => m.wrong.trim() && m.right.trim()).slice(0, 40).map((m) => ({ wrong: m.wrong.trim().slice(0, 300), right: m.right.trim().slice(0, 300), note: (m.note || "").trim().slice(0, 300) || undefined }));
  const { error } = await supabase.rpc("complete_lesson", { p_lesson: id, p_status: status, p_report: report.slice(0, 3000), p_rating: rating, p_mistakes: clean });
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function rateLesson(id: string, rating: number, comment: string) {
  const supabase = createClient();
  const { error } = await supabase.rpc("rate_lesson", { p_lesson: id, p_rating: rating, p_comment: comment });
  if (error) return { error: error.message };
  revalidatePath(`/lessons/${id}`);
  return { ok: true };
}
