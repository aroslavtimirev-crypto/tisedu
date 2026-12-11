export default function Ring({ value, label, size = 120 }: { value: number; label: string; size?: number }) {
  const r = 50;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} className="flex-none" role="img" aria-label={`${Math.round(v * 100)}%`}>
      <circle cx="60" cy="60" r={r} fill="none" stroke="#E9E6DF" strokeWidth="6" />
      <circle cx="60" cy="60" r={r} fill="none" stroke="#681E32" strokeWidth="6" strokeLinecap="round" strokeDasharray={`${c * v} ${c}`} transform="rotate(-90 60 60)" style={{ transition: "stroke-dasharray 1s ease" }} />
      <text x="60" y="58" textAnchor="middle" className="font-display" fontSize="22" fontWeight="700" fill="#0B1020">{label}</text>
      <text x="60" y="78" textAnchor="middle" fontSize="12" fill="#6B7088">{Math.round(v * 100)}%</text>
    </svg>
  );
}
