import { Star } from "lucide-react";
import { getSession } from "@/lib/session";
import { initials, plural } from "@/lib/format";
import { youtubeId } from "@/lib/exercise";
import Reveal from "@/components/Reveal";
import ChooseButton from "./ChooseButton";

export const metadata = { title: "Преподаватели" };

export default async function Page() {
  const { supabase, profile } = await getSession();
  const [{ data: teachers }, { data: slots }, { data: ratings }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, specialization, bio, video_url").eq("role", "teacher").order("full_name"),
    supabase.from("slots").select("teacher_id").eq("is_booked", false).gte("starts_at", new Date(Date.now() + 36e5).toISOString()).lte("starts_at", new Date(Date.now() + 14 * 864e5).toISOString()),
    supabase.from("lessons").select("teacher_id, student_rating").not("student_rating", "is", null).limit(2000),
  ]);
  const freeBy = (id: string) => (slots || []).filter((s) => s.teacher_id === id).length;
  const rate = (id: string) => {
    const r = (ratings || []).filter((x) => x.teacher_id === id);
    return r.length ? { avg: (r.reduce((a, x) => a + x.student_rating, 0) / r.length).toFixed(1), n: r.length } : null;
  };
  return (
    <div className="space-y-6">
      <Reveal>
        <h1 className="h-page">Преподаватели</h1>
        <p className="mt-1 max-w-2xl text-mute">Выберите «своего» человека: посмотрите специализацию, видео-знакомство и отзывы учеников. Сменить преподавателя можно в любой момент.</p>
      </Reveal>
      {!teachers?.length && <div className="card text-mute">Преподаватели скоро появятся.</div>}
      <div className="grid gap-5 lg:grid-cols-2">
        {(teachers || []).map((t, i) => {
          const r = rate(t.id);
          const yt = youtubeId(t.video_url || undefined);
          const free = freeBy(t.id);
          return (
            <Reveal key={t.id} delay={i * 0.05}>
              <article className="card flex h-full flex-col gap-5">
                {yt && (
                  <div className="-mx-6 -mt-6 aspect-video overflow-hidden rounded-t-xl3 bg-ink">
                    <iframe className="h-full w-full" src={`https://www.youtube-nocookie.com/embed/${yt}`} title={`Знакомство: ${t.full_name}`} allowFullScreen />
                  </div>
                )}
                <div className="flex items-start gap-4">
                  <span className="grid h-14 w-14 flex-none place-items-center rounded-2xl bg-ink text-[16px] font-bold text-white">{initials(t.full_name)}</span>
                  <div className="min-w-0 flex-1">
                    <b className="block text-[19px] tracking-tight">{t.full_name}</b>
                    <p className="text-[14px] text-mute">{t.specialization || "Преподаватель английского"}</p>
                  </div>
                  {r && <span className="flex items-center gap-1 rounded-full bg-gold-soft px-3 py-1 text-[13px] font-bold text-gold"><Star className="h-3.5 w-3.5 fill-gold" /> {r.avg}</span>}
                </div>
                {t.bio && <p className="text-[15px] leading-relaxed text-ink/80">{t.bio}</p>}
                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                  <span className="text-[13px] text-mute">{free ? `${free} ${plural(free, "свободный слот", "свободных слота", "свободных слотов")} на 2 недели` : "Нет свободного времени"}{r ? ` · ${r.n} ${plural(r.n, "отзыв", "отзыва", "отзывов")}` : ""}</span>
                  {profile.role === "student" && <ChooseButton id={t.id} current={profile.teacher_id === t.id} />}
                </div>
              </article>
            </Reveal>
          );
        })}
      </div>
    </div>
  );
}
