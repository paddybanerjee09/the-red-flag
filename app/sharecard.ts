// Draws the shareable summary card locally on a canvas. Nothing is uploaded.
import { sceneCopy } from "./scene";
import { portraitFocus } from "./portraitFocus";
import type { Story } from "./story";

export const formats = {
  story: { label: "Story", ratio: "9:16", width: 1080, height: 1920 },
  portrait: { label: "Portrait", ratio: "4:5", width: 1080, height: 1350 },
  square: { label: "Square", ratio: "1:1", width: 1080, height: 1080 },
} as const;

export type Format = keyof typeof formats;

type Card = { story: Story; title: string; format: Format; photo?: File; site: string; result?: string };

const ink = "#090909";
const cream = "#fff1d6";
const red = "#e60019";
const muted = "#5c5048";
const poster = '"Barlow Condensed", Impact, sans-serif';
const display = '"Space Grotesk Variable", sans-serif';

// The track list and individual exports use identical text and ordering.
export function resultRows(story: Story) {
  const copy = sceneCopy(story);
  return [
    { id: "score", label: "Cheater Score", value: `${story.score}/100`, line: story.scoreLine, color: "#e5fa45" },
    { id: "excuse", label: "Go-to excuse", value: copy.reply, line: copy.excuseCaption, color: "#ff479e" },
    { id: "caught", label: "Odds of getting caught", value: `${story.caught}%`, line: story.caughtLine, color: "#405cff" },
    {
      id: "credibility", label: "Alibi credibility", value: `${story.credibility}%`,
      line: story.credibilityLine, color: "#c9b6ff",
    },
    { id: "type", label: "Cheater type", value: story.type.title, line: story.type.line, color: "#8957ff" },
    {
      id: "spot", label: "Cheat where", value: copy.venue, color: "#ff7433",
      line: copy.sceneCaption,
    },
    { id: "partner", label: "Cheating with", value: story.partner.title, line: story.partner.line, color: "#fff1d6" },
  ];
}

const scale = {
  story: { title: 172, big: 236, value: 52, label: 28, gap: 72, details: 4, quote: true },
  portrait: { title: 118, big: 150, value: 38, label: 24, gap: 40, details: 4, quote: false },
  square: { title: 96, big: 128, value: 34, label: 22, gap: 30, details: 2, quote: false },
};

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    // Keep scores and ordinary words intact so fitBlock can scale them as a unit.
    // Split unusually long words only at grapheme boundaries.
    if (word.length > 16 && ctx.measureText(word).width > max && Intl.Segmenter) {
      if (line) lines.push(line);
      line = "";
      for (const { segment } of new Intl.Segmenter().segment(word)) {
        if (line && ctx.measureText(line + segment).width > max) {
          lines.push(line);
          line = "";
        }
        line += segment;
      }
      continue;
    }
    const next = line ? line + " " + word : word;
    if (line && ctx.measureText(next).width > max) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  return line ? [...lines, line] : lines;
}

async function drawPhoto(ctx: CanvasRenderingContext2D, file: File, x: number, y: number, size: number) {
  const image = await createImageBitmap(file);
  const crop = Math.min(image.width, image.height);
  ctx.save();
  ctx.translate(x + size / 2, y + size / 2);
  ctx.rotate((4 * Math.PI) / 180);
  ctx.fillStyle = red;
  ctx.beginPath();
  ctx.roundRect(-size / 2, -size / 2, size, size, 28);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(-size / 2 + 10, -size / 2 + 10, size - 20, size - 20, 20);
  ctx.clip();
  const focus = portraitFocus(file) ?? { x: 0.5, y: 0.5 };
  ctx.drawImage(image, (image.width - crop) * focus.x, (image.height - crop) * focus.y, crop, crop,
    -size / 2 + 10, -size / 2 + 10, size - 20, size - 20);
  ctx.restore();
  image.close();
}

export async function drawShareCard({ story, title, format, photo, site, result }: Card) {
  await Promise.all([
    document.fonts.load(`900 100px ${poster}`),
    document.fonts.load(`700 40px ${display}`),
  ]);
  const { width, height } = formats[format];
  const size = scale[format];
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.textBaseline = "top";

  // No unrevealed results on a cover shared before the answer is unlocked.
  const track = resultRows(story).find(item => item.id === result);
  const accent = track?.color ?? red;
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.rotate((-12 * Math.PI) / 180);
  ctx.font = `900 210px ${poster}`;
  ctx.strokeStyle = track ? "rgba(9, 9, 9, .22)" : "rgba(255, 241, 214, .25)";
  ctx.lineWidth = 3;
  for (let y = -height; y < height; y += 220) {
    ctx.strokeText("RED FLAG ✦ RED FLAG ✦ RED FLAG ✦ RED FLAG ✦", -width * 1.3, y);
  }
  ctx.restore();

  const margin = format === "square" ? 48 : 64;
  const pad = format === "square" ? 48 : 60;
  const panel = { x: margin, y: margin, w: width - margin * 2, h: height - margin * 2 };
  ctx.fillStyle = track ? ink : cream;
  ctx.beginPath();
  ctx.roundRect(panel.x, panel.y, panel.w, panel.h, 40);
  ctx.fill();

  const left = panel.x + pad;
  const inner = panel.w - pad * 2;
  const top = panel.y + pad;

  // Wordmark and optional photo.
  ctx.font = `700 ${size.label * 2}px ${display}`;
  ctx.letterSpacing = "-2px";
  let x = left;
  for (const [part, color] of [["The", ink], ["Red", red], ["Flag", ink]] as const) {
    if (part === "Red") {
      ctx.save();
      ctx.translate(x + 3, top - size.label);
      ctx.scale(size.label / 28, size.label / 28);
      ctx.fillStyle = "#f21c2a";
      ctx.fill(new Path2D("M1 32 5 5 21 1 38 11 53 8 35 25H19L5 31Z"));
      ctx.fillStyle = "#ff5351";
      ctx.fill(new Path2D("M5 5 21 1 17 14Z"));
      ctx.fillStyle = "#910010";
      ctx.fill(new Path2D("M17 14 19 25 5 31Z"));
      ctx.restore();
    }
    ctx.fillStyle = !track || color === red ? color : cream;
    ctx.fillText(part, x, top);
    x += ctx.measureText(part).width;
  }
  ctx.letterSpacing = "0px";
  const photoSize = format === "square" ? 150 : 180;
  if (photo) await drawPhoto(ctx, photo, left + inner - photoSize, top - 8, photoSize);
  const headerBottom = top + (photo ? photoSize : size.label * 2.4) + size.gap * 0.6;

  // Footer.
  const footerY = panel.y + panel.h - pad - size.label;
  ctx.font = `700 ${size.label}px ${display}`;
  ctx.letterSpacing = "4px";
  ctx.fillStyle = track ? cream : red;
  ctx.fillText("DON’T GET YOUR HOPES UP.", left, footerY);
  const sloganWidth = ctx.measureText("DON’T GET YOUR HOPES UP.").width;
  ctx.letterSpacing = "0px";
  ctx.fillStyle = track ? cream : ink;
  ctx.textAlign = "right";
  ctx.fillText(site, left + inner, footerY, inner - sloganWidth - 24);
  ctx.textAlign = "left";

  const available = footerY - size.gap - headerBottom;
  const layout = { title, format, left, inner, top: headerBottom, available };
  if (result) drawSpotlight(ctx, { ...layout, track });
  else drawSummary(ctx, { ...layout, story });
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Card export failed"))), "image/png"));
}

type Layout = { title: string; format: Format; left: number; inner: number; top: number; available: number };

// Shrink the whole block together. Re-wrapping at each step also handles names
// with spaces, non-Latin glyphs, and a single word occupying the entire line.
function fitBlock(ctx: CanvasRenderingContext2D, text: string, width: number, height: number, maxSize: number) {
  let min = 1;
  let max = maxSize;
  while (min < max) {
    const px = Math.ceil((min + max) / 2);
    ctx.font = `900 ${px}px ${poster}`;
    const lines = wrap(ctx, text, width);
    if (lines.length * px <= height && lines.every(line => ctx.measureText(line).width <= width)) {
      min = px;
    } else {
      max = px - 1;
    }
  }
  ctx.font = `900 ${min}px ${poster}`;
  return { px: min, lines: wrap(ctx, text, width) };
}

function drawSpotlight(ctx: CanvasRenderingContext2D, {
  title, track, format, left, inner, top, available,
}: Layout & { track?: ReturnType<typeof resultRows>[number] }) {
  const size = scale[format];
  const heading = fitBlock(ctx, title.toUpperCase(), inner, available * .26, size.title);
  ctx.fillStyle = track ? cream : red;
  heading.lines.forEach((line, index) => ctx.fillText(line, left, top + index * heading.px));
  const divider = top + heading.lines.length * heading.px + size.gap * .35;
  ctx.fillRect(left, divider, inner, 4);
  const labelHeight = size.label * 1.15;
  ctx.font = `700 ${labelHeight}px ${display}`;
  ctx.letterSpacing = "3px";
  ctx.fillText(track?.label.toUpperCase() ?? "ASSESSMENT", left, divider + 18, inner);
  ctx.letterSpacing = "0px";

  const start = divider + labelHeight + 38;
  const remaining = top + available - start;
  const caption = track?.line ?? "We have a lot to unpack.";
  // A receipt or alibi and its punchline share this space, including on square cards with a photo.
  let captionSize = size.value;
  let lines: string[];
  do {
    ctx.font = `700 ${captionSize}px ${display}`;
    lines = wrap(ctx, caption, inner);
    if (lines.length * captionSize * 1.2 <= remaining * .45 || captionSize <= 24) break;
    captionSize -= 2;
  } while (true);
  const baseline = top + available - lines.length * captionSize * 1.2;
  ctx.fillStyle = track ? cream : ink;
  lines.forEach((line, index) => ctx.fillText(line, left, baseline + index * captionSize * 1.2, inner));

  const height = baseline - start - 10;
  const answer = fitBlock(ctx, track?.value.toUpperCase() ?? "?", inner, height, Math.floor(height));
  ctx.fillStyle = track?.color ?? red;
  const offset = start + (height - answer.px * answer.lines.length) / 2;
  ctx.textAlign = "center";
  answer.lines.forEach((line, index) => ctx.fillText(line, left + inner / 2, offset + index * answer.px));
}

function drawSummary(ctx: CanvasRenderingContext2D, {
  story, title, format, left, inner, top, available,
}: Layout & { story: Story }) {
  const size = { ...scale[format] };
  // Content: measured once, then painted, centred between header and footer.
  const half = (inner - 40) / 2;
  const details = [
    ["Type", story.type.title],
    ["Cheating with", story.partner.title],
    ["Go-to excuse", sceneCopy(story).reply],
    ["Cheat spot", story.scene.venue],
  ].slice(0, size.details);

  const heading = title.toUpperCase();
  const titleSize = fitBlock(ctx, heading, inner, available * .33, size.title).px;

  const layout = (paint: boolean, start: number) => {
    let y = start;
    const text = (value: string, font: string, color: string, at: number, max: number, lineHeight: number) => {
      ctx.font = font;
      const lines = wrap(ctx, value, max);
      if (paint) {
        ctx.fillStyle = color;
        // A short but wide word in a fixed-size summary must stay inside its column.
        lines.forEach((line, i) => ctx.fillText(line, at, y + i * lineHeight, max));
      }
      return lines.length * lineHeight;
    };
    const rule = (at: number, w: number) => {
      if (!paint) return;
      ctx.fillStyle = ink;
      ctx.fillRect(at, y, w, 4);
    };

    y += text(heading, `900 ${titleSize}px ${poster}`, red, left, inner, titleSize);
    y += size.gap;

    const stats = [[story.score, "/100", "Cheater Score"], [story.caught, "%", "Getting caught"]] as const;
    stats.forEach(([value, suffix, label], i) => {
      const at = left + i * (half + 40);
      rule(at, half);
      if (!paint) return;
      ctx.font = `700 ${size.label}px ${display}`;
      ctx.letterSpacing = "3px";
      ctx.fillStyle = muted;
      ctx.fillText(label.toUpperCase(), at, y + 18);
      ctx.letterSpacing = "0px";
      ctx.font = `900 ${size.big}px ${poster}`;
      const width = ctx.measureText(String(value)).width + ctx.measureText(suffix).width * .36;
      const px = size.big * Math.min(1, (half - 6) / width);
      ctx.font = `900 ${px}px ${poster}`;
      ctx.fillStyle = ink;
      ctx.fillText(String(value), at, y + 18 + size.label * 1.6);
      const numberWidth = ctx.measureText(String(value)).width;
      ctx.font = `900 ${px * 0.36}px ${poster}`;
      ctx.fillText(suffix, at + numberWidth + 6, y + 18 + size.label * 1.6 + px * 0.56);
    });
    y += 18 + size.label * 1.6 + size.big * 0.86 + size.gap;

    for (let row = 0; row < details.length; row += 2) {
      let rowHeight = 0;
      details.slice(row, row + 2).forEach(([label, value], i) => {
        const at = left + i * (half + 40);
        rule(at, half);
        if (paint) {
          ctx.font = `700 ${size.label}px ${display}`;
          ctx.letterSpacing = "3px";
          ctx.fillStyle = muted;
          ctx.fillText(label.toUpperCase(), at, y + 16);
          ctx.letterSpacing = "0px";
        }
        const saved = y;
        y += 16 + size.label * 1.5;
        const valueHeight = text(value, `700 ${size.value}px ${display}`, ink, at, half, size.value * 1.15);
        y = saved;
        rowHeight = Math.max(rowHeight, 16 + size.label * 1.5 + valueHeight);
      });
      y += rowHeight + size.gap * 0.6;
    }

    if (size.quote) {
      y += size.gap * 0.4;
      y += text(story.scoreLine, `700 ${size.value * 1.15}px ${display}`, red, left, inner, size.value * 1.35);
    }
    return y - start;
  };

  let contentHeight = layout(false, 0);
  // Long excuses or titles can crowd the footer: drop the one-liner first.
  if (contentHeight > available && size.quote) {
    size.quote = false;
    contentHeight = layout(false, 0);
  }
  while (contentHeight > available && size.value > 24) {
    size.value -= 2;
    size.gap *= .9;
    size.big *= .95;
    contentHeight = layout(false, 0);
  }
  layout(true, top + Math.max(0, (available - contentHeight) / 2));
}
