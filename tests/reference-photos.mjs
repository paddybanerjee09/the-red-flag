import sharp from "sharp";

// Synthetic source images for the local Wrapped browser harness.
const glint = (x, y, size) => `<path transform="translate(${x} ${y}) scale(${size})"
  d="M0-1Q.08-.08 1 0Q.08.08 0 1Q-.08.08-1 0Q-.08-.08 0-1" fill="#fff5db"/>`;

const selfie = `
  <path fill="#ff479e" d="M0 0H512V512H0Z"/>
  <g transform="rotate(-5 256 256)">
    <defs><clipPath id="glass"><path d="M94 437V209a154 154 0 0 1 308 0V437Z"/></clipPath></defs>
    <path d="M83 475V224a179 179 0 0 1 358 0V475Z" fill="#31143e"/>
    <path d="M71 459V209a177 177 0 0 1 354 0V459Z" fill="#fff5db" stroke="#211536" stroke-width="8"/>
    <g clip-path="url(#glass)">
      <path fill="#bfacff" d="M94 55H402V437H94Z"/>
      <path fill="#e7e0ff" d="M80 226L250 56H315L80 291ZM80 312L336 56H354L80 330ZM260 450L420 290V390L360 450Z"/>
      <path fill="#211536" d="M144 223Q109 142 165 139C183 72 316 115 288 185L267 225Z"/>
      <path fill="#ffac73" d="M187 214H249V305H187Z"/>
      <path fill="#ce573e" d="M187 227H249V284Q207 273 187 227"/>
      <path fill="#ffac73" d="M174 205C143 178 143 231 176 233C215 295 279 269 278 155Q243 185 184 178Z"/>
      <path fill="#fff5db" d="M150 303L182 275Q224 307 255 274L320 368V460H150Z"/>
      <path fill="#363de5" d="M81 460L110 341Q116 308 164 297L185 265L226 396L254 264L364 311L409 460Z"/>
      <path fill="#221b85" d="M185 265L143 329L176 326L157 351L226 396ZM254 264L295 317L270 320L285 340L226 396Z"/>
      <g transform="rotate(10 297 238)">
        <rect x="252" y="159" width="86" height="156" rx="16" fill="#e5fa45" stroke="#211536" stroke-width="7"/>
        <rect x="262" y="171" width="25" height="49" rx="12" fill="#211536"/>
        <path stroke="#abc6ff" stroke-linecap="round" stroke-width="13" d="M274 184h1M274 206h1"/>
        <path fill="#ffac73" d="M332 233Q353 227 356 259L360 348H302L295 305Z"/>
        <path stroke="#ffac73" stroke-width="19" stroke-linecap="round" d="M339 241H301M337 264H291M337 287H300M335 310H311"/>
        <path fill="#405cff" d="M282 327H372L424 480H261Z"/>
        <path fill="#211536" d="M291 335H362V342H291Z"/>
      </g>
      ${glint(301, 181, 31)}
    </g>
  </g>
  ${glint(58, 98, 36)}${glint(443, 82, 20)}${glint(459, 364, 39)}`;

const phone = (x, y, angle, screen, accent) => `
  <g transform="translate(${x} ${y}) rotate(${angle})">
    <rect x="-71" y="-132" width="180" height="318" rx="36" fill="#09525a"/>
    <rect x="-90" y="-159" width="180" height="318" rx="36" fill="#211536"/>
    <rect x="-80" y="-149" width="160" height="298" rx="26" fill="${screen}"/>
    <rect x="-32" y="-141" width="64" height="14" rx="7" fill="#211536"/>
    <circle r="62" cy="-25" fill="${accent}"/>
    <path d="M-37-48Q-29-65-19-57L-8-39L-17-28Q-11-12 5-8L16-17L35-4Q41 6 24 12Q-23 8-37-48" fill="#211536"/>
    <circle cx="-35" cy="96" r="22" fill="#fff5db"/><circle cx="35" cy="96" r="22" fill="#211536"/>
    <path stroke="#211536" stroke-width="5" d="M-43 88L-27 104M-43 104L-27 88"/>
    <path stroke="#fff5db" stroke-width="5" fill="none" d="M24 95L32 103L46 87"/>
  </g>`;

const pair = `
  <path fill="#15c4ae" d="M0 0H512V512H0Z"/>
  <path fill="#0ba594" d="M0 444L512 119V229L0 512ZM198 512L512 276V302L251 512Z"/>
  ${phone(144, 211, -15, "#ff479e", "#fff5db")}
  ${phone(352, 288, 13, "#8957ff", "#e5fa45")}
  ${glint(44, 352, 29)}${glint(271, 69, 19)}${glint(438, 61, 42)}${glint(168, 441, 33)}`;

export const photos = await Promise.all([selfie, pair].map(async (scene, i) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${scene}</svg>`;
  const buffer = await sharp(Buffer.from(svg)).removeAlpha().png().toBuffer();
  return { name: `frame-${i}.png`, mimeType: "image/png", buffer };
}));
