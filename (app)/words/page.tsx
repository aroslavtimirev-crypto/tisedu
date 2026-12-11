import { getSession } from "@/lib/session";
import WordsTrainer from "./WordsTrainer";

export const metadata = { title: "Слова" };

export default async function Page() {
  const { supabase, user } = await getSession();
  const { data } = await supabase.from("words").select("id, word, translation, example, stage, due_at").eq("student_id", user.id).order("created_at", { ascending: false });
  return <WordsTrainer initial={data || []} />;
}
