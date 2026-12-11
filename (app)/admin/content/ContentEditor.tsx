"use client";
import { useMemo, useRef, useState, useTransition } from "react";
import clsx from "clsx";
import { Plus } from "lucide-react";
import LessonBuilder from "@/components/builder/LessonBuilder";
import type { Step } from "@/lib/exercise";
import { sanitizeSteps, sanitizeWords } from "@/lib/builder";
import { addUnit, saveLesson } from "../actions";

type LC = { id: string; idx: number; seq: number; title: string; subtitle: string | null; level: string | null; cover: string | null; ai_generated: boolean | null; steps: Step[]; homework: Step[]; words: unknown[] };
type U = { id: string; idx: number; title: string; lesson_content: LC[] };
type C = { id: string; title: string; track: string; level: string; units: U[] };

export default function ContentEditor({ courses, aiEnabled }: { courses: C[]; aiEnabled: boolean }) {
  const [ci, setCi] = useState(courses[0]?.id || "");
  const course = courses.find((c) => c.id === ci);
  const units = useMemo(() => (course?.units || []).slice().sort((a, b) => a.idx - b.idx), [course]);
  const [sel, setSel] = useState<{ unit: string; lesson: LC | null; key: number } | null>(null);
  const [, start] = useTransition();
  const createdId = useRef<string | null>(null);

  return (
    <div className="grid gap-6 xl:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="card space-y-4 self-start">
        <select className="input" value={ci} onChange={(e) => { setCi(e.target.value); setSel(null); }} aria-label="Курс">
          {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
        </select>
        {units.map((u) => (
          <div key={u.id}>
            <b className="text-sm">Unit {u.idx} · {u.title}</b>
            <ul className="mt-1 space-y-1">
              {u.lesson_content.slice().sort((a, b) => a.idx - b.idx).map((l) => (
                <li key={l.id}><button onClick={() => { createdId.current = null; setSel({ unit: u.id, lesson: l, key: Date.now() }); }} className={clsx("w-full rounded-xl px-3 py-2 text-left text-sm font-medium transition", sel?.lesson?.id === l.id ? "bg-cobalt text-white" : "hover:bg-cobalt-soft")}>{l.idx}. {l.title}</button></li>
              ))}
              <li><button onClick={() => { createdId.current = null; setSel({ unit: u.id, lesson: null, key: Date.now() }); }} className="flex w-full items-center gap-1 rounded-xl px-3 py-2 text-left text-sm font-semibold text-cobalt hover:bg-cobalt-soft"><Plus className="h-4 w-4" /> Урок</button></li>
            </ul>
          </div>
        ))}
        {course && (
          <button className="btn-ghost w-full" onClick={() => { const t = prompt("Название юнита"); if (t) start(async () => { await addUnit(course.id, t); }); }}><Plus className="h-4 w-4" /> Юнит</button>
        )}
      </aside>
      {sel ? (
        <LessonBuilder
          key={sel.key}
          aiEnabled={aiEnabled}
          initial={{
            id: sel.lesson?.id, title: sel.lesson?.title || "", subtitle: sel.lesson?.subtitle || "", level: sel.lesson?.level || course?.level || "B1", cover: sel.lesson?.cover || "violet",
            steps: sanitizeSteps(sel.lesson?.steps), homework: sanitizeSteps(sel.lesson?.homework), words: sanitizeWords(sel.lesson?.words), ai_generated: !!sel.lesson?.ai_generated,
          }}
          onSave={async (d) => {
            const r = await saveLesson(createdId.current || sel.lesson?.id || null, sel.unit, d);
            if (r.id) createdId.current = r.id;
            return r;
          }}
        />
      ) : (
        <div className="card grid min-h-[300px] place-items-center text-center text-mute">Выберите урок слева или создайте новый — откроется конструктор</div>
      )}
    </div>
  );
}
