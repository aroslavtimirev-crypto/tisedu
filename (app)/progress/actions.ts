"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function chooseProfile(courseId: string) {
  const supabase = createClient();
  const { error } = await supabase.rpc("choose_profile", { p_course: courseId });
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}
