import { requireRole } from "@/lib/session";
import SlotsEditor from "./SlotsEditor";

export const metadata = { title: "Моё расписание" };

export default async function Page() {
  const { supabase, user, profile } = await requireRole(["teacher", "admin"]);
  const { data } = await supabase.from("slots").select("id, starts_at, is_booked").eq("teacher_id", user.id).gte("starts_at", new Date().toISOString()).order("starts_at").limit(500);
  return <SlotsEditor slots={data || []} tz={profile.timezone || "Asia/Almaty"} />;
}
