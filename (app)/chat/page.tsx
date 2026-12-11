import { getSession } from "@/lib/session";
import ChatView from "./ChatView";

export const metadata = { title: "Сообщения" };

export default async function Page({ searchParams }: { searchParams: { with?: string } }) {
  const { supabase, user, profile } = await getSession();
  const [{ data: msgs }, { data: admins }, { data: students }] = await Promise.all([
    supabase.from("messages").select("sender_id, recipient_id, body, created_at, read_at").or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`).order("created_at", { ascending: false }).limit(500),
    supabase.from("profiles").select("id, full_name").eq("role", "admin").order("created_at").limit(1),
    profile.role === "teacher" || profile.role === "admin" ? supabase.from("profiles").select("id, full_name").eq("role", "student").eq("teacher_id", user.id).limit(200) : Promise.resolve({ data: [] }),
  ]);
  const last = new Map<string, { body: string; at: string; unread: number }>();
  (msgs || []).forEach((m) => {
    const o = m.sender_id === user.id ? m.recipient_id : m.sender_id;
    const cur = last.get(o) || { body: m.body, at: m.created_at, unread: 0 };
    if (m.recipient_id === user.id && !m.read_at) cur.unread++;
    last.set(o, cur);
  });
  const ids = new Set<string>([...last.keys()]);
  if (profile.teacher_id) ids.add(profile.teacher_id);
  const support = admins?.[0];
  if (support && support.id !== user.id) ids.add(support.id);
  (students || []).forEach((s: { id: string }) => ids.add(s.id));
  if (searchParams.with) ids.add(searchParams.with);
  const { data: people } = ids.size ? await supabase.from("profiles").select("id, full_name, role, specialization").in("id", [...ids]) : { data: [] };
  const contacts = (people || [])
    .map((p) => ({
      id: p.id,
      name: p.full_name || "Пользователь",
      note: p.id === support?.id ? "Поддержка школы" : p.id === profile.teacher_id ? "Ваш преподаватель" : p.role === "student" ? "Ученик" : p.specialization || "Преподаватель",
      last: last.get(p.id)?.body || null,
      at: last.get(p.id)?.at || null,
      unread: last.get(p.id)?.unread || 0,
    }))
    .sort((a, b) => (b.at || "").localeCompare(a.at || ""));
  return <ChatView me={user.id} contacts={contacts} initial={searchParams.with || contacts[0]?.id || null} />;
}
