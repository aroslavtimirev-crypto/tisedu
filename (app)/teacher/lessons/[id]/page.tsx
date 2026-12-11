import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireRole } from "@/lib/session";
import { sanitizeSteps, sanitizeWords, type Draft } from "@/lib/builder";
import Editor from "./Editor";

export const metadata = { title: "Конструктор урока" };

const UUID = /^[0-9a-f-]{36}$/i;

export default async function Page({ params, searchParams }: { params: { id: string }; searchParams: { ai?: string } }) {
  const { supabase, user, profile } = await requireRole(["teacher", "admin"]);
  let draft: Draft = { title: "", subtitle: "", level: "B1", cover: "violet", steps: [], homework: [], words: [] };
  if (params.id !== "new") {
    if (!UUID.test(params.id)) notFound();
    const { data } = await supabase.from("lesson_content").select("id, owner_id, unit_id, title, subtitle, level, cover, steps, homework, words, ai_generated").eq("id", params.id).maybeSingle();
    if (!data) notFound();
    if (data.owner_id !== user.id) redirect("/teacher/lessons");
    draft = { id: data.id, title: data.title, subtitle: data.subtitle || "", level: data.level || "B1", cover: data.cover || "violet", steps: sanitizeSteps(data.steps), homework: sanitizeSteps(data.homework), words: sanitizeWords(data.words), ai_generated: data.ai_generated };
  }

  // для панели «Назначить»: ближайшие уроки и ученики преподавателя
  const now = new Date().toISOString();
  const { data: lessons } = await supabase
    .from("lessons")
    .select("id, starts_at, student_id, content:lesson_content(title), student:profiles!lessons_student_id_fkey(full_name)")
    .eq("teacher_id", user.id).eq("status", "scheduled").gte("starts_at", now).order("starts_at").limit(12);
  const { data: past } = await supabase.from("lessons").select("student_id").eq("teacher_id", user.id).limit(1000);
  const ids = Array.from(new Set((past || []).map((l) => l.student_id)));
  const { data: students } = ids.length ? await supabase.from("profiles").select("id, full_name, level").in("id", ids).order("full_name") : { data: [] };

  return (
    <div className="space-y-4">
      <Link href="/teacher/lessons" className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-mute hover:text-ink"><ArrowLeft className="h-4 w-4" /> Все уроки</Link>
      <Editor
        initial={draft}
        aiEnabled={!!process.env.ANTHROPIC_API_KEY}
        openAi={searchParams.ai === "1" && params.id === "new"}
        tz={profile.timezone || "Asia/Almaty"}
        lessons={((lessons || []) as unknown as { id: string; starts_at: string; content: { title: string } | null; student: { full_name: string } | null }[]).map((l) => ({ id: l.id, startsAt: l.starts_at, current: l.content?.title || null, student: l.student?.full_name || "Ученик" }))}
        students={(students || []) as { id: string; full_name: string; level: string | null }[]}
      />
    </div>
  );
}
