import manchester from "@/assets/manchester-kho-kho-club-logo.png.asset.json";
import leicestershire from "@/assets/leicestershire-kho-kho-club-logo.png.asset.json";
import { fmt, shortDate } from "./format";
import { CATEGORY_UNITS } from "./leaderboards";
import type { CategoryKey } from "./placeholder-data";
import type { WeeklyPostData } from "./weekly";

const W = 1080;
const H = 1350;
const INK = "#f8f6ff";
const MUTED = "#b4aec8";
const NAVY = "#101127";
const PANEL = "#1b1a38";
const PURPLE = "#a56de2";
const GOLD = "#f1c75b";
const CATEGORY_COLOURS: Record<CategoryKey, string> = {
  steps: "#70d7e8",
  cardio: "#f18cab",
  lifts: "#ca8aee",
};
const CATEGORY_NAMES: Record<CategoryKey, string> = {
  steps: "STEPS",
  cardio: "CARDIO",
  lifts: "LIFTING REPS",
};

const display = (size: number, weight = 800, italic = false) =>
  `${italic ? "italic " : ""}${weight} ${size}px "Barlow Condensed", sans-serif`;
const body = (size: number, weight = 600) => `${weight} ${size}px "Barlow", sans-serif`;

async function loadImage(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

function surface(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser could not create the weekly post.");
  return { canvas, ctx };
}

function panel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  fill = PANEL,
  radius = 24,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.10)";
  ctx.lineWidth = 2;
  ctx.stroke();
}

function textFit(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  start: number,
  minimum: number,
  font: (size: number) => string,
) {
  let size = start;
  while (size > minimum) {
    ctx.font = font(size);
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  }
  let shown = text;
  while (shown.length > 2 && ctx.measureText(shown).width > maxWidth) shown = shown.slice(0, -1);
  if (shown !== text) shown = `${shown.trimEnd()}…`;
  ctx.fillText(shown, x, y);
}

function logo(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  size: number,
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(image, x, y, size, size);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255,255,255,0.25)";
  ctx.lineWidth = 2;
  ctx.stroke();
}

function background(ctx: CanvasRenderingContext2D, logos: HTMLImageElement[]) {
  const base = ctx.createLinearGradient(0, 0, W, H);
  base.addColorStop(0, "#20163d");
  base.addColorStop(0.48, NAVY);
  base.addColorStop(1, "#15132e");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(980, 150, 10, 980, 150, 650);
  glow.addColorStop(0, "rgba(147,77,208,0.52)");
  glow.addColorStop(1, "rgba(147,77,208,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(255,255,255,0.025)";
  ctx.lineWidth = 2;
  for (let x = 0; x <= W; x += 72) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y <= H; y += 72) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, 0, W, 12);
  const [mcr, lei] = logos;
  if (mcr) logo(ctx, mcr, 64, 48, 80);
  if (lei) logo(ctx, lei, 122, 48, 80);
  ctx.fillStyle = INK;
  ctx.font = display(38, 800, true);
  ctx.fillText("KHO KHO LOCK IN", 234, 88);
  ctx.fillStyle = MUTED;
  ctx.font = body(19, 700);
  ctx.fillText("MANCHESTER × LEICESTERSHIRE  •  JANUARY 2027", 236, 121);
}

function datePill(ctx: CanvasRenderingContext2D, label: string) {
  const text = label.toUpperCase();
  ctx.font = body(24, 700);
  const width = ctx.measureText(text).width + 50;
  panel(ctx, 64, 166, width, 54, "rgba(241,199,91,0.12)", 27);
  ctx.fillStyle = GOLD;
  ctx.fillText(text, 89, 201);
}

function drawMetrics(ctx: CanvasRenderingContext2D, data: WeeklyPostData) {
  const metrics = [
    {
      label: "RESULTS SAVED",
      value: fmt(data.summary.submissions),
      unit: data.summary.submissions === 1 ? "ENTRY" : "ENTRIES",
      colour: INK,
    },
    {
      label: "TOTAL STEPS",
      value: fmt(data.summary.steps),
      unit: "STEPS",
      colour: CATEGORY_COLOURS.steps,
    },
    {
      label: "CARDIO",
      value: fmt(data.summary.cardio),
      unit: "MINUTES",
      colour: CATEGORY_COLOURS.cardio,
    },
    {
      label: "WEIGHTLIFTING",
      value: fmt(data.summary.lifts),
      unit: "REPS",
      colour: CATEGORY_COLOURS.lifts,
    },
  ];
  metrics.forEach((metric, index) => {
    const x = 64 + (index % 2) * 484;
    const y = 520 + Math.floor(index / 2) * 172;
    panel(ctx, x, y, 468, 150);
    ctx.fillStyle = MUTED;
    ctx.font = body(20, 700);
    ctx.fillText(metric.label, x + 24, y + 34);
    ctx.fillStyle = metric.colour;
    textFit(ctx, metric.value, x + 22, y + 99, 420, 64, 42, (size) => display(size));
    ctx.fillStyle = MUTED;
    ctx.font = body(17, 700);
    ctx.fillText(metric.unit, x + 26, y + 129);
  });
}

function drawLeaders(ctx: CanvasRenderingContext2D, data: WeeklyPostData) {
  ctx.fillStyle = INK;
  ctx.font = display(40, 800, true);
  ctx.fillText("WEEK'S LEADERS", 64, 908);
  (["steps", "cardio", "lifts"] as const).forEach((category, index) => {
    const y = 940 + index * 98;
    const leader = data.leaders[category];
    panel(ctx, 64, y, 600, 86);
    ctx.fillStyle = CATEGORY_COLOURS[category];
    ctx.fillRect(64, y + 18, 6, 50);
    ctx.font = body(17, 700);
    ctx.fillText(CATEGORY_NAMES[category], 94, y + 28);
    ctx.fillStyle = INK;
    const names = leader ? leader.names.join(" + ") : "No result yet";
    textFit(ctx, names, 94, y + 63, 350, 34, 23, (size) => display(size, 700));
    if (leader) {
      ctx.textAlign = "right";
      ctx.fillStyle = CATEGORY_COLOURS[category];
      textFit(ctx, fmt(leader.value), 632, y + 51, 140, 42, 28, (size) => display(size));
      ctx.fillStyle = MUTED;
      ctx.font = body(14, 700);
      ctx.fillText(CATEGORY_UNITS[category].toUpperCase(), 632, y + 72);
      ctx.textAlign = "left";
    }
  });
}

function drawOverall(ctx: CanvasRenderingContext2D, data: WeeklyPostData) {
  ctx.fillStyle = INK;
  ctx.font = display(38, 800, true);
  ctx.fillText("OVERALL SO FAR", 692, 890);
  ctx.fillStyle = MUTED;
  ctx.font = body(16, 700);
  ctx.fillText(`THROUGH ${shortDate(data.end).toUpperCase()}`, 694, 918);
  if (data.leaderboard.length === 0) {
    panel(ctx, 692, 950, 324, 174);
    ctx.fillStyle = INK;
    ctx.font = display(34, 700, true);
    ctx.fillText("NO SCORES YET", 716, 1022);
    ctx.fillStyle = MUTED;
    ctx.font = body(18, 600);
    ctx.fillText("Results will appear here.", 716, 1060);
  }
  data.leaderboard.forEach((row, index) => {
    const y = 950 + index * 98;
    const fill = row.rank === 1 ? "rgba(241,199,91,0.15)" : "rgba(165,109,226,0.13)";
    panel(ctx, 692, y, 324, 86, fill);
    ctx.fillStyle = row.rank === 1 ? GOLD : PURPLE;
    ctx.font = display(40, 800, true);
    ctx.textAlign = "center";
    ctx.fillText(String(row.rank), 724, y + 55);
    ctx.textAlign = "left";
    ctx.fillStyle = INK;
    textFit(ctx, row.name, 758, y + 38, 138, 30, 21, (size) => display(size, 700));
    ctx.fillStyle = MUTED;
    ctx.font = body(13, 700);
    ctx.fillText(
      `${row.club}  •  ${row.daysLogged} ${row.daysLogged === 1 ? "DAY" : "DAYS"}`,
      760,
      y + 64,
    );
    ctx.textAlign = "right";
    ctx.fillStyle = row.rank === 1 ? GOLD : INK;
    ctx.font = display(38, 800, true);
    ctx.fillText(fmt(row.points), 988, y + 47);
    ctx.fillStyle = MUTED;
    ctx.font = body(12, 700);
    ctx.fillText("POINTS", 988, y + 67);
    ctx.textAlign = "left";
  });
}

function drawPost(ctx: CanvasRenderingContext2D, data: WeeklyPostData, logos: HTMLImageElement[]) {
  background(ctx, logos);
  datePill(ctx, data.rangeLabel);
  ctx.fillStyle = INK;
  ctx.font = display(122, 800, true);
  ctx.fillText("WEEKLY", 58, 356);
  ctx.fillStyle = GOLD;
  ctx.fillText("SUMMARY.", 58, 468);
  drawMetrics(ctx, data);
  drawLeaders(ctx, data);
  drawOverall(ctx, data);
  ctx.fillStyle = MUTED;
  ctx.font = body(19, 600);
  ctx.fillText("STEPS & CARDIO SCORE DOUBLE  •  TIES SHARE THE HIGHER POINTS", 64, 1300);
}

function toBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("The image could not be encoded."))),
      "image/png",
    ),
  );
}

/** A real 1080 × 1350 PNG, ready for Instagram's 4:5 portrait post format. */
export async function renderWeeklyPost(data: WeeklyPostData): Promise<Blob> {
  await Promise.all([
    document.fonts.load('italic 800 100px "Barlow Condensed"'),
    document.fonts.load('700 30px "Barlow"'),
  ]);
  await document.fonts.ready;
  const logos = await Promise.all([loadImage(manchester.url), loadImage(leicestershire.url)]);
  const post = surface();
  drawPost(post.ctx, data, logos);
  return toBlob(post.canvas);
}
