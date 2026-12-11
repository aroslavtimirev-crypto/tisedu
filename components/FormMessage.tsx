import { AlertCircle, CheckCircle2 } from "lucide-react";

export default function FormMessage({ state }: { state?: { error?: string; ok?: string } }) {
  if (!state?.error && !state?.ok) return null;
  const ok = !!state.ok;
  return (
    <div role="status" className={`flex gap-2 rounded-2xl p-3 text-sm ${ok ? "bg-mint-soft text-mint" : "bg-coral-soft text-coral"}`}>
      {ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 flex-none" /> : <AlertCircle className="mt-0.5 h-4 w-4 flex-none" />}
      <span className="font-medium">{state.error || state.ok}</span>
    </div>
  );
}
