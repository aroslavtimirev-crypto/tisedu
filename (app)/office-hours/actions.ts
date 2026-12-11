"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function bookOfficeHour(oh: string, start: string, topic: string) {
  const supabase = createClient();
  const { error } = await supabase.rpc("book_office_hour", { p_oh: oh, p_start: start, p_topic: topic });
  if (error) return { error: error.message };
  revalidatePath("/office-hours");
  return { ok: true };
}

export async function cancelOfficeHour(id: string) {
  const supabase = createClient();
  const { error } = await supabase.from("office_hour_bookings").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/office-hours");
  return { ok: true };
}

export async function createOfficeHours(data: { date: string; time: string; duration: number; slot: number; title: string; note: string; weeks: number; tzOffset: number }) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Войдите" };
  const base = new Date(`${data.date}T${data.time}:00Z`).getTime() + data.tzOffset * 6e4;
  if (isNaN(base) || base < Date.now()) return { error: "Выберите время в будущем" };
  const rows = Array.from({ length: Math.min(Math.max(data.weeks, 1), 12) }, (_, i) => ({
    host_id: user.id,
    starts_at: new Date(base + i * 7 * 864e5).toISOString(),
    duration: data.duration,
    slot_minutes: data.slot,
    title: data.title.trim() || "Office hours",
    note: data.note.trim() || null,
  }));
  const { error } = await supabase.from("office_hours").insert(rows);
  if (error) return { error: error.message };
  revalidatePath("/teacher/office-hours");
  return { ok: rows.length };
}

export async function deleteOfficeHours(id: string) {
  const supabase = createClient();
  await supabase.from("office_hours").delete().eq("id", id);
  revalidatePath("/teacher/office-hours");
}
