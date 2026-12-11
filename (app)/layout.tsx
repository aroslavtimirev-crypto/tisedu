import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import AppShell from "@/components/shell/AppShell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { supabase, profile, user } = await getSession();
  if (profile.role === "student" && !profile.onboarded) redirect("/onboarding");
  let free: number | null = null;
  const [wallet, notif, msgs] = await Promise.all([
    profile.role === "student" ? supabase.rpc("my_wallet") : Promise.resolve({ data: null }),
    supabase.from("notifications").select("id,title,body,link,read_at,created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(20),
    supabase.from("messages").select("id", { count: "exact", head: true }).eq("recipient_id", user.id).is("read_at", null),
    supabase.rpc("touch_activity"),
  ]);
  if (profile.role === "student") {
    const w = wallet.data as { balance: number; scheduled: number } | null;
    free = w ? w.balance - w.scheduled : 0;
  }
  return (
    <AppShell role={profile.role} name={profile.full_name} userId={user.id} free={free} unreadMessages={msgs.count || 0} notifications={notif.data || []}>
      {children}
    </AppShell>
  );
}
