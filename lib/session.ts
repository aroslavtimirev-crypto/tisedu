import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

export const getSession = cache(async () => {
  const supabase = createClient();
  // getClaims проверяет подпись JWT локально (ключи проекта кэшируются) — без запроса к серверу авторизации на каждый клик
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) redirect("/login");
  const user = { id: claims.sub as string, email: (claims.email as string | undefined) || "" };
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single<Profile>();
  if (!profile) redirect("/login");
  return { supabase, user, profile };
});

export async function requireRole(roles: Profile["role"][]) {
  const s = await getSession();
  if (!roles.includes(s.profile.role)) redirect("/dashboard");
  return s;
}
