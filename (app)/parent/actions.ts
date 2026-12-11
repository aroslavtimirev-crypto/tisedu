"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function linkChild(_: unknown, fd: FormData) {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("link_child", { p_code: String(fd.get("code") || "") });
  if (error) return { error: error.message };
  revalidatePath("/parent");
  return { ok: `Готово! ${data} подключён(а).` };
}
