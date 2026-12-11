import { getSession } from "@/lib/session";
import ClubsList from "./ClubsList";

export const metadata = { title: "Клубы" };

export default async function Page() {
  const { supabase, user, profile } = await getSession();
  const { data } = await supabase
    .from("clubs")
    .select("id, title, description, level, starts_at, seats, meeting_room, host:profiles!clubs_host_id_fkey(full_name), club_members(student_id)")
    .gte("starts_at", new Date(Date.now() - 2 * 36e5).toISOString())
    .order("starts_at");
  const clubs = (data || []).map((c) => ({
    id: c.id,
    title: c.title,
    description: c.description,
    level: c.level,
    starts_at: c.starts_at,
    seats: c.seats,
    host: (c.host as unknown as { full_name: string } | null)?.full_name || null,
    count: c.club_members.length,
    joined: c.club_members.some((m: { student_id: string }) => m.student_id === user.id),
    room: c.meeting_room,
  }));
  return <ClubsList clubs={clubs} tz={profile.timezone || "Asia/Almaty"} role={profile.role} jitsi={process.env.NEXT_PUBLIC_JITSI_DOMAIN || "meet.jit.si"} />;
}
