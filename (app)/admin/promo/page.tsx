import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { fmtDate } from "@/lib/format";
import SubmitButton from "@/components/SubmitButton";

export const metadata = { title: "Промокоды" };

async function addPromo(fd: FormData) {
  "use server";
  const db = createClient();
  const code = String(fd.get("code") || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
  const percent = Number(fd.get("percent") || 0);
  if (!code || percent < 1 || percent > 100) return;
  await db.from("promo_codes").upsert({ code, percent, max_uses: Number(fd.get("max_uses") || 0) || null, expires_at: String(fd.get("expires_at") || "") || null, active: true });
  revalidatePath("/admin/promo");
}

async function togglePromo(code: string, active: boolean) {
  "use server";
  const db = createClient();
  await db.from("promo_codes").update({ active: !active }).eq("code", code);
  revalidatePath("/admin/promo");
}

export default async function Page() {
  const { supabase, profile } = await requireRole(["admin"]);
  const { data } = await supabase.from("promo_codes").select("*").order("created_at", { ascending: false });
  return (
    <div className="space-y-6">
      <h1 className="h-page">Промокоды</h1>
      <form action={addPromo} className="card grid gap-3 sm:grid-cols-5">
        <input name="code" required className="input uppercase sm:col-span-2" placeholder="Код, например WELCOME10" aria-label="Код" />
        <input name="percent" type="number" min={1} max={100} required className="input" placeholder="Скидка, %" aria-label="Скидка" />
        <input name="max_uses" type="number" min={1} className="input" placeholder="Лимит использований" aria-label="Лимит" />
        <input name="expires_at" type="date" className="input" aria-label="Действует до" />
        <SubmitButton className="sm:col-span-5">Создать промокод</SubmitButton>
      </form>
      <section className="card !p-0">
        <table className="w-full text-left text-[14px]">
          <thead className="border-b border-line text-[12px] uppercase tracking-wider text-mute"><tr><th className="px-6 py-3">Код</th><th className="px-3 py-3">Скидка</th><th className="px-3 py-3">Использован</th><th className="px-3 py-3">До</th><th className="px-6 py-3" /></tr></thead>
          <tbody className="divide-y divide-line">
            {(data || []).map((p) => (
              <tr key={p.code}>
                <td className="px-6 py-3 font-bold tracking-wider">{p.code}</td>
                <td className="px-3 py-3">{p.percent}%</td>
                <td className="px-3 py-3 tabular-nums">{p.used}{p.max_uses ? ` / ${p.max_uses}` : ""}</td>
                <td className="px-3 py-3 text-mute">{p.expires_at ? fmtDate(p.expires_at, profile.timezone) : "—"}</td>
                <td className="px-6 py-3 text-right"><form action={togglePromo.bind(null, p.code, p.active)}><button className={p.active ? "btn-ghost min-h-[36px] px-3 text-[13px]" : "btn-primary min-h-[36px] px-3 text-[13px]"}>{p.active ? "Выключить" : "Включить"}</button></form></td>
              </tr>
            ))}
            {!data?.length && <tr><td colSpan={5} className="px-6 py-6 text-mute">Промокодов пока нет</td></tr>}
          </tbody>
        </table>
      </section>
    </div>
  );
}
