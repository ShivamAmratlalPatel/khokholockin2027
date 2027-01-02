import manchester from "@/assets/manchester-kho-kho-club-logo.png.asset.json";
import leicestershire from "@/assets/leicestershire-kho-kho-club-logo.png.asset.json";
import { CATEGORY_UNITS } from "./leaderboards";
import { dayLabel, fmt } from "./format";
import type { CategoryKey } from "./placeholder-data";
import type { StoryData } from "./story";

const W = 1080;
const H = 1920;
const INK = "#ffffff";
const MUTED = "rgba(255,255,255,0.72)";
export type StoryTheme = "manchester" | "leicestershire";
export type StoryThemes = { summary: StoryTheme; leaderboard: StoryTheme };
type StoryPalette = {
  navy: string;
  primary: string;
  highlight: string;
  categories: Record<CategoryKey, string>;
};
const PALETTES: Record<StoryTheme, StoryPalette> = {
  manchester: {
    navy: "#0e2149", primary: "#4839a3", highlight: "#e2d095",
    categories: { steps: "#ffffff", cardio: "#7864c1", lifts: "#e2d095" },
  },
  leicestershire: {
    navy: "#152e50", primary: "#ee2672", highlight: "#27c6d9",
    categories: { steps: "#27c6d9", cardio: "#ee2672", lifts: "#ffffff" },
  },
};
const CATEGORY_NAMES: Record<CategoryKey, string> = {
  steps: "STEPS",
  cardio: "CARDIO",
  lifts: "LIFTING REPS",
};

export type StoryFiles = { summary: Blob; leaderboard: Blob };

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
  if (!ctx) throw new Error("Your browser could not create the story images.");
  return { canvas, ctx };
}

function panel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  fill = "rgba(255,255,255,0.04)",
  radius = 0,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.10)";
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** Draw text fitted to a box, shortening only when the smallest size still overflows. */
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

function background(ctx: CanvasRenderingContext2D, logos: HTMLImageElement[], page: 1 | 2, palette: StoryPalette) {
  ctx.fillStyle = palette.navy;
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
  ctx.fillStyle = palette.highlight;
  ctx.fillRect(0, 0, W, 12);
  const [mcr, lei] = logos;
  if (mcr) logo(ctx, mcr, 72, 70, 96);
  if (lei) logo(ctx, lei, 142, 70, 96);
  ctx.fillStyle = INK;
  ctx.font = display(42, 800, true);
  ctx.fillText("KHO KHO LOCK IN", 280, 122);
  ctx.fillStyle = MUTED;
  ctx.font = body(23, 700);
  ctx.fillText("MANCHESTER × LEICESTERSHIRE  •  JANUARY 2027", 282, 158);
  ctx.fillStyle = MUTED;
  ctx.font = body(22, 700);
  ctx.fillText("MANCHESTER + LEICESTERSHIRE KHO KHO CLUBS", 72, 1830);
  ctx.textAlign = "right";
  ctx.fillStyle = palette.highlight;
  ctx.fillText(`${page} / 2`, 1008, 1830);
  ctx.textAlign = "left";
}

function datePill(ctx: CanvasRenderingContext2D, date: string, y: number, palette: StoryPalette) {
  const label = dayLabel(date).toUpperCase();
  ctx.font = body(27, 700);
  const width = ctx.measureText(label).width + 52;
  panel(ctx, 72, y, width, 58, "rgba(255,255,255,0.04)");
  ctx.fillStyle = palette.highlight;
  ctx.fillText(label, 98, y + 39);
}

function footerNote(ctx: CanvasRenderingContext2D, text: string) {
  ctx.fillStyle = MUTED;
  ctx.font = body(22, 600);
  ctx.fillText(text, 72, 1768);
}

function drawSummary(ctx: CanvasRenderingContext2D, data: StoryData, logos: HTMLImageElement[], palette: StoryPalette) {
  background(ctx, logos, 1, palette);
  datePill(ctx, data.date, 250, palette);
  ctx.fillStyle = INK;
  ctx.font = display(142, 800, true);
  ctx.fillText("DAILY", 66, 480);
  ctx.fillStyle = palette.highlight;
  ctx.fillText("SUMMARY.", 66, 610);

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
      colour: palette.categories.steps,
    },
    {
      label: "CARDIO",
      value: fmt(data.summary.cardio),
      unit: "MINUTES",
      colour: palette.categories.cardio,
    },
    {
      label: "WEIGHTLIFTING",
      value: fmt(data.summary.lifts),
      unit: "REPS",
      colour: palette.categories.lifts,
    },
  ];
  metrics.forEach((metric, index) => {
    const x = 72 + (index % 2) * 478;
    const y = 680 + Math.floor(index / 2) * 226;
    panel(ctx, x, y, 458, 202);
    ctx.fillStyle = MUTED;
    ctx.font = body(22, 700);
    ctx.fillText(metric.label, x + 26, y + 42);
    ctx.fillStyle = metric.colour;
    textFit(ctx, metric.value, x + 24, y + 128, 408, 76, 48, (size) => display(size));
    ctx.fillStyle = MUTED;
    ctx.font = body(20, 700);
    ctx.fillText(metric.unit, x + 28, y + 169);
  });

  ctx.fillStyle = INK;
  ctx.font = display(48, 800, true);
  ctx.fillText("DAY'S LEADERS", 72, 1208);
  (["steps", "cardio", "lifts"] as const).forEach((category, index) => {
    const y = 1250 + index * 150;
    const leader = data.leaders[category];
    panel(ctx, 72, y, 936, 132);
    ctx.fillStyle = palette.categories[category];
    ctx.fillRect(72, y + 22, 7, 88);
    ctx.font = body(21, 700);
    ctx.fillText(CATEGORY_NAMES[category], 106, y + 40);
    ctx.fillStyle = INK;
    const names = leader ? leader.names.join(" + ") : "No result yet";
    textFit(ctx, names, 106, y + 94, 590, 42, 28, (size) => display(size, 700));
    if (leader) {
      ctx.textAlign = "right";
      ctx.fillStyle = palette.categories[category];
      textFit(ctx, fmt(leader.value), 972, y + 82, 230, 58, 40, (size) => display(size));
      ctx.fillStyle = MUTED;
      ctx.font = body(18, 700);
      ctx.fillText(CATEGORY_UNITS[category].toUpperCase(), 972, y + 110);
      ctx.textAlign = "left";
    }
  });
  footerNote(ctx, "NEXT: THE LIVE LEADERBOARD  →");
}

function drawLeaderboard(
  ctx: CanvasRenderingContext2D,
  data: StoryData,
  logos: HTMLImageElement[],
  palette: StoryPalette,
) {
  background(ctx, logos, 2, palette);
  datePill(ctx, data.date, 250, palette);
  ctx.fillStyle = INK;
  ctx.font = display(126, 800, true);
  ctx.fillText("LIVE", 66, 462);
  ctx.fillStyle = palette.highlight;
  ctx.fillText("LEADERBOARD.", 66, 578);
  ctx.fillStyle = MUTED;
  ctx.font = body(25, 700);
  ctx.fillText("OVERALL POINTS  •  ALL RESULTS TO DATE", 74, 638);

  if (data.leaderboard.length === 0) {
    panel(ctx, 72, 730, 936, 260);
    ctx.fillStyle = INK;
    ctx.font = display(54, 700, true);
    ctx.fillText("NO SCORES YET", 110, 830);
    ctx.fillStyle = MUTED;
    ctx.font = body(28, 600);
    ctx.fillText("Saved results will appear here.", 110, 892);
  }

  data.leaderboard.forEach((row, index) => {
    const y = 700 + index * 128;
    const fill =
      row.rank === 1 ? `${palette.highlight}26` : row.rank <= 3 ? `${palette.primary}29` : "rgba(255,255,255,0.04)";
    panel(ctx, 72, y, 936, 110, fill);
    ctx.fillStyle = row.rank === 1 ? palette.highlight : row.rank <= 3 ? palette.primary : MUTED;
    ctx.font = display(54, 800, true);
    ctx.textAlign = "center";
    ctx.fillText(String(row.rank), 132, y + 73);
    ctx.textAlign = "left";
    ctx.fillStyle = INK;
    textFit(ctx, row.name, 202, y + 54, 560, 43, 30, (size) => display(size, 700));
    ctx.fillStyle = MUTED;
    ctx.font = body(19, 700);
    ctx.fillText(
      `${row.club === "MCR" ? "MANCHESTER" : "LEICESTERSHIRE"}  •  ${row.daysLogged} ${row.daysLogged === 1 ? "DAY" : "DAYS"}`,
      204,
      y + 86,
    );
    ctx.textAlign = "right";
    ctx.fillStyle = row.rank === 1 ? palette.highlight : INK;
    ctx.font = display(54, 800, true);
    ctx.fillText(fmt(row.points), 962, y + 62);
    ctx.fillStyle = MUTED;
    ctx.font = body(17, 700);
    ctx.fillText("POINTS", 962, y + 89);
    ctx.textAlign = "left";
  });
  footerNote(ctx, "STEPS & CARDIO SCORE DOUBLE  •  TIES SHARE THE HIGHER POINTS");
}

function toBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("The image could not be encoded."))),
      "image/png",
    ),
  );
}

/** Real 1080 × 1920 PNGs, ready for Instagram's 9:16 story format. */
export async function renderStoryImages(data: StoryData, themes: StoryThemes): Promise<StoryFiles> {
  await Promise.all([
    document.fonts.load('italic 800 100px "Barlow Condensed"'),
    document.fonts.load('700 30px "Barlow"'),
  ]);
  await document.fonts.ready;
  const logos = await Promise.all([loadImage(manchester.url), loadImage(leicestershire.url)]);
  const summary = surface();
  drawSummary(summary.ctx, data, logos, PALETTES[themes.summary]);
  const leaderboard = surface();
  drawLeaderboard(leaderboard.ctx, data, logos, PALETTES[themes.leaderboard]);
  return { summary: await toBlob(summary.canvas), leaderboard: await toBlob(leaderboard.canvas) };
}
