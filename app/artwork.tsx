import { useId, type CSSProperties } from "react";
import {
  Asterisk, Beer, BookOpen, Briefcase, Cake, CalendarDays, Camera, Check, Cpu, Heart, HeartCrack,
  House, Martini, Music, PartyPopper, Plane,
} from "lucide-react";
import type { Spot } from "./story";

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

// Block centres on the illustrated street grid, in SVG units.
const mapSites = {
  vacation: { x: -105, y: 24, icon: Plane },
  work: { x: -35, y: -120, icon: Briefcase },
  bar: { x: 35, y: 72, icon: Martini },
  ex: { x: 175, y: -72, icon: House },
  party: { x: -175, y: 24, icon: PartyPopper },
  club: { x: 35, y: -120, icon: Music },
  frat: { x: 175, y: 120, icon: Beer },
  library: { x: -105, y: -72, icon: BookOpen },
  custom: { x: -35, y: 72, icon: Cpu }, // demo: the chip sales meeting
} satisfies Record<Spot, { x: number; y: number; icon: typeof Plane }>;

type MapProps = { spot: Spot; phase: "hidden" | "building" | "revealed" };

function CityBlock({ spot }: { spot: Spot }) {
  const columns = spot === "frat" || spot === "library";
  const canopy = spot === "club" || spot === "bar";
  return (
    <g className="map-block">
      <rect x="-31" y="-20" width="62" height="40" fill="#b3e2ca" />
      <path d="M-23-8H23V15H-23Z" fill="#326e58" />
      <path d="M-21-8H21V13H-21Z" fill="#ffe4bc" />
      <path d="M-23-13H23V7H-23Z" fill="#ff784f" />
      {spot === "vacation" || spot === "work" ? (
        <>
          <rect x="-19" y="-10" width="38" height="14" fill={spot === "vacation" ? "#4aceff" : "#ffb282"} />
          <path d="M-17 10H17" stroke="#813747" strokeWidth="4" strokeDasharray="4 2" />
        </>
      ) : (
        <>
          <path d="M-23 7L-15-3H15L23 7Z" fill="#d43833" />
          <path d="M-23-13L-15-3-23 7ZM23-13L15-3 23 7Z" fill="#ff5543" />
          <path d="M-18 10H18" stroke="#813747" strokeWidth="6" strokeDasharray={columns ? "3 3" : "6 4"} />
          {canopy && <path d="M-22 9H22" stroke="#ff423b" strokeWidth="6" strokeDasharray="4 4" />}
        </>
      )}
    </g>
  );
}

export function LocationMap({ spot, phase }: MapProps) {
  const id = useId();
  const { x, y, icon: Venue } = mapSites[spot];
  const camera = { "--pan-x": `${-x}px`, "--pan-y": `${-y}px` } as CSSProperties;

  return (
    <svg className="location-map" data-phase={phase} viewBox="-270 -170 540 340" aria-hidden="true">
      <defs>
        <g id={id + "-trees"}>
          <path d="M-5 3a5 5 0 1 0 10 0a5 5 0 1 0-10 0M3 6a4 4 0 1 0 8 0a4 4 0 1 0-8 0" fill="#0b6453" />
          <circle r="5" fill="#079369" />
          <circle cx="6" cy="3" r="4" fill="#30c47e" />
        </g>
        <path id={id + "-roofs"} d="M9 9h21v28H9zM35 12h25v13H35zM80 9h12v28H80zM96 9h34v28h-14V20H96zM10 57h48v10H23v17H10zM30 73h15v11H30zM79 57h23v27H79zM111 58h17v12h-17z" />
        <pattern id={id + "-blocks"} width="140" height="96" patternUnits="userSpaceOnUse">
          <rect width="140" height="96" fill="#fff1d6" />
          <path d="M4 4h62v40H4zM74 4h62v40H74zM4 52h62v40H4zM74 52h62v40H74z" fill="#b3e2ca" />
          <use href={"#" + id + "-roofs"} fill="#6eafa4" y="3" />
          <use href={"#" + id + "-roofs"} fill="#89cdc0" />
          <path d="M12 12h15v4H12zM87 63h9v7h-9zM33 76h7v4h-7zM98 12h27v3H98z" fill="#e0efce" />
          <use href={"#" + id + "-trees"} x="48" y="33" />
          <use href={"#" + id + "-trees"} x="54" y="78" />
          <use href={"#" + id + "-trees"} x="102" y="31" />
        </pattern>
        <g id={id + "-park"}>
          <rect x="-31" y="-44" width="62" height="88" fill="#58db86" rx="3" />
          <path d="M-31-38L31 15M0 44V-12L25-44M0-12L-31 24" stroke="#ebf7c9" strokeWidth="3" fill="none" />
          <ellipse cx="15" cy="23" rx="9" ry="14" fill="#4ca7ed" transform="rotate(29 15 23)" />
          {[[-18, -11], [-21, 2], [-5, -30], [16, -15], [12, -25], [-18, 29]].map(([tx, ty]) => (
            <use key={tx + ":" + ty} href={"#" + id + "-trees"} x={tx} y={ty} />
          ))}
        </g>
        <path id={id + "-river"} d="M-500 246C-260 226-237 76-113 67S23 15 85-61S162-177 500-216" />
        <path id={id + "-avenues"} d="M-650-144H650M-650-48H650M-650 48H650M-650 144H650M-140-500V500M0-500V500M140-500V500" />
      </defs>
      <g className="map-camera" style={camera}>
        <rect x="-900" y="-600" width="1800" height="1200" fill={`url(#${id}-blocks)`} />
        <use href={"#" + id + "-park"} x="-175" y="-96" />
        <use href={"#" + id + "-park"} x="105" y="96" />
        {phase !== "hidden" && <g transform={`translate(${x} ${y})`}><CityBlock spot={spot} /></g>}
        <g fill="none">
          <use href={"#" + id + "-river"} stroke="#62dc9e" strokeWidth="55" />
          <use href={"#" + id + "-river"} stroke="#258bdf" strokeWidth="41" />
          <use href={"#" + id + "-river"} stroke="#52bef7" strokeWidth="34" />
          <use href={"#" + id + "-river"} stroke="#a2e4ff" strokeWidth="2" strokeDasharray="17 13 6 18" />
          <use href={"#" + id + "-avenues"} stroke="#25594d" strokeWidth="13" />
          <use href={"#" + id + "-avenues"} stroke="#fff1d6" strokeWidth="11" />
          <use href={"#" + id + "-avenues"} stroke="#e3bc82" strokeWidth="1.5" strokeDasharray="7 4" />
        </g>
      </g>
      <ellipse className="map-shadow" cx="0" cy="56" rx="24" ry="8" fill="#101612" opacity=".48" />
      {phase !== "hidden" && (
        <g transform="translate(0 56)">
          <circle className="map-ring" r="62" stroke="#e60019" strokeWidth="6" fill="none" />
        </g>
      )}
      <g className="map-pin">
        <path d="M0 56C-13 36-69-5-69-51a69 69 0 1 1 138 0C69-5 13 36 0 56Z" fill="#ed0021" stroke="#101612" strokeWidth="6" />
        <circle cy="-51" r="49" fill="#fff1d6" stroke="#101612" strokeWidth="5" />
        {phase === "hidden"
          ? <text x="0" y="-21" textAnchor="middle" fill="#101612" fontFamily="var(--display)" fontWeight="700" fontSize="88">?</text>
          : <Venue x="-29" y="-80" size={58} color="#101612" strokeWidth={2.3} />}
      </g>
    </svg>
  );
}
