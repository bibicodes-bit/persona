export default function Logo({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <rect width="32" height="32" rx="10" fill="#c8ff2e" />
        <circle cx="12" cy="14" r="3" fill="#10130a" />
        <circle cx="20" cy="14" r="3" fill="#10130a" opacity=".45" />
        <path d="M10.5 21c3.2 2.4 7.8 2.4 11 0" stroke="#10130a" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      </svg>
      {!compact && <span className="font-display text-[26px] leading-none tracking-tight">persona</span>}
    </span>
  );
}
