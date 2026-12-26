import sharp from "sharp";
import type { Region } from "../lib/photo/context.ts";

// The drawn head occupies 128 by 160 units. Share its transform with the simulated detector.
const scenes = {
  "close-up": { width: 480, height: 600, x: 8, y: 10, scale: 3.625 },
  gym: { width: 512, height: 720, x: 90, y: 72, scale: 1 },
  bedroom: { width: 768, height: 512, x: 68, y: 54, scale: 1 },
};
type SetName = keyof typeof scenes;

export function faceBox(set: SetName): Region {
  const { width, height, x, y, scale } = scenes[set];
  return { x: x / width, y: y / height, width: 128 * scale / width, height: 160 * scale / height };
}

const skin = "#ffdeb1";
const ink = "#263344";
const head = `
  <path fill="${skin}" d="M0 68Q0 0 64 0T128 68L122 115L92 152Q64 168 36 152L6 115Z"/>
  <path fill="${ink}" d="M0 75V41Q0 0 64 0T128 41V75L116 39L103 27Q70 41 26 29L12 43Z"/>
  <path fill="#fff" d="M18 74Q36 59 50 73Q35 83 18 74M78 73Q94 59 110 74Q92 83 78 73"/>
  <g fill="${ink}"><circle cx="35" cy="72" r="6"/><circle cx="93" cy="72" r="6"/></g>
  <g fill="none" stroke-linecap="round">
    <path stroke="${ink}" stroke-width="5" d="M17 59Q31 52 50 60M78 60Q97 52 111 59"/>
    <path stroke="#c38259" stroke-width="2" d="M62 75L55 100L67 103M27 83L39 85M89 85L101 83M51 108L41 119M77 108L87 119"/>
    <path stroke="#8c4938" stroke-width="4" d="M46 125H82"/>
    <path stroke="#b96a51" stroke-width="2" d="M55 133H73"/>
  </g>`;

function adult(set: SetName) {
  const { x, y, scale } = scenes[set];
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    ${set === "close-up" ? "" : `
      <path fill="${ink}" d="M-15 364H143L152 670H78L64 445L50 670H-24Z"/>
      <path fill="${skin}" d="M36 130H92V190H36Z"/>
      <path fill="#347571" d="M36 169Q64 202 92 169L164 194L197 275L151 291L146 378H-18L-23 291L-69 275L-36 194Z"/>
      <path fill="${skin}" d="M-64 277L-26 290L-39 420Q-55 444-67 418Z"/>`}
    ${head}</g>`;
}

function gym(index: number, watchPhoto: 3 | 4) {
  const shift = (index - 2) * 5;
  return `
    <rect x="12" y="12" width="488" height="696" rx="16" fill="#91abb4"/>
    <path fill="#758696" d="M12 422H500V699H12Z"/>
    <path fill="none" stroke="#ddecf3" stroke-width="9" d="M34 122L115 41M33 74L66 41M403 673L477 599"/>
    <path stroke="#4c5665" stroke-width="14" d="M366 164V437M464 164V437"/>
    ${[202, 290, 378].map(y => `<g transform="translate(340 ${y})" stroke="${ink}">
      <path stroke-width="12" d="M0 0H150"/><path stroke-width="23" d="M20-32V32M130-32V32"/>
      <path stroke-width="10" d="M5-21V21M145-21V21"/></g>`).join("")}
    ${adult("gym")}
    <g transform="translate(${shift} 0)">
      <path fill="none" stroke="${skin}" stroke-width="39" stroke-linecap="round" stroke-linejoin="round"
        d="M264 347L290 401L273 208"/>
      <rect x="242" y="115" width="62" height="112" rx="10" fill="${ink}"/>
      <circle cx="256" cy="130" r="8" fill="#b3e3ef"/><circle cx="256" cy="130" r="5" fill="#152233"/>
      <path stroke="${skin}" stroke-width="14" stroke-linecap="round" d="M240 193L254 217M293 196H306M293 211H306"/>
      ${index + 1 === watchPhoto ? `<path stroke="${ink}" stroke-width="18" d="M255 250H298"/>
        <circle cx="276" cy="250" r="18" fill="#f6ec9b" stroke="${ink}" stroke-width="5"/>
        <path stroke="${ink}" stroke-width="3" fill="none" d="M276 239V250L285 253"/>` : ""}
    </g>
    <path stroke="${ink}" stroke-width="22" d="M101 526V638M402 526V638M57 638H147M358 638H447"/>
    <rect x="48" y="492" width="406" height="52" rx="15" fill="#3e4358"/>
    <rect x="48" y="487" width="406" height="32" rx="15" fill="#615e78"/>
    <g transform="translate(${270 - shift} 485)">
      <path fill="#ffcd71" d="M0 0H100L92 140L67 135L39 144L2 138L8 34Z"/>
      <path stroke="#ae6337" stroke-width="5" d="M4 118H92M5 107H94"/>
      <path stroke="#fff0c1" stroke-width="5" d="M6 30H98"/>
    </g>`;
}

const bedroom = `
  <path fill="#736173" d="M0 384H768V512H0Z"/>
  <rect x="238" y="111" width="333" height="305" rx="24" fill="#634453"/>
  <rect x="255" y="144" width="160" height="95" rx="24" fill="#fff4d8" transform="rotate(-8 335 190)"/>
  <rect x="398" y="168" width="147" height="80" rx="19" fill="#e5d4c8" transform="rotate(11 470 208)"/>
  <path fill="#7080ad" d="M230 240L302 212L369 251L467 221L553 239V422H230Z"/>
  <path fill="#4c5b88" d="M230 302L334 263L373 322L449 268L551 310V426H230Z"/>
  <path fill="#e7ac4e" d="M300 300L323 256L349 248Q383 275 395 238L448 254L461 282L430 298L415 286L423 353L331 366L343 284Z"/>
  <path fill="#a0c8be" d="M285 449L331 420L381 435L391 403L459 454L435 483L354 471Z"/>
  <rect x="477" y="379" width="258" height="133" fill="#834f3d"/>
  <rect x="491" y="432" width="230" height="66" rx="6" fill="#ae7259"/>
  <circle cx="606" cy="465" r="8" fill="${ink}"/>
  <path fill="#d99b69" d="M490 297H724L750 416H456Z"/>
  <rect x="478" y="341" width="147" height="62" rx="11" fill="${ink}" transform="rotate(-5 478 341)"/>
  <circle cx="494" cy="356" r="9" fill="#a4def1"/><circle cx="494" cy="356" r="6" fill="${ink}"/>
  <circle cx="495" cy="377" r="8" fill="#a4def1"/><circle cx="495" cy="377" r="5" fill="${ink}"/>
  <rect x="554" y="306" width="154" height="94" rx="6" fill="#702b43"/>
  <rect x="567" y="376" width="139" height="18" fill="#fff4de"/>
  <rect x="554" y="283" width="154" height="95" rx="5" fill="#ae3654"/>
  <path stroke="#792b43" stroke-width="6" d="M570 285V377"/>
  <path fill="#ffe298" d="M655 377H678V412L666 403L655 412Z"/>
  ${adult("bedroom")}
  <path stroke="${skin}" stroke-width="36" stroke-linecap="round" d="M242 333L253 463"/>`;

export async function drawPhotos(set: SetName, watchPhoto: 3 | 4 = 3): Promise<File[]> {
  const { width, height } = scenes[set];
  const background = { "close-up": "#fff8e8", gym: ink, bedroom: "#a68a89" }[set];
  return Promise.all(Array.from({ length: set === "gym" ? 5 : 1 }, async (_, i) => {
    const drawing = set === "gym" ? gym(i, watchPhoto) : set === "bedroom" ? bedroom : adult(set);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
      <rect width="100%" height="100%" fill="${background}"/>${drawing}</svg>`;
    const png = await sharp(Buffer.from(svg)).removeAlpha().png().toBuffer();
    return new File([new Uint8Array(png)], `fixture-${i + 1}.png`, { type: "image/png" });
  }));
}
