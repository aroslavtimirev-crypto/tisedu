"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type S = { error?: string; ok?: string } | undefined;

export async function updateProfile(_: S, fd: FormData): Promise<S> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Войдите в аккаунт" };
  const full_name = String(fd.get("full_name") || "").trim();
  if (full_name.length < 2) return { error: "Введите имя" };
  const patch: Record<string, unknown> = {
    full_name,
    phone: String(fd.get("phone") || "").trim() || null,
    timezone: String(fd.get("timezone") || "Asia/Almaty"),
    goal: String(fd.get("goal") || "").trim().slice(0, 300) || null,
  };
  if (fd.has("bio")) patch.bio = String(fd.get("bio") || "").trim().slice(0, 600) || null;
  if (fd.has("specialization")) patch.specialization = String(fd.get("specialization") || "").trim().slice(0, 120) || null;
  if (fd.has("video_url")) {
    const v = String(fd.get("video_url") || "").trim();
    patch.video_url = v.startsWith("https://") ? v.slice(0, 300) : null;
  }
  const track = String(fd.get("track") || "");
  if (["adult", "teen", "ielts", "sat"].includes(track)) {
    const { data: me } = await supabase.from("profiles").select("track").eq("id", user.id).single();
    if (me?.track !== track) {
      const { data: c } = await supabase.from("courses").select("id").eq("track", track).order("sort").limit(1).maybeSingle();
      patch.track = track;
      patch.course_id = c?.id ?? null;
    }
  }
  const { error } = await supabase.from("profiles").update(patch).eq("id", user.id);
  if (error) return { error: "Не удалось сохранить" };
  revalidatePath("/", "layout");
  return { ok: "Сохранено" };
}

export async function changePassword(_: S, fd: FormData): Promise<S> {
  const password = String(fd.get("password") || "");
  if (password.length < 8) return { error: "Пароль должен быть не короче 8 символов" };
  const supabase = createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message };
  return { ok: "Пароль изменён" };
}
