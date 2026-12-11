import { getSession } from "@/lib/session";
import { fmtDate } from "@/lib/format";
import { gpa, gradeOf } from "@/lib/grades";
import { Mark } from "@/components/Logo";
import PrintButton from "./PrintButton";

export const metadata = { title: "Сертификат" };

export default async function Page() {
  const { supabase, user, profile } = await getSession();
  const [{ data: course }, { count }, { data: hw }] = await Promise.all([
    profile.course_id ? supabase.from("courses").select("title").eq("id", profile.course_id).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from("lessons").select("id", { count: "exact", head: true }).eq("student_id", user.id).eq("status", "done"),
    supabase.from("homework").select("points, max_points, grade").eq("student_id", user.id).eq("status", "done"),
  ]);
  const g = gpa((hw || []).map((h) => gradeOf(h.points, h.max_points, h.grade)));
  const today = fmtDate(new Date().toISOString(), profile.timezone, { year: "numeric" });
  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="h-page">Сертификат</h1>
          <p className="mt-1 text-mute">Сохраните в PDF или распечатайте. Сертификат подтверждает обучение в школе TIS.</p>
        </div>
        <PrintButton />
      </div>
      <div className="mx-auto aspect-[1.414/1] w-full max-w-[1000px] bg-white p-[3%] shadow-lift print:shadow-none">
        <div className="relative flex h-full flex-col items-center justify-between border border-gold/50 p-[5%] text-center outline outline-1 outline-offset-[-10px] outline-gold/30">
          <div className="flex items-center gap-3"><Mark size={40} /><span className="text-left leading-tight"><b className="block tracking-tight">TIS</b><span className="text-[12px] text-mute">Timiryov Intellectual School</span></span></div>
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[.35em] text-gold">Certificate of Achievement</p>
            <p className="mt-4 text-[14px] text-mute">Настоящим подтверждается, что</p>
            <p className="mt-2 font-serif text-[clamp(32px,6vw,64px)] font-medium italic leading-tight">{profile.full_name}</p>
            <p className="mx-auto mt-4 max-w-xl text-[15px] text-ink/80">
              прошёл(а) обучение по программе «{(course as { title: string } | null)?.title || "General English"}» и подтвердил(а) уровень <b>{profile.level || "—"}</b> по шкале CEFR
            </p>
          </div>
          <div className="grid w-full grid-cols-3 items-end gap-4 text-[13px]">
            <div><b className="block text-[22px] tabular-nums">{count || 0}</b><span className="text-mute">уроков</span></div>
            <div><b className="block text-[22px] tabular-nums">{g === null ? "—" : g.toFixed(2)}</b><span className="text-mute">GPA</span></div>
            <div><b className="block text-[15px]">{today}</b><span className="text-mute">дата выдачи</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}
