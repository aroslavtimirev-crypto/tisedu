"use server";
import { revalidatePath } from "next/cache";
import { sanitizeSteps, sanitizeWords } from "@/lib/builder";
import { createClient } from "@/lib/supabase/server";

async function admin() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: me } = await supabase.from("profiles").select("role").eq("id", user?.id || "").maybeSingle();
  if (me?.role !== "admin") throw new Error("Только для администратора");
  return supabase;
}

export async function setRole(id: string, role: string) {
  const db = await admin();
  if (!["student", "teacher", "admin", "parent"].includes(role)) return { error: "Неверная роль" };
  const { error } = await db.from("profiles").update({ role, onboarded: role !== "student" ? true : undefined }).eq("id", id);
  revalidatePath("/admin/users");
  return error ? { error: error.message } : { ok: true };
}

export async function setTeacher(id: string, teacherId: string | null) {
  const db = await admin();
  const { error } = await db.from("profiles").update({ teacher_id: teacherId }).eq("id", id);
  revalidatePath("/admin/users");
  return error ? { error: error.message } : { ok: true };
}

export async function adjust(id: string, delta: number, reason: string) {
  const db = await admin();
  if (!Number.isInteger(delta) || delta === 0 || Math.abs(delta) > 200) return { error: "Укажите целое число уроков" };
  const { error } = await db.rpc("adjust_balance", { p_student: id, p_delta: delta, p_reason: reason || (delta > 0 ? "Начисление администратором" : "Списание администратором") });
  revalidatePath("/admin/users");
  return error ? { error: error.message } : { ok: true };
}

export async function markPaid(orderId: string) {
  const db = await admin();
  const { error } = await db.rpc("mark_order_paid", { p_order: orderId });
  revalidatePath("/admin/orders");
  return error ? { error: error.message } : { ok: true };
}

export async function cancelOrder(orderId: string) {
  const db = await admin();
  const { error } = await db.from("orders").update({ status: "cancelled" }).eq("id", orderId).eq("status", "pending");
  revalidatePath("/admin/orders");
  return error ? { error: error.message } : { ok: true };
}

export async function saveLesson(id: string | null, unitId: string, raw: { title: string; subtitle: string; level?: string; cover?: string; ai_generated?: boolean; steps: unknown; homework: unknown; words: unknown }): Promise<{ error?: string; id?: string }> {
  const db = await admin();
  const data = { title: raw.title.trim().slice(0, 120), subtitle: (raw.subtitle || "").slice(0, 160), level: raw.level || null, cover: raw.cover || "violet", ai_generated: !!raw.ai_generated, steps: sanitizeSteps(raw.steps), homework: sanitizeSteps(raw.homework), words: sanitizeWords(raw.words) };
  if (!data.title || !data.steps.length) return { error: "Нужны название и хотя бы одно заполненное задание" };
  if (id) {
    const { error } = await db.from("lesson_content").update(data).eq("id", id);
    if (error) return { error: error.message };
  } else {
    const { data: unit } = await db.from("units").select("id, course_id").eq("id", unitId).single();
    if (!unit) return { error: "Юнит не найден" };
    const { data: last } = await db.from("lesson_content").select("idx").eq("unit_id", unitId).order("idx", { ascending: false }).limit(1).maybeSingle();
    const { data: allLessons } = await db.from("lesson_content").select("seq, units!inner(course_id)").eq("units.course_id", unit.course_id).order("seq", { ascending: false }).limit(1);
    const seq = ((allLessons?.[0] as { seq: number } | undefined)?.seq || 0) + 1;
    const { data: row, error } = await db.from("lesson_content").insert({ unit_id: unitId, idx: (last?.idx || 0) + 1, seq, ...data }).select("id").single();
    if (error) return { error: error.message };
    revalidatePath("/admin/content");
    return { id: row.id };
  }
  revalidatePath("/admin/content");
  return { id };
}

export async function addUnit(courseId: string, title: string) {
  const db = await admin();
  const { data: last } = await db.from("units").select("idx").eq("course_id", courseId).order("idx", { ascending: false }).limit(1).maybeSingle();
  const { error } = await db.from("units").insert({ course_id: courseId, idx: (last?.idx || 0) + 1, title });
  revalidatePath("/admin/content");
  return error ? { error: error.message } : { ok: true };
}

export async function addCourse(fd: FormData) {
  const db = await admin();
  const title = String(fd.get("title") || "").trim();
  const slug = String(fd.get("slug") || "").trim().toLowerCase().replace(/[^a-z0-9-]/g, "-");
  const track = String(fd.get("track") || "adult");
  const level = String(fd.get("level") || "B1");
  if (!title || !slug) return;
  const kind = fd.get("kind") === "profile" ? "profile" : "main";
  await db.from("courses").insert({ title, slug, track, level, kind, min_level: kind === "profile" ? level : null, description: String(fd.get("description") || "") });
  revalidatePath("/admin/content");
}

export async function addClub(fd: FormData) {
  const db = await admin();
  const date = String(fd.get("starts_at") || "");
  const tzOffset = Number(fd.get("tz_offset") || 0);
  const t = new Date(date + "Z").getTime() + tzOffset * 6e4;
  if (!date || isNaN(t)) return;
  await db.from("clubs").insert({
    title: String(fd.get("title") || "").trim(),
    description: String(fd.get("description") || "").trim() || null,
    level: String(fd.get("level") || "").trim() || null,
    starts_at: new Date(t).toISOString(),
    seats: Number(fd.get("seats") || 6),
    host_id: String(fd.get("host_id") || "") || null,
  });
  revalidatePath("/admin/clubs");
  revalidatePath("/clubs");
}

export async function deleteClub(id: string) {
  const db = await admin();
  await db.from("clubs").delete().eq("id", id);
  revalidatePath("/admin/clubs");
}
