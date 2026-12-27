export function SeedpathLogo() {
  return (
    <span className="inline-flex items-center gap-2.5 font-display text-h3 font-bold text-ink">
      <svg viewBox="0 0 400 400" width="38" height="38" aria-hidden>
        <defs>
          <linearGradient id="sg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#2A14FF" />
            <stop offset="1" stopColor="#8B00C9" />
          </linearGradient>
        </defs>
        <rect width="400" height="400" rx="92" fill="url(#sg)" />
        <path d="M115 300C115 225 255 260 255 160" fill="none" stroke="#fff" strokeWidth="28" strokeLinecap="round" />
        <circle cx="115" cy="302" r="20" fill="#fff" />
        <path d="M255 160C250 100 295 75 330 75C335 125 300 160 255 160Z" fill="#fff" />
        <path d="M255 205C215 205 190 180 190 145C230 145 255 170 255 205Z" fill="#fff" />
      </svg>
      Seedpath
    </span>
  );
}
