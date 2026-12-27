import { ArrowRight, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { seedpath, seedpathPrograms } from "@/config/seedpath";
import { formatSoles } from "@/lib/utils";

export function Webinar() {
  return (
    <aside className="theme-light mx-auto w-full max-w-lg overflow-hidden rounded-lg bg-surface-0 shadow-elevated">
      <svg viewBox="0 0 520 218" className="w-full" aria-hidden>
        <defs>
          <linearGradient id="cielo" x2="0" y2="1">
            <stop stopColor="var(--color-violeta-400)" />
            <stop offset="1" stopColor="var(--color-violeta-100)" />
          </linearGradient>
          <linearGradient id="valle" x2="1" y2="1">
            <stop stopColor="var(--color-turquesa-500)" />
            <stop offset="1" stopColor="var(--color-cian-500)" />
          </linearGradient>
        </defs>
        <path fill="url(#cielo)" d="M0 0h520v218H0z" />
        <circle cx="320" cy="100" r="62" fill="white" />
        <g stroke="white" strokeOpacity=".45" fill="none">
          {[78, 94, 110].map((r) => <circle key={r} cx="320" cy="100" r={r} />)}
        </g>
        <path className="fill-violeta-500" d="M0 96 95 44l39 28 14-6 86 56 96-47 18 8 75-44 97 54v125H0Z" />
        <path className="fill-violeta-700" d="m0 132 54-24 29 8 87-46 108 60 102-52 53 20 87-45v165H0Z" />
        <path className="fill-noche-900" d="M0 92Q108 66 304 154Q446 84 520 94V218H0Z" />
        <path fill="url(#valle)" d="M92 218Q300 105 520 104V218Z" />
        <g className="stroke-turquesa-800" fill="none" strokeWidth="4">
          {Array.from({ length: 9 }, (_, i) => (
            <path key={i} d={`M${152 + i * 56} 226 Q${310 + i * 20} ${130 + i * 6} 530 ${106 + i * 11}`} />
          ))}
        </g>
        <path className="fill-violeta-600" d="M0 108Q190 115 387 218H0Z" />
        <g className="stroke-violeta-300" strokeWidth="3" fill="none">
          {Array.from({ length: 7 }, (_, i) => (
            <path key={i} d={`M-5 ${112 + i * 10} Q127 ${131 + i * 9} ${356 - 54 * i} 223`} />
          ))}
        </g>
        <path className="fill-noche-900" d="M0 173q92-12 238 45H0Z" />
        <g className="fill-turquesa-500">
          <path d="M97 207Q75 115 140 56Q148 121 97 172Q93 191 100 207Z" />
          <path d="M94 168Q35 144 31 73Q100 98 94 168" />
          <path d="M96 193Q113 133 188 134Q166 186 96 193" />
          <path d="M88 190Q35 192 14 143Q74 148 88 190" />
        </g>
        <g className="stroke-noche-900" strokeWidth="2" fill="none" strokeLinecap="round">
          <path d="M89 194Q87 135 128 82M49 103Q91 153 91 193M95 187Q127 160 166 144M35 155 84 188" />
          <path d="M197 46q7-2 12 6q3-9 13-11M227 26q6-1 9 5q2-7 8-8" />
        </g>
      </svg>
      <div className="p-5 sm:p-7">
        <div className="flex items-center justify-between gap-3 text-body-sm font-semibold text-acento">
          <span>Webinar en vivo</span>
          <span className="tabular">{formatSoles(seedpathPrograms[0].price)}</span>
        </div>
        <h2 className="mt-2 font-display text-h3 font-semibold text-ink">{seedpath.career}</h2>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4">
          <time dateTime="2027-01-23" className="flex items-center gap-2 text-body-sm font-medium text-graphite">
            <CalendarDays className="size-5 text-acento" aria-hidden /> {seedpath.webinarDate}
          </time>
          <Button href="#inscripcion">Inscribirme <ArrowRight aria-hidden /></Button>
        </div>
      </div>
    </aside>
  );
}
