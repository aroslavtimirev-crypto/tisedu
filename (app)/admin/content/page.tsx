import { requireRole } from "@/lib/session";
import ContentEditor from "./ContentEditor";
import { addCourse } from "../actions";
import SubmitButton from "@/components/SubmitButton";

export const metadata = { title: "Курсы" };

export default async function Page() {
  const { supabase } = await requireRole(["admin"]);
  const { data } = await supabase.from("courses").select("id, title, track, level, units(id, idx, title, lesson_content(id, idx, seq, title, subtitle, level, cover, ai_generated, steps, homework, words))").order("sort");
  return (
    <div className="space-y-6">
      <h1 className="h-page">Курсы и уроки</h1>
      <ContentEditor courses={(data || []) as never} aiEnabled={!!process.env.ANTHROPIC_API_KEY} />
      <details className="card">
        <summary className="cursor-pointer h-card">Новый курс</summary>
        <form action={addCourse} className="mt-4 grid gap-3 sm:grid-cols-2">
          <input name="title" className="input" placeholder="Название, например Business English" required />
          <input name="slug" className="input" placeholder="Код латиницей, например business-b2" required />
          <select name="track" className="input"><option value="adult">Взрослые</option><option value="teen">Подростки</option><option value="ielts">IELTS</option><option value="sat">SAT</option></select>
          <select name="level" className="input">{["A1", "A2", "B1", "B2", "C1"].map((l) => <option key={l}>{l}</option>)}</select>
          <select name="kind" className="input"><option value="main">Основной курс</option><option value="profile">Профиль B1+ (музыка, бизнес...)</option></select>
          <input name="description" className="input" placeholder="Описание" />
          <SubmitButton className="sm:col-span-2">Создать курс</SubmitButton>
        </form>
      </details>
    </div>
  );
}
