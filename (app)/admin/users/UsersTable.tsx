"use client";
import { useMemo, useState, useTransition } from "react";
import { Search } from "lucide-react";
import { adjust, setRole, setTeacher } from "../actions";

type U = { id: string; full_name: string; email: string | null; phone: string | null; role: string; level: string | null; track: string | null; teacher_id: string | null; balance: number };

export default function UsersTable({ users }: { users: U[] }) {
  const [q, setQ] = useState("");
  const [role, setRoleF] = useState("all");
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const teachers = users.filter((u) => u.role === "teacher" || u.role === "admin");
  const shown = useMemo(
    () => users.filter((u) => (role === "all" || u.role === role) && (!q || `${u.full_name} ${u.email} ${u.phone}`.toLowerCase().includes(q.toLowerCase()))),
    [users, q, role],
  );
  const run = (p: Promise<{ error?: string; ok?: boolean }>, ok: string) => start(async () => { const r = await p; setMsg(r.error || ok); });
  const doAdjust = (u: U) => {
    const v = prompt(`Сколько уроков начислить ${u.full_name}? (отрицательное число — списать)`, "8");
    if (!v) return;
    const reason = prompt("Причина (видна ученику в истории)", Number(v) > 0 ? "Оплата" : "Корректировка") || "";
    run(adjust(u.id, Number(v), reason), "Баланс обновлён");
  };
  return (
    <div className="space-y-4">
      <h1 className="h-page">Пользователи · {users.length}</h1>
      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-[240px] flex-1">
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" />
          <input className="input pl-10" placeholder="Имя, email или телефон" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Поиск" />
        </div>
        <select className="input w-auto" value={role} onChange={(e) => setRoleF(e.target.value)} aria-label="Роль">
          <option value="all">Все роли</option><option value="student">Ученики</option><option value="parent">Родители</option><option value="teacher">Преподаватели</option><option value="admin">Админы</option>
        </select>
      </div>
      {msg && <p className="rounded-2xl bg-mint-soft p-3 font-semibold text-mint">{msg}</p>}
      <div className="card overflow-x-auto p-0">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="border-b border-line text-mute">
            <tr><th className="p-4">Пользователь</th><th className="p-4">Роль</th><th className="p-4">Уровень</th><th className="p-4">Преподаватель</th><th className="p-4 text-right">Баланс</th><th className="p-4" /></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {shown.map((u) => (
              <tr key={u.id}>
                <td className="p-4"><b className="block">{u.full_name || "—"}</b><span className="text-mute">{u.email}{u.phone ? ` · ${u.phone}` : ""}</span></td>
                <td className="p-4">
                  <select disabled={pending} defaultValue={u.role} onChange={(e) => confirm(`Сменить роль на «${e.target.value}»?`) ? run(setRole(u.id, e.target.value), "Роль изменена") : (e.target.value = u.role)} className="rounded-xl border border-line bg-white px-2 py-2" aria-label="Роль">
                    <option value="student">Ученик</option><option value="parent">Родитель</option><option value="teacher">Преподаватель</option><option value="admin">Админ</option>
                  </select>
                </td>
                <td className="p-4">{u.level || "—"} {u.track && <span className="text-mute">· {u.track}</span>}</td>
                <td className="p-4">
                  {u.role === "student" ? (
                    <select disabled={pending} defaultValue={u.teacher_id || ""} onChange={(e) => run(setTeacher(u.id, e.target.value || null), "Преподаватель назначен")} className="rounded-xl border border-line bg-white px-2 py-2" aria-label="Преподаватель">
                      <option value="">Не назначен</option>
                      {teachers.map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}
                    </select>
                  ) : "—"}
                </td>
                <td className="p-4 text-right font-semibold tabular-nums">{u.role === "student" ? u.balance : "—"}</td>
                <td className="p-4 text-right">{u.role === "student" && <button className="btn-ghost min-h-[36px] px-3 text-sm" onClick={() => doAdjust(u)}>Начислить</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
