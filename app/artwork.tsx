import { Asterisk, Cake, CalendarDays, Camera, Check, Heart, HeartCrack } from "lucide-react";

export function Wordmark() {
  return (
    <span className="wordmark" aria-label="The Red Flag">
      The<span>Red<svg aria-hidden="true" viewBox="0 0 54 32">
        <path fill="#f21c2a" d="M1 32 5 5 21 1 38 11 53 8 35 25H19L5 31Z" />
        <path fill="#ff5351" d="M5 5 21 1 17 14Z" />
        <path fill="#cd0012" d="M17 14 38 11 35 25 19 25 5 31Z" />
        <path fill="#910010" d="M17 14 19 25 5 31Z" />
      </svg></span>Flag
    </span>
  );
}

export function Sticker() {
  return (
    <svg className="sticker" viewBox="0 0 160 160" aria-hidden="true">
      <defs>
        <path id="slogan" d="M21 80a59 59 0 1 1 118 0a59 59 0 1 1-118 0" />
      </defs>
      <circle cx="80" cy="80" r="78" fill="#e5fa45" stroke="#111" strokeWidth="2" />
      <text fontSize="16" fontWeight="900" letterSpacing="1.2">
        <textPath href="#slogan" textLength="368">DON’T GET YOUR HOPES UP. ✦ ✦ ✦ </textPath>
      </text>
      <g stroke="#111" strokeLinecap="round" strokeWidth="8" fill="none">
        <path d="m45 54 20 17m-1-19L47 73m47-19 20 17m-2-18L96 72" />
        <path d="M40 91q40 61 80-1M36 95l8-8m72-1 8 8" />
      </g>
    </svg>
  );
}

export function FlagArt() {
  return (
    <div className="flag-art" aria-hidden="true">
      <svg viewBox="0 0 720 660" className="scene">
        <defs>
          <pattern id="grid" width="58" height="58" patternUnits="userSpaceOnUse">
            <path d="M0 58V0H58" stroke="#444" strokeWidth="1.2" fill="none" />
          </pattern>
          <radialGradient id="grid-fade">
            <stop offset=".45" stopColor="white" />
            <stop offset="1" />
          </radialGradient>
          <mask id="grid-mask"><ellipse cx="360" cy="315" rx="410" ry="370" fill="url(#grid-fade)" /></mask>
          <linearGradient id="pole">
            <stop stopColor="#70000a" />
            <stop offset=".24" stopColor="#ff4343" />
            <stop offset=".52" stopColor="#e60618" />
            <stop offset="1" stopColor="#5a0008" />
          </linearGradient>
          <linearGradient id="fold" x2=".2" y2="1">
            <stop stopColor="#ff2635" />
            <stop offset="1" stopColor="#920015" />
          </linearGradient>
        </defs>
        <path d="M0 0H720V660H0Z" fill="url(#grid)" mask="url(#grid-mask)" />
        <g fill="none" stroke="#aaa" strokeWidth="2.5">
          <path d="M87 142V92h50m443 0h50v50M87 480v50h50m443 0h50v-50" />
          <path strokeWidth="1.5" d="M81 311h12m-6-6v12m537-6h12m-6-6v12M359 86v12m-6-6h12m-6 432v12m-6-6h12" />
        </g>
        <g className="fragments">
          <path fill="#fc2534" d="M121 205 75 161l11 53ZM538 63l56-44-22 55ZM644 339l49 20-54 16ZM363 449l-41 47 18-53Z" />
          <path fill="#930019" d="m75 161 11 53 8-17Zm463-98 34 11-8-10Zm106 276-5 36 16-17Z" />
          <path fill="none" stroke="#fa2034" strokeWidth="2" d="M167 86 139 20l58 36ZM552 389l50 21-58 22Z" />
          <path fill="#fc2534" d="m431 51 12-24 6 28Zm224 394 13 5-11 12ZM39 393l14-8 1 17Z" />
          <path fill="#f8f5ef" d="M482 77q0 24 21 24-21 0-21 25 0-25-21-25 21 0 21-24ZM104 351q0 17 15 17-15 0-15 17 0-17-15-17 15 0 15-17Z" />
        </g>
        <g className="flag">
          <g transform="rotate(14 218 136)">
            <rect fill="url(#pole)" x="207" y="106" width="22" height="556" rx="10" />
          </g>
          <g className="fabric">
            <path fill="#d8031c" d="M219 133 372 60 531 167 694 111 542 326 361 335 151 409Z" />
            <path fill="#ff3b46" d="M219 133 372 60 316 195Z" />
            <path fill="#ff1b27" d="M219 133 316 195 151 409Z" />
            <path fill="#e50015" d="M372 60 443 211 316 195Z" />
            <path fill="#ff2633" d="M372 60 531 167 443 211Z" />
            <path fill="#ba0018" d="M316 195 443 211 361 335Z" />
            <path fill="#8a0014" d="M151 409 316 195 361 335Z" />
            <path fill="#ac0014" d="M151 409 316 195 241 328Z" />
            <path fill="url(#fold)" d="M443 211 531 167 542 326Z" />
            <path fill="#75000e" d="M361 335 443 211 542 326Z" />
            <path fill="#ff1529" d="M531 167 694 111 539 240Z" />
            <path fill="#bf0016" d="M539 240 694 111 542 326Z" />
            <path fill="#ff5452" d="M531 167 694 111 534 183Z" />
          </g>
        </g>
      </svg>
      <Sticker />
    </div>
  );
}

export function StepArt({ step }: { step: number }) {
  const Icon = [Cake, CalendarDays, Asterisk, Heart, HeartCrack, Camera, Check][step - 1];
  return (
    <div className="step-art" aria-hidden="true">
      <div className="echoes">
        {[0, 1, 2, 3].map((layer) => (
          <span key={layer}>{step === 7 ? "OK" : "0" + step}</span>
        ))}
      </div>
      <div className="stamp"><Icon strokeWidth={2.4} /></div>
    </div>
  );
}
