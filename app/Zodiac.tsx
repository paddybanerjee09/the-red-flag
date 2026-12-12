import { useEffect, useEffectEvent, useRef } from "react";
import { ArrowRight } from "lucide-react";
import { months, zodiacSign } from "../lib/zodiac";
import styles from "./Zodiac.module.css";

type Birthday = { month: number; day: number };

export function BirthdayFields({ month, day, onChange }: Birthday & {
  onChange: (month: number, day: number) => void;
}) {
  const dayCount = months[month - 1]?.days ?? 0;
  return (
    <div className={styles.fields}>
      <label>
        Month
        <select required value={month || ""} onChange={(event) => {
          const next = Number(event.target.value);
          onChange(next, day <= months[next - 1].days ? day : 0);
        }}>
          <option value="" disabled>Month</option>
          {months.map(({ name }, index) => (
            <option key={name} value={index + 1}>{name}</option>
          ))}
        </select>
      </label>
      <label>
        Day
        <select required disabled={!month} value={day || ""}
          onChange={(event) => onChange(month, Number(event.target.value))}>
          <option value="" disabled>Day</option>
          {Array.from({ length: dayCount }, (_, i) => (
            <option key={i} value={i + 1}>{i + 1}</option>
          ))}
        </select>
      </label>
    </div>
  );
}

// Uniform linework across platforms, including those that turn zodiac glyphs into emoji.
const symbols = {
  Aquarius: "M9 46 29 30 39 42 59 26 69 38 89 22 M9 77 29 61 39 73 59 57 69 69 89 53",
  Pisces: "M18 13Q53 50 18 87 M82 13Q47 50 82 87 M10 50H90",
  Aries: "M21 49C-7 19 45 -16 50 53V87 M79 49C107 19 55 -16 50 53",
  Taurus: "M11 12Q50 63 89 12 M50 37A26 26 0 1 1 49.9 37",
  Gemini: "M15 12Q50 27 85 12 M15 88Q50 73 85 88 M33 18V82 M67 18V82",
  Cancer: "M87 32C65 8 13 15 13 39a13 13 0 1 0 .1 -1 M13 68C35 92 87 85 87 61a13 13 0 1 0 -.1 1",
  Leo: "M40 56a15 15 0 1 1 -.1 -1C10 1 84 -6 71 43S69 95 89 75",
  Virgo: "M8 17Q19 15 19 35V70 M19 35Q33 1 40 28V70 M40 35Q54 1 61 28V67Q61 86 82 87 M61 48C86 8 111 67 48 86",
  Libra: "M10 79H90 M10 60H36A24 24 0 1 1 64 60H90",
  Scorpio: "M8 18Q19 16 19 35V70 M19 35Q33 1 40 28V70 M40 35Q54 1 61 28V63Q61 85 91 70 M76 63 91 70 84 84",
  Sagittarius: "M15 85 83 17H46 M83 17V54 M14 46 54 86",
  Capricorn: "M7 31Q21 0 27 29L35 69Q40 13 52 13C66 13 47 73 76 73A13 13 0 1 0 63 60Q62 83 39 87",
};

export function ZodiacReveal({ month, day, subject, onNext }: Birthday & {
  subject: string;
  onNext: () => void;
}) {
  const sign = zodiacSign(month, day);
  const next = useRef<HTMLButtonElement>(null);
  const advance = useEffectEvent(onNext);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    next.current?.focus({ preventScroll: true });
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setTimeout(() => advance(), 4000);
    return () => window.clearTimeout(timer);
  }, []);

  if (!sign) return null;
  return (
    <section className={styles.reveal}>
      <svg viewBox="0 0 320 320" aria-hidden="true" className={styles.chart}>
        <g className={styles.orbit} fill="none" stroke="currentColor">
          <circle cx="160" cy="160" r="132" strokeDasharray="2 6" strokeWidth="10" />
          <circle cx="160" cy="160" r="145" />
          <ellipse cx="160" cy="160" rx="176" ry="62" transform="rotate(-34 160 160)" />
          <circle cx="58" cy="57" r="8" fill="currentColor" />
          <path fill="var(--paper)" d="M256 225Q259 252 286 255Q259 258 256 285Q253 258 226 255Q253 252 256 225" />
        </g>
        <circle cx="160" cy="160" r="111" fill="currentColor" />
        <path className={styles.glyph} d={symbols[sign]} transform="translate(85 85) scale(1.5)"
          pathLength="1" stroke="var(--ink)" strokeWidth="8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div className={styles.result}>
        <p>{subject} · {months[month - 1].name} {day}</p>
        <h1 id="sun-sign">{sign}</h1>
        <button type="button" className="pill" ref={next} onClick={onNext} aria-describedby="sun-sign">
          Next <ArrowRight size={20} />
        </button>
      </div>
    </section>
  );
}
