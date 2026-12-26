import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart";
import { CATEGORY_META } from "@/components/category-meta";
import { compact, dayLabel, fmt } from "@/lib/format";
import type { CategoryKey } from "@/lib/placeholder-data";
import type { ProfileDay } from "@/lib/profiles";

export type ChartMetric = CategoryKey | "points";

const TICKS = [1, 5, 10, 15, 20, 25, 31];

type DailyRow = { day: number; date: string; value: number; points: number; rank: number | null };

function Bubble({ title, lines }: { title: string; lines: string[] }) {
  return (
    <div className="rounded-sm border border-border bg-popover px-3 py-2 text-xs ">
      <p className="font-bold text-foreground">{title}</p>
      {lines.map((line) => (
        <p key={line} className="mt-0.5 text-muted-foreground">{line}</p>
      ))}
    </div>
  );
}

function DailyTooltip({
  active,
  payload,
  metric,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: DailyRow }>;
  metric: ChartMetric;
}) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  if (metric === "points") return <Bubble title={dayLabel(row.date)} lines={[`${fmt(row.value)} points`]} />;
  const lines = [`${fmt(row.value)} ${CATEGORY_META[metric].unit}`];
  if (row.rank !== null) lines.push(`Finished P${row.rank} · ${row.points} pts`);
  return <Bubble title={dayLabel(row.date)} lines={lines} />;
}

export function DailyChart({ days, metric }: { days: ProfileDay[]; metric: ChartMetric }) {
  const color = metric === "points" ? "var(--primary-glow)" : CATEGORY_META[metric].color;
  const config: ChartConfig = { value: { label: metric, color } };
  const unit = metric === "points" ? "Points" : CATEGORY_META[metric].unit;
  const rows: DailyRow[] = days.map((day) => ({
    day: day.day,
    date: day.date,
    value: metric === "points" ? day.dayPoints : day.values[metric],
    points: metric === "points" ? day.dayPoints : day.points[metric],
    rank: metric === "points" ? null : day.ranks[metric],
  }));
  return (
    <div><p className="mb-1 text-xs uppercase tracking-wider text-muted-foreground">{unit}</p>
    <ChartContainer config={config} className="aspect-auto h-56 w-full sm:h-64">
      <BarChart data={rows} margin={{ top: 24, right: 8, left: 0, bottom: 20 }}>
        <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="2 5" />
        <XAxis dataKey="day" ticks={TICKS} tickLine={false} axisLine={false} tickMargin={6} label={{ value: "January day", position: "insideBottom", offset: -12, fill: "var(--muted-foreground)", fontSize: 11 }} />
        <YAxis width={48} tickLine={false} axisLine={false} tickFormatter={(value: number) => compact(value)} />
        <ChartTooltip cursor={{ fill: "var(--accent)", opacity: 0.4 }} content={<DailyTooltip metric={metric} />} />
        <Bar dataKey="value" radius={[1, 1, 0, 0]} isAnimationActive={false}>
          {rows.map((row) => (
            <Cell key={row.day} fill={row.rank === 1 ? "var(--gold)" : "var(--color-value)"} />
          ))}
        </Bar>
      </BarChart>
    </ChartContainer></div>
  );
}

type ProgressRow = { day: number; date: string; total: number | null };

function ProgressTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: ProgressRow }>;
}) {
  const row = payload?.[0]?.payload;
  if (!active || !row || row.total === null) return null;
  return <Bubble title={dayLabel(row.date)} lines={[`${fmt(row.total)} points so far`]} />;
}

export function ProgressChart({ days }: { days: ProfileDay[] }) {
  const config: ChartConfig = { total: { label: "Points", color: "var(--gold)" } };
  const rows: ProgressRow[] = days.map((day) => ({
    day: day.day,
    date: day.date,
    total: day.future ? null : day.cumulativePoints,
  }));
  return (
    <div><p className="mb-1 text-xs uppercase tracking-wider text-muted-foreground">Cumulative points</p>
    <ChartContainer config={config} className="aspect-auto h-56 w-full sm:h-64">
      <AreaChart data={rows} margin={{ top: 24, right: 8, left: 0, bottom: 20 }}>
        <defs>
          <linearGradient id="progress-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-total)" stopOpacity={0.16} />
            <stop offset="100%" stopColor="var(--color-total)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="2 5" />
        <XAxis dataKey="day" ticks={TICKS} tickLine={false} axisLine={false} tickMargin={6} label={{ value: "January day", position: "insideBottom", offset: -12, fill: "var(--muted-foreground)", fontSize: 11 }} />
        <YAxis width={48} tickLine={false} axisLine={false} tickFormatter={(value: number) => compact(value)} />
        <ChartTooltip content={<ProgressTooltip />} />
        <Area
          dataKey="total"
          type="monotone"
          stroke="var(--color-total)"
          strokeWidth={3}
          fill="url(#progress-fill)"
          isAnimationActive={false}
        />
      </AreaChart>
    </ChartContainer></div>
  );
}
