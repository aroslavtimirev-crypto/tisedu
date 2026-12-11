import Logo from "@/components/Logo";
import AuthVisual from "@/components/AuthVisual";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen bg-paper lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="flex flex-col px-6 py-8 sm:px-14">
        <Logo />
        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-12">{children}</div>
        <p className="text-[11px] uppercase tracking-[.18em] text-mute">© {new Date().getFullYear()} Timiryov Intellectual School</p>
      </div>
      <div className="lg:sticky lg:top-0 lg:h-screen"><AuthVisual /></div>
    </div>
  );
}
