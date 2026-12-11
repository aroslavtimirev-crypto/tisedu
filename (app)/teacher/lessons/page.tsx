import Link from "next/link";
import { BookCopy, Clock, Layers, Plus, Sparkles, Wand2 } from "lucide-react";
import { requireRole } from "@/lib/session";
import { coverClass } from "@/lib/builder";
import { fmtDate, plural } from "@/lib/format";
import LibraryGrid from "./LibraryGrid";
import CopyButton from "./CopyButton";

export const metadata = { title: "Мои уроки" };

type LC = { id: string; title: string; subtitle: string | null; level: string | null; cover: string | null; steps: unknown[]; homework: unknown[]; words: unknown[]; ai_generated: boolean; updated_at: string };

export default async function Page() {
  const { supabase, user, profile } = await requireRole(["teacher", "admin"]);
  const [{ data: mine }, { data: courses }] = await Promise.all([
    supabase.from("lesson_content").select("id, title, subtitle, level, cover, steps, homework, words, ai_generated, updated_at").eq("owner_id", user.id).order("updated_at", { ascending: false }),
    supabase.from("courses").select("id, title, level, units(idx, title, lesson_content(id, idx, title, subtitle, steps))").order("sort"),
  ]);
  const lib = (mine || []) as LC[];
  const ai = !!process.env.ANTHROPIC_API_KEY;
  type C = { id: string; title: string; level: string; units: { idx: number; title: string; lesson_content: { id: string; idx: number; title: string; subtitle: string | null; steps: unknown[] }[] }[] };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Конструктор</p>
          <h1 className="h-page">Мои <span className="font-serif text-[1.1em] font-medium italic">уроки</span></h1>
          <p className="mt-1 max-w-xl text-mute">Собирайте интерактивные уроки из заданий, ставьте их на занятия и задавайте домашкой.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/teacher/lessons/new" className="btn-outline"><Plus className="h-4 w-4" /> Новый урок</Link>
          <Link href="/teacher/lessons/new?ai=1" className="btn-primary"><Wand2 className="h-4 w-4" /> Создать с ИИ</Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat icon={<Layers className="h-5 w-5" />} tone="bg-cobalt" v={lib.length} l={plural(lib.length, "урок в библиотеке", "урока в библиотеке", "уроков в библиотеке")} />
        <Stat icon={<Sparkles className="h-5 w-5" />} tone="bg-pink" v={lib.filter((x) => x.ai_generated).length} l="созданы с ИИ" />
        <Stat icon={<Clock className="h-5 w-5" />} tone="bg-orange" v={lib.reduce((a, x) => a + x.steps.length + x.homework.length, 0)} l="заданий всего" />
      </div>

      {lib.length ? (
        <LibraryGrid items={lib.map((x) => ({ id: x.id, title: x.title, subtitle: x.subtitle, level: x.level, cover: coverClass(x.cover), steps: x.steps.length, homework: x.homework.length, words: x.words.length, ai: x.ai_generated, updated: fmtDate(x.updated_at, profile.timezone, { day: "numeric", month: "short" }) }))} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <Link href="/teacher/lessons/new?ai=1" className="group relative overflow-hidden rounded-[6px] bg-mesh p-8 text-white shadow-lift">
            <Wand2 className="h-8 w-8" />
            <h2 className="mt-8 text-[26px] font-bold tracking-tight">Первый урок — за минуту</h2>
            <p className="mt-2 max-w-sm text-white/85">{ai ? "Напишите тему, ИИ соберёт задания, домашку и слова. Останется проверить и поправить." : "Подключите ИИ (ключ ANTHROPIC_API_KEY), чтобы генерировать уроки по теме."}</p>
          </Link>
          <Link href="/teacher/lessons/new" className="card group flex flex-col justify-between border-2 border-dashed border-cobalt/30 p-8 transition hover:border-cobalt">
            <Plus className="h-8 w-8 text-cobalt" />
            <div>
              <h2 className="mt-8 text-[26px] font-bold tracking-tight">Собрать вручную</h2>
              <p className="mt-2 text-mute">9 типов заданий: тесты, пропуски, пары, порядок слов, чтение, письмо, голос.</p>
            </div>
          </Link>
        </div>
      )}

      <section className="space-y-4">
        <div className="flex items-center gap-3">
          <span className="tile h-10 w-10 bg-sky text-white"><BookCopy className="h-5 w-5" /></span>
          <div><h2 className="h-card">Курсы школы</h2><p className="text-[13px] text-mute">Скопируйте любой урок в свою библиотеку, чтобы изменить его под ученика</p></div>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          {((courses || []) as unknown as C[]).map((c) => {
            const ls = c.units.slice().sort((a, b) => a.idx - b.idx).flatMap((u) => u.lesson_content.slice().sort((a, b) => a.idx - b.idx));
            if (!ls.length) return null;
            return (
              <details key={c.id} className="card group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
                  <span><b className="block">{c.title}</b><span className="text-[13px] text-mute">{c.level} · {ls.length} {plural(ls.length, "урок", "урока", "уроков")}</span></span>
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-paper text-lg transition group-open:rotate-45">+</span>
                </summary>
                <ul className="mt-4 divide-y divide-line">
                  {ls.map((l) => (
                    <li key={l.id} className="flex items-center gap-3 py-2.5">
                      <span className="min-w-0 flex-1"><b className="block truncate text-[14px]">{l.title}</b><span className="block truncate text-[12px] text-mute">{l.subtitle} · {l.steps.length} заданий</span></span>
                      <CopyButton id={l.id} />
                    </li>
                  ))}
                </ul>
              </details>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function Stat({ icon, tone, v, l }: { icon: React.ReactNode; tone: string; v: number; l: string }) {
  return (
    <div className="card flex items-center gap-4">
      <span className={`tile h-12 w-12 text-white ${tone}`}>{icon}</span>
      <span><b className="block text-[26px] leading-none tabular-nums">{v}</b><span className="text-[13px] text-mute">{l}</span></span>
    </div>
  );
}
