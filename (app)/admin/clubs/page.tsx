import { requireRole } from "@/lib/session";
import { fmtDate, fmtTime } from "@/lib/format";
import { addClub, deleteClub } from "../actions";
import SubmitButton from "@/components/SubmitButton";
import TzOffset from "./TzOffset";

export const metadata = { title: "Клубы" };

export default async function Page() {
  const { supabase, profile } = await requireRole(["admin"]);
  const [{ data: clubs }, { data: hosts }] = await Promise.all([
    supabase.from("clubs").select("id, title, level, starts_at, seats, club_members(student_id)").gte("starts_at", new Date().toISOString()).order("starts_at"),
    supabase.from("profiles").select("id, full_name").in("role", ["teacher", "admin"]).order("full_name"),
  ]);
  const tz = profile.timezone;
  return (
    <div className="space-y-6">
      <h1 className="h-page">Разговорные клубы</h1>
      <form action={addClub} className="card grid gap-3 sm:grid-cols-2">
        <h2 className="h-card sm:col-span-2">Новая встреча</h2>
        <input name="title" className="input" placeholder="Тема, например IT и стартапы" required />
        <input name="level" className="input" placeholder="Уровень, например B1+" />
        <input name="description" className="input sm:col-span-2" placeholder="Описание" />
        <input name="starts_at" type="datetime-local" className="input" required aria-label="Дата и время (ваше локальное время)" />
        <input name="seats" type="number" min={2} max={30} defaultValue={6} className="input" aria-label="Мест" />
        <select name="host_id" className="input sm:col-span-2" aria-label="Ведущий">
          <option value="">Ведущий не выбран</option>
          {(hosts || []).map((h) => <option key={h.id} value={h.id}>{h.full_name}</option>)}
        </select>
        <TzOffset />
        <SubmitButton className="sm:col-span-2">Добавить</SubmitButton>
      </form>
      <section className="card">
        <ul className="divide-y divide-line">
          {(clubs || []).map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <span><b>{c.title}</b> <span className="text-mute">· {fmtDate(c.starts_at, tz)}, {fmtTime(c.starts_at, tz)} · {c.club_members.length}/{c.seats}</span></span>
              <form action={deleteClub.bind(null, c.id)}><button className="btn-danger min-h-[36px] px-3 text-sm">Удалить</button></form>
            </li>
          ))}
          {!clubs?.length && <li className="py-3 text-mute">Встреч пока нет</li>}
        </ul>
      </section>
    </div>
  );
}
