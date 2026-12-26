import manchester from "@/assets/manchester-kho-kho-club-logo.png.asset.json";
import leicestershire from "@/assets/leicestershire-kho-kho-club-logo.png.asset.json";
import { cn } from "@/lib/utils";

const SIZES = {
  sm: "size-9",
  md: "size-11",
  lg: "size-14",
} as const;

export function ClubLogos({ size = "sm", className }: { size?: keyof typeof SIZES; className?: string }) {
  const box = cn(SIZES[size], "shrink-0 overflow-hidden rounded-full border border-border bg-background object-cover");
  return (
    <span className={cn("flex items-center -space-x-2", className)}>
      <img src={manchester.url} alt="Manchester Kho Kho Club" className={box} />
      <img src={leicestershire.url} alt="Leicestershire Kho Kho Club" className={box} />
    </span>
  );
}
