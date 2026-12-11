export default function Loading() {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Загрузка">
      <div className="h-4 w-40 rounded-full bg-ink/[.06]" />
      <div className="h-10 w-72 rounded-2xl bg-ink/[.07]" />
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="h-64 rounded-xl3 bg-gradient-to-br from-violet/15 to-pink/10 lg:col-span-8" />
        <div className="h-64 rounded-xl3 bg-ink/[.05] lg:col-span-4" />
      </div>
      <div className="grid gap-6 md:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="h-36 rounded-xl3 bg-ink/[.05]" />)}
      </div>
    </div>
  );
}
