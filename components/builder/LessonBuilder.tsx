"use client";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { AnimatePresence, motion, Reorder } from "framer-motion";
import clsx from "clsx";
import {
  AlertCircle, ArrowDown, ArrowUp, BookOpen, Check, CheckCircle2, Copy, Eye, GripVertical, Languages, ListChecks, Loader2, Mic, MessageCircle,
  PenLine, Plus, RefreshCw, Save, Shuffle, Sparkles, SquareSplitHorizontal, ToggleLeft, Trash2, TextCursorInput, Wand2, X,
} from "lucide-react";
import ExercisePlayer from "@/components/ExercisePlayer";
import StepEditor from "./StepEditor";
import AiGenerator from "./AiGenerator";
import type { BookState, Step } from "@/lib/exercise";
import { COVERS, KINDS, LEVELS, blankStep, coverClass, kindMeta, sanitizeStep, stepProblem, type Draft, type Kind, type Word } from "@/lib/builder";

const KIND_ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  book: BookOpen, chat: MessageCircle, list: ListChecks, gap: TextCursorInput, pairs: SquareSplitHorizontal, order: Shuffle, tf: ToggleLeft, pen: PenLine, mic: Mic,
};
export function KindTile({ kind, size = "md" }: { kind: Kind; size?: "sm" | "md" }) {
  const m = kindMeta(kind);
  const I = KIND_ICON[m.icon] || BookOpen;
  return (
    <span className={clsx("tile text-white", m.tone, m.kind === "tf" && "text-ink", size === "sm" ? "h-8 w-8 rounded-xl" : "h-10 w-10")}>
      <I className={size === "sm" ? "h-4 w-4" : "h-5 w-5"} />
    </span>
  );
}

type Tab = "steps" | "homework" | "words";
type Props = {
  initial: Draft;
  onSave: (d: Draft) => Promise<{ error?: string; id?: string }>;
  aiEnabled: boolean;
  backHref?: string;
  extra?: React.ReactNode;
};

let uidN = 0;
const withKeys = (s: Step[]) => s.map((step) => ({ key: `s${++uidN}`, step }));

export default function LessonBuilder({ initial, onSave, aiEnabled, extra }: Props) {
  const [meta, setMeta] = useState({ title: initial.title, subtitle: initial.subtitle, level: initial.level || "B1", cover: initial.cover || "violet" });
  const [lists, setLists] = useState({ steps: withKeys(initial.steps), homework: withKeys(initial.homework) });
  const [words, setWords] = useState<Word[]>(initial.words);
  const [tab, setTab] = useState<Tab>("steps");
  const [sel, setSel] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);
  const [pstate, setPstate] = useState<BookState>({});
  const [palette, setPalette] = useState(false);
  const [ai, setAi] = useState(false);
  const [aiGen, setAiGen] = useState(!!initial.ai_generated);
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, startSave] = useTransition();
  const [regen, setRegen] = useState<string | null>(null);
  // всегда вызываем актуальный onSave (после первого сохранения у урока появляется id)
  const saveRef = useRef(onSave);
  saveRef.current = onSave;

  const listKey = tab === "homework" ? "homework" : "steps";
  const list = lists[listKey];
  const current = list.find((x) => x.key === sel) || list[0];

  const setList = (fn: (l: typeof list) => typeof list) => {
    setLists((ls) => ({ ...ls, [listKey]: fn(ls[listKey]) }));
    setDirty(true);
  };
  const updateStep = (key: string, step: Step) => setList((l) => l.map((x) => (x.key === key ? { ...x, step } : x)));
  const addStep = (kind: Kind) => {
    const item = withKeys([blankStep(kind)])[0];
    setList((l) => [...l, item]);
    setSel(item.key);
    setPalette(false);
    setPreview(false);
  };
  const move = (key: string, d: -1 | 1) => setList((l) => {
    const i = l.findIndex((x) => x.key === key);
    const j = i + d;
    if (j < 0 || j >= l.length) return l;
    const n = l.slice();
    [n[i], n[j]] = [n[j], n[i]];
    return n;
  });

  const problems = useMemo(() => [...lists.steps, ...lists.homework].filter((x) => stepProblem(x.step)).length, [lists]);
  const draft = (): Draft => ({
    id: initial.id, ...meta, ai_generated: aiGen,
    steps: lists.steps.map((x) => x.step), homework: lists.homework.map((x) => x.step),
    words: words.filter((w) => w.word.trim() && w.translation.trim()),
  });

  const save = useCallback(() => {
    if (!meta.title.trim()) return setMsg({ ok: false, text: "Добавьте название урока" });
    if (!lists.steps.length) return setMsg({ ok: false, text: "Добавьте хотя бы одно задание в урок" });
    if (problems) return setMsg({ ok: false, text: `Не заполнено заданий: ${problems}. Они отмечены красным` });
    startSave(async () => {
      const r = await saveRef.current(draft());
      if (r.error) setMsg({ ok: false, text: r.error });
      else { setMsg({ ok: true, text: "Сохранено" }); setDirty(false); }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meta, lists, words, problems, aiGen]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key === "s") { e.preventDefault(); save(); } };
    const leave = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("keydown", h);
    window.addEventListener("beforeunload", leave);
    return () => { window.removeEventListener("keydown", h); window.removeEventListener("beforeunload", leave); };
  }, [save, dirty]);
  useEffect(() => { if (msg?.ok) { const t = setTimeout(() => setMsg(null), 2500); return () => clearTimeout(t); } }, [msg]);

  const regenerate = async (key: string, step: Step) => {
    setRegen(key);
    try {
      const r = await fetch("/api/ai/lesson", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ mode: "step", kind: step.kind, focus: `${step.heading}. ${step.task || ""}`, topic: meta.title, grammar: meta.subtitle, level: meta.level, title: meta.title, homework: tab === "homework", outline: list.map((x) => x.step.heading) }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      updateStep(key, j.step);
      setAiGen(true);
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message || "Не получилось" });
    } finally {
      setRegen(null);
    }
  };

  const applyAi = (d: { title: string; subtitle: string; level: string; steps: Step[]; homework: Step[]; words: Word[] }, mode: "replace" | "append") => {
    setMeta((m) => ({ ...m, title: mode === "replace" || !m.title ? d.title : m.title, subtitle: mode === "replace" || !m.subtitle ? d.subtitle : m.subtitle, level: d.level }));
    setLists((ls) => ({
      steps: mode === "replace" ? withKeys(d.steps) : [...ls.steps, ...withKeys(d.steps)],
      homework: mode === "replace" ? withKeys(d.homework) : [...ls.homework, ...withKeys(d.homework)],
    }));
    setWords((w) => (mode === "replace" ? d.words : [...w, ...d.words]));
    setTab("steps");
    setSel(null);
    setAiGen(true);
    setDirty(true);
    setAi(false);
  };

  const counts = { steps: lists.steps.length, homework: lists.homework.length, words: words.length };

  return (
    <div className="space-y-6">
      {/* Обложка и название */}
      <section className={clsx("relative overflow-hidden rounded-[6px] p-6 text-white sm:p-8", coverClass(meta.cover))}>
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <select value={meta.level} onChange={(e) => { setMeta({ ...meta, level: e.target.value }); setDirty(true); }} className="h-8 rounded-full bg-white/20 px-3 text-[13px] font-bold text-white outline-none backdrop-blur [&>option]:text-ink" aria-label="Уровень">
                {LEVELS.map((l) => <option key={l}>{l}</option>)}
              </select>
              {aiGen && <span className="flex h-8 items-center gap-1 rounded-full bg-white/20 px-3 text-[12px] font-bold backdrop-blur"><Sparkles className="h-3.5 w-3.5" /> с помощью ИИ</span>}
              <div className="flex items-center gap-1 rounded-full bg-white/15 p-1 backdrop-blur" role="radiogroup" aria-label="Цвет обложки">
                {Object.keys(COVERS).map((c) => (
                  <button key={c} type="button" onClick={() => { setMeta({ ...meta, cover: c }); setDirty(true); }} className={clsx("h-6 w-6 rounded-full ring-2 transition", COVERS[c], meta.cover === c ? "ring-white" : "ring-transparent hover:ring-white/50")} aria-label={c} aria-checked={meta.cover === c} role="radio" />
                ))}
              </div>
            </div>
            <input value={meta.title} onChange={(e) => { setMeta({ ...meta, title: e.target.value }); setDirty(true); }} placeholder="Название урока" className="mt-4 w-full bg-transparent text-[30px] numeral leading-tight text-white outline-none placeholder:text-white/50 sm:text-[40px]" aria-label="Название урока" />
            <input value={meta.subtitle} onChange={(e) => { setMeta({ ...meta, subtitle: e.target.value }); setDirty(true); }} placeholder="Тема или грамматика, например Present Perfect" className="mt-1 w-full bg-transparent text-[17px] text-white/85 outline-none placeholder:text-white/50" aria-label="Подзаголовок" />
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" data-ai-open onClick={() => setAi(true)} className="btn bg-white text-ink shadow-pop hover:bg-lime"><Wand2 className="h-4 w-4 text-cobalt" /> Создать с ИИ</button>
            <button type="button" onClick={save} disabled={saving} className="btn bg-ink/80 text-white backdrop-blur hover:bg-ink">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Сохранить
            </button>
          </div>
        </div>
        <AnimatePresence>
          {msg && (
            <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={clsx("relative mt-4 inline-flex items-center gap-2 rounded-xl px-3 py-2 text-[14px] font-semibold", msg.ok ? "bg-lime text-ink" : "bg-white text-coral")}>
              {msg.ok ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />} {msg.text}
            </motion.p>
          )}
        </AnimatePresence>
        {dirty && !msg && <p className="relative mt-4 text-[13px] text-white/75">Есть несохранённые изменения · Ctrl+S</p>}
      </section>

      {/* Вкладки */}
      <div className="flex flex-wrap items-center gap-2">
        {([["steps", "Урок"], ["homework", "Домашка"], ["words", "Слова"]] as [Tab, string][]).map(([t, l]) => (
          <button key={t} type="button" onClick={() => { setTab(t); setSel(null); setPalette(false); }} className={clsx("flex h-11 items-center gap-2 rounded-full px-5 text-[15px] font-semibold transition", tab === t ? "bg-ink text-white" : "bg-white text-ink/70 ring-1 ring-line hover:text-ink")}>
            {l} <span className={clsx("rounded-full px-2 text-[12px]", tab === t ? "bg-white/20" : "bg-paper")}>{counts[t]}</span>
          </button>
        ))}
        {tab !== "words" && list.length > 0 && (
          <button type="button" onClick={() => { setPreview(!preview); setPstate({}); }} className={clsx("ml-auto flex h-11 items-center gap-2 rounded-full px-5 text-[15px] font-semibold transition", preview ? "bg-pink text-white" : "bg-pink-soft text-pink hover:bg-pink/15")}>
            <Eye className="h-4 w-4" /> {preview ? "Вернуться к редактору" : "Как видит ученик"}
          </button>
        )}
      </div>

      {tab === "words" ? (
        <WordsEditor words={words} onChange={(w) => { setWords(w); setDirty(true); }} />
      ) : preview ? (
        <ExercisePlayer steps={list.map((x) => sanitizeStep(x.step)).filter(Boolean) as Step[]} state={pstate} onChange={setPstate} seed="preview" title={meta.title || "Без названия"} subtitle={meta.subtitle} badge={<span className="pill mb-2 bg-pink-soft text-pink">Предпросмотр</span>} />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
          {/* Список заданий */}
          <aside className="min-w-0 space-y-2 self-start lg:sticky lg:top-24">
            <Reorder.Group axis="y" values={list} onReorder={(v) => setList(() => v)} className="space-y-2">
              {list.map((x, i) => {
                const bad = !!stepProblem(x.step);
                const on = current?.key === x.key;
                return (
                  <Reorder.Item key={x.key} value={x} className="list-none">
                    <div onClick={() => { setSel(x.key); setPalette(false); }} className={clsx("group flex cursor-pointer items-center gap-3 rounded-2xl border bg-white p-2.5 pr-2 transition", on ? "border-cobalt shadow-pop" : "border-line hover:border-cobalt/40", bad && "border-coral/60")}>
                      <GripVertical className="h-4 w-4 flex-none cursor-grab text-mute/50 active:cursor-grabbing" />
                      <KindTile kind={x.step.kind} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5 text-[12px] font-semibold text-mute">{i + 1}. {kindMeta(x.step.kind).label}{bad && <AlertCircle className="h-3.5 w-3.5 text-coral" />}</span>
                        <b className="block truncate text-[14px]">{x.step.heading || x.step.title}</b>
                      </span>
                      <span className="flex flex-col opacity-0 transition group-hover:opacity-100">
                        <button type="button" onClick={(e) => { e.stopPropagation(); move(x.key, -1); }} className="rounded p-0.5 text-mute hover:text-ink" aria-label="Выше"><ArrowUp className="h-3.5 w-3.5" /></button>
                        <button type="button" onClick={(e) => { e.stopPropagation(); move(x.key, 1); }} className="rounded p-0.5 text-mute hover:text-ink" aria-label="Ниже"><ArrowDown className="h-3.5 w-3.5" /></button>
                      </span>
                    </div>
                  </Reorder.Item>
                );
              })}
            </Reorder.Group>
            <button type="button" onClick={() => setPalette(!palette)} className={clsx("flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-3.5 text-[15px] font-semibold transition", palette ? "border-cobalt bg-cobalt-soft text-cobalt" : "border-cobalt/30 text-cobalt hover:border-cobalt hover:bg-cobalt-soft")}>
              <Plus className="h-4 w-4" /> Добавить задание
            </button>
            {list.length === 0 && aiEnabled && (
              <button type="button" onClick={() => setAi(true)} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-mesh p-3.5 text-[15px] font-semibold text-white"><Sparkles className="h-4 w-4" /> Сгенерировать с ИИ</button>
            )}
          </aside>

          {/* Редактор / палитра */}
          <div className="min-w-0">
            {palette || !current ? (
              <div className="card">
                <h3 className="h-card">Какое задание добавить?</h3>
                <p className="mt-1 text-[14px] text-mute">{tab === "homework" ? "Домашка проверяется автоматически, письмо и голосовые ответы — вами" : "Задания появятся в интерактивном учебнике урока"}</p>
                <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {KINDS.map((k) => (
                    <button key={k.kind} type="button" onClick={() => addStep(k.kind)} className="group flex items-start gap-3 rounded-2xl border border-line p-4 text-left transition hover:-translate-y-0.5 hover:border-transparent hover:shadow-pop">
                      <KindTile kind={k.kind} />
                      <span><b className="block text-[15px]">{k.label}</b><span className="text-[13px] leading-snug text-mute">{k.note}</span></span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <motion.div key={current.key} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="card">
                <div className="mb-5 flex flex-wrap items-center gap-3 border-b border-line pb-4">
                  <KindTile kind={current.step.kind} />
                  <div className="min-w-0 flex-1">
                    <b className="block text-[17px]">{kindMeta(current.step.kind).label}</b>
                    <span className="text-[13px] text-mute">Задание {list.indexOf(current) + 1} из {list.length}</span>
                  </div>
                  {aiEnabled && (
                    <button type="button" onClick={() => regenerate(current.key, current.step)} disabled={!!regen} className="btn-ghost min-h-[38px] px-3 text-[14px]" title="ИИ перепишет задание по заголовку и теме урока">
                      {regen === current.key ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} ИИ: переписать
                    </button>
                  )}
                  <button type="button" onClick={() => { const c = withKeys([JSON.parse(JSON.stringify(current.step))])[0]; setList((l) => { const n = l.slice(); n.splice(l.indexOf(current) + 1, 0, c); return n; }); setSel(c.key); }} className="grid h-10 w-10 place-items-center rounded-xl text-mute transition hover:bg-paper hover:text-ink" aria-label="Дублировать"><Copy className="h-4 w-4" /></button>
                  <button type="button" onClick={() => { setList((l) => l.filter((x) => x.key !== current.key)); setSel(null); }} className="grid h-10 w-10 place-items-center rounded-xl text-mute transition hover:bg-coral-soft hover:text-coral" aria-label="Удалить задание"><Trash2 className="h-4 w-4" /></button>
                </div>
                {stepProblem(current.step) && <p className="mb-4 flex items-center gap-2 rounded-xl bg-coral-soft px-3 py-2 text-[14px] font-semibold text-coral"><AlertCircle className="h-4 w-4" /> {stepProblem(current.step)}</p>}
                <StepEditor step={current.step} onChange={(s) => updateStep(current.key, s)} />
              </motion.div>
            )}
          </div>
        </div>
      )}

      {extra}

      <AnimatePresence>
        {ai && <AiGenerator enabled={aiEnabled} level={meta.level} topic={meta.title} hasContent={lists.steps.length > 0} onClose={() => setAi(false)} onDone={applyAi} />}
      </AnimatePresence>
    </div>
  );
}

function WordsEditor({ words, onChange }: { words: Word[]; onChange: (w: Word[]) => void }) {
  const up = (i: number, p: Partial<Word>) => onChange(words.map((w, j) => (j === i ? { ...w, ...p } : w)));
  return (
    <div className="card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="tile h-10 w-10 bg-mint text-white"><Languages className="h-5 w-5" /></span>
          <div><h3 className="h-card">Слова урока</h3><p className="text-[13px] text-mute">После урока они попадут в тренажёр ученика</p></div>
        </div>
      </div>
      <div className="mt-5 space-y-2">
        <div className="hidden grid-cols-[1fr_1fr_1.4fr_40px] gap-2 px-1 text-[12px] font-semibold uppercase tracking-wide text-mute sm:grid"><span>Слово</span><span>Перевод</span><span>Пример</span><span /></div>
        {words.map((w, i) => (
          <div key={i} className="grid gap-2 rounded-2xl bg-paper/60 p-2 sm:grid-cols-[1fr_1fr_1.4fr_40px] sm:bg-transparent sm:p-0">
            <input className="input min-h-[42px]" value={w.word} onChange={(e) => up(i, { word: e.target.value })} placeholder="reliable" />
            <input className="input min-h-[42px]" value={w.translation} onChange={(e) => up(i, { translation: e.target.value })} placeholder="надёжный" />
            <input className="input min-h-[42px]" value={w.example || ""} onChange={(e) => up(i, { example: e.target.value || undefined })} placeholder="She is a reliable friend." />
            <button type="button" onClick={() => onChange(words.filter((_, j) => j !== i))} className="grid h-[42px] w-10 place-items-center rounded-xl text-mute hover:bg-coral-soft hover:text-coral" aria-label="Удалить слово"><X className="h-4 w-4" /></button>
          </div>
        ))}
        <button type="button" onClick={() => onChange([...words, { word: "", translation: "" }])} className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-[14px] font-semibold text-cobalt hover:bg-cobalt-soft"><Plus className="h-4 w-4" /> Слово</button>
      </div>
      {words.length === 0 && <p className="mt-2 flex items-center gap-2 text-[14px] text-mute"><Check className="h-4 w-4" /> Можно оставить пустым</p>}
    </div>
  );
}
