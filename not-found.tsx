import Link from "next/link";
export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center bg-paper p-6 text-center">
      <div>
        <p className="font-serif text-[120px] italic leading-none text-ink/20">404</p>
        <p className="mt-4 text-[22px] font-bold tracking-tight">Такой страницы нет</p>
        <p className="mt-1 text-mute">Или у вас нет к ней доступа.</p>
        <Link href="/" className="btn-primary mt-8">На главную</Link>
      </div>
    </div>
  );
}
