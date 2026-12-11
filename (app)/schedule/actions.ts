"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function bookSlot(slotId: string, kind: "main" | "profile" = "main", weeks = 1) {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("book_slot", { p_slot: slotId, p_kind: kind, p_weeks: weeks });
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: true, booked: (data as number) || 1 };
}

export async function cancelLesson(lessonId: string) {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("cancel_lesson", { p_lesson: lessonId });
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: true, status: data as string };
}

export async function rescheduleLesson(lessonId: string, slotId: string) {
  const supabase = createClient();
  const { error } = await supabase.rpc("reschedule_lesson", { p_lesson: lessonId, p_slot: slotId });
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}
