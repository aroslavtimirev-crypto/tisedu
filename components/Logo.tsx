import Link from "next/link";
import clsx from "clsx";

/* Монограмма TIS из фирменного логотипа (public/brand). Пропорции знака 750×508 */
export function Mark({ dark, size = 36 }: { dark?: boolean; size?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={dark ? "/brand/mark-ivory.png" : "/brand/mark-burgundy.png"} alt="" width={Math.round(size * 1.48)} height={size} style={{ height: size, width: "auto" }} className="flex-none select-none" draggable={false} />
  );
}

export default function Logo({ dark, href = "/", full = true }: { dark?: boolean; href?: string; full?: boolean }) {
  return (
    <Link href={href} className="group flex items-center gap-3" aria-label="TIS — Timiryov Intellectual School, на главную">
      <Mark dark={dark} size={full ? 34 : 30} />
      {full && (
        <span className={clsx("hidden whitespace-nowrap border-l pl-3 text-[9px] font-medium uppercase leading-[1.55] tracking-[.2em] sm:block", dark ? "border-paper/25 text-paper/80" : "border-ink/15 text-ink/70")}>
          Timiryov<br />Intellectual School
        </span>
      )}
    </Link>
  );
}

/* Полный логотип с подписью — для лендинга, входа, сертификата */
export function Emblem({ dark, className }: { dark?: boolean; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={dark ? "/brand/logo-ivory.png" : "/brand/logo-burgundy.png"} alt="TIS — Timiryov Intellectual School" width={1139} height={584} className={clsx("h-auto select-none", className)} draggable={false} />;
}
