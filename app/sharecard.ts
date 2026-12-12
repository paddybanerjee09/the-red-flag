// Draws the shareable summary card locally on a canvas. Nothing is uploaded.
import type { Story } from "./story";

export const formats = {
  story: { label: "Story", ratio: "9:16", width: 1080, height: 1920 },
  portrait: { label: "Portrait", ratio: "4:5", width: 1080, height: 1350 },
  square: { label: "Square", ratio: "1:1", width: 1080, height: 1080 },
} as const;

export type Format = keyof typeof formats;

type Card = { story: Story; title: string; format: Format; photo?: File; site: string };

const ink = "#090909";
const cream = "#fff1d6";
const red = "#e60019";
const muted = "#5c5048";
const poster = '"Barlow Condensed", Impact, sans-serif';
const display = '"Space Grotesk Variable", sans-serif';

const scale = {
  story: { title: 172, big: 236, value: 52, label: 28, gap: 72, details: 4, quote: true },
  portrait: { title: 118, big: 150, value: 38, label: 24, gap: 40, details: 4, quote: false },
  square: { title: 96, big: 128, value: 34, label: 22, gap: 30, details: 2, quote: false },
};

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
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
  ctx.drawImage(image, (image.width - crop) / 2, (image.height - crop) / 2, crop, crop,
    -size / 2 + 10, -size / 2 + 10, size - 20, size - 20);
  ctx.restore();
  image.close();
}

export async function drawShareCard({ story, title, format, photo, site }: Card) {
  await Promise.all([
    document.fonts.load(`900 100px ${poster}`),
    document.fonts.load(`700 40px ${display}`),
  ]);
  const { width, height } = formats[format];
  const size = { ...scale[format] };
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.textBaseline = "top";

  // Brand-red ground with outlined repeating type.
  ctx.fillStyle = red;
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.rotate((-12 * Math.PI) / 180);
  ctx.font = `900 210px ${poster}`;
  ctx.strokeStyle = "rgba(255, 241, 214, .25)";
  ctx.lineWidth = 3;
  for (let y = -height; y < height; y += 220) {
    ctx.strokeText("RED FLAG ✦ RED FLAG ✦ RED FLAG ✦ RED FLAG ✦", -width * 1.3, y);
  }
  ctx.restore();

  const margin = format === "square" ? 48 : 64;
  const pad = format === "square" ? 48 : 60;
  const panel = { x: margin, y: margin, w: width - margin * 2, h: height - margin * 2 };
  ctx.fillStyle = cream;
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
    ctx.fillStyle = color;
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
  ctx.fillStyle = red;
  ctx.fillText("DON’T GET YOUR HOPES UP.", left, footerY);
  ctx.letterSpacing = "0px";
  ctx.fillStyle = ink;
  ctx.textAlign = "right";
  ctx.fillText(site, left + inner, footerY);
  ctx.textAlign = "left";

  // Content: measured once, then painted, centred between header and footer.
  const half = (inner - 40) / 2;
  const details = [
    ["Type", story.type.title],
    ["Cheating with", story.partner.title],
    ["Go-to excuse", "“" + story.excuse + "”"],
    ["Cheat spot", story.spot.place],
  ].slice(0, size.details);

  // A long name is one unbreakable word: shrink the title until its widest word fits.
  const heading = title.toUpperCase();
  ctx.font = `900 ${size.title}px ${poster}`;
  const widest = Math.max(...heading.split(" ").map((word) => ctx.measureText(word).width));
  const titleSize = Math.min(size.title, Math.floor((size.title * inner) / widest));

  const layout = (paint: boolean, start: number) => {
    let y = start;
    const text = (value: string, font: string, color: string, at: number, max: number, lineHeight: number) => {
      ctx.font = font;
      const lines = wrap(ctx, value, max);
      if (paint) {
        ctx.fillStyle = color;
        lines.forEach((line, i) => ctx.fillText(line, at, y + i * lineHeight));
      }
      return lines.length * lineHeight;
    };
    const rule = (at: number, w: number) => {
      if (!paint) return;
      ctx.fillStyle = ink;
      ctx.fillRect(at, y, w, 4);
    };

    y += text(heading, `900 ${titleSize}px ${poster}`, red, left, inner, titleSize * 0.88);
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
      ctx.fillStyle = ink;
      ctx.fillText(String(value), at, y + 18 + size.label * 1.6);
      const numberWidth = ctx.measureText(String(value)).width;
      ctx.font = `900 ${size.big * 0.36}px ${poster}`;
      ctx.fillText(suffix, at + numberWidth + 6, y + 18 + size.label * 1.6 + size.big * 0.56);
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

  const available = footerY - size.gap - headerBottom;
  let contentHeight = layout(false, 0);
  // Long excuses or titles can crowd the footer: drop the one-liner first.
  if (contentHeight > available && size.quote) {
    size.quote = false;
    contentHeight = layout(false, 0);
  }
  layout(true, headerBottom + Math.max(0, (available - contentHeight) / 2));

  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Card export failed"))), "image/png"));
}
