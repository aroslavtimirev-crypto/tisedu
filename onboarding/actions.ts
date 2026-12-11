"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function finishOnboarding(data: { track: string; goal: string; level: string; timezone: string; phone: string }) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (!["adult", "teen", "ielts", "sat"].includes(data.track)) return { error: "Выберите программу" };
  const { data: course } = await supabase.from("courses").select("id").eq("track", data.track).order("sort").limit(1).maybeSingle();
  const { error } = await supabase
    .from("profiles")
    .update({
      track: data.track,
      goal: data.goal.slice(0, 300),
      level: data.level,
      timezone: data.timezone || "Asia/Almaty",
      phone: data.phone.slice(0, 30) || null,
      course_id: course?.id ?? null,
      onboarded: true,
    })
    .eq("id", user.id);
  if (error) return { error: "Не удалось сохранить. Попробуйте ещё раз" };
  await supabase.rpc("grant_trial");
  redirect("/dashboard?welcome=1");
}
