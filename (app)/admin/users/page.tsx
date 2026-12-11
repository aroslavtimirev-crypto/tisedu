import { requireRole } from "@/lib/session";
import UsersTable from "./UsersTable";

export const metadata = { title: "Пользователи" };

export default async function Page() {
  const { supabase } = await requireRole(["admin"]);
  const [{ data: users }, { data: ledger }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, email, phone, role, level, track, teacher_id, created_at").order("created_at", { ascending: false }),
    supabase.from("ledger").select("student_id, delta"),
  ]);
  const bal: Record<string, number> = {};
  (ledger || []).forEach((l) => (bal[l.student_id] = (bal[l.student_id] || 0) + l.delta));
  return <UsersTable users={(users || []).map((u) => ({ ...u, balance: bal[u.id] || 0 }))} />;
}
