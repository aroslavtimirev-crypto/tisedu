import { notFound } from "next/navigation";
import { getSession } from "@/lib/session";
import HomeworkRunner from "./HomeworkRunner";
import type { Step } from "@/lib/exercise";

export default async function Page({ params }: { params: { id: string } }) {
  const { supabase } = await getSession();
  const { data: h } = await supabase.from("homework").select("*").eq("id", params.id).maybeSingle();
  if (!h) notFound();
  return <HomeworkRunner id={h.id} title={h.title} subtitle={h.subtitle} steps={h.steps as Step[]} initial={h.state || {}} done={h.status === "done"} teacherGrade={h.grade} comment={h.teacher_comment} />;
}
