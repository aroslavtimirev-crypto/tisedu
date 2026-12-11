import Logo from "./Logo";

export default function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-5 py-10">
      <Logo />
      <h1 className="mt-10 text-[38px] numeral">{title}</h1>
      <div className="mt-4 rounded-2xl bg-sun-soft p-4 text-sm">Шаблон. Перед запуском замените текст документом, подготовленным юристом школы, и укажите реквизиты.</div>
      <div className="prose mt-8 space-y-4 text-[17px] leading-relaxed">{children}</div>
    </div>
  );
}
