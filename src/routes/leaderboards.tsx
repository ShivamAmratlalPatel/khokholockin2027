import { createFileRoute } from "@tanstack/react-router";
import { Trophy } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

const TITLE = "Leaderboards — KHO KHO LOCK IN 2027";
const DESCRIPTION = "Daily, weekly and monthly standings for steps, cardio, weightlifting and overall points will live here.";

export const Route = createFileRoute("/leaderboards")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <ComingSoon icon={Trophy} title="Leaderboards" text={DESCRIPTION} />;
}
