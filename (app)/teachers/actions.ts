"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function chooseTeacher(id: string) {
  const supabase = createClient();
  const { error } = await supabase.rpc("choose_teacher", { p_teacher: id });
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  redirect("/schedule?teacher=" + id);
}
