const TZ_FALLBACK = "Asia/Almaty";

export function tz(t?: string | null) {
  return t || TZ_FALLBACK;
}

export function fmtDate(iso: string, timeZone?: string | null, opts: Intl.DateTimeFormatOptions = {}) {
  return new Intl.DateTimeFormat("ru-RU", { timeZone: tz(timeZone), day: "numeric", month: "long", ...opts }).format(new Date(iso));
}

export function fmtTime(iso: string, timeZone?: string | null) {
  return new Intl.DateTimeFormat("ru-RU", { timeZone: tz(timeZone), hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

export function fmtDay(iso: string, timeZone?: string | null) {
  return new Intl.DateTimeFormat("ru-RU", { timeZone: tz(timeZone), weekday: "short", day: "numeric", month: "short" }).format(new Date(iso));
}

export function dayKey(iso: string, timeZone?: string | null) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: tz(timeZone) }).format(new Date(iso));
}

export function relDay(iso: string, timeZone?: string | null) {
  const k = dayKey(iso, timeZone);
  const today = dayKey(new Date().toISOString(), timeZone);
  const tm = dayKey(new Date(Date.now() + 864e5).toISOString(), timeZone);
  if (k === today) return "Сегодня";
  if (k === tm) return "Завтра";
  return fmtDate(iso, timeZone, { weekday: "long" });
}

export function plural(n: number, one: string, few: string, many: string) {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
}

export function money(amount: number, currency = "RUB") {
  return new Intl.NumberFormat("ru-RU", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);
}

export function initials(name?: string | null) {
  const p = (name || "?").trim().split(/\s+/);
  return ((p[0]?.[0] || "") + (p[1]?.[0] || "")).toUpperCase() || "?";
}

// смещение часового пояса (мс) в момент t
function tzOffset(t: number, timeZone: string) {
  const p = new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(new Date(t));
  const g = (k: string) => Number(p.find((x) => x.type === k)?.value);
  return Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"), g("second")) - t;
}

// «2026-12-15 19:00 в поясе tz» → ISO в UTC
export function zonedToIso(date: string, hour: number, minute: number, timeZone: string) {
  const [y, m, d] = date.split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d, hour, minute);
  let t = guess - tzOffset(guess, timeZone);
  t = guess - tzOffset(t, timeZone);
  return new Date(t).toISOString();
}

export function addDays(date: string, n: number) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
