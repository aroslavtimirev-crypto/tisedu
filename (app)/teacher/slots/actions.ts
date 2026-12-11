"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function addSlots(times: string[]) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Войдите" };
  const rows = times
    .map((t) => new Date(t))
    .filter((d) => !isNaN(d.getTime()) && d.getTime() > Date.now())
    .slice(0, 200)
    .map((d) => ({ teacher_id: user.id, starts_at: d.toISOString() }));
  if (!rows.length) return { error: "Выберите время в будущем" };
  const { error } = await supabase.from("slots").upsert(rows, { onConflict: "teacher_id,starts_at", ignoreDuplicates: true });
  if (error) return { error: error.message };
  revalidatePath("/teacher/slots");
  return { ok: rows.length };
}

export async function deleteSlot(id: string) {
  const supabase = createClient();
  const { error } = await supabase.from("slots").delete().eq("id", id).eq("is_booked", false);
  if (error) return { error: error.message };
  revalidatePath("/teacher/slots");
  return { ok: true };
}
