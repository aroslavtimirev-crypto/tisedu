import { getSession } from "@/lib/session";
import OfficeHours from "./OfficeHours";

export const metadata = { title: "Office hours" };

export default async function Page() {
  const { supabase, user, profile } = await getSession();
  const [{ data: windows }, { data: mine }] = await Promise.all([
    supabase.from("office_hours").select("id, title, note, starts_at, duration, slot_minutes, host:profiles!office_hours_host_id_fkey(full_name, specialization), office_hour_bookings(starts_at)").gte("starts_at", new Date(Date.now() - 3 * 36e5).toISOString()).order("starts_at").limit(30),
    supabase.from("office_hour_bookings").select("id, starts_at, topic, office_hour_id").eq("student_id", user.id).gte("starts_at", new Date(Date.now() - 36e5).toISOString()).order("starts_at"),
  ]);
  return <OfficeHours tz={profile.timezone || "Asia/Almaty"} windows={(windows || []) as never} mine={mine || []} jitsi={process.env.NEXT_PUBLIC_JITSI_DOMAIN || "meet.jit.si"} />;
}
