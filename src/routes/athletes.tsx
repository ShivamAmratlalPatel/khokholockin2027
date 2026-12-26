import { createFileRoute } from "@tanstack/react-router";
import { Users } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

const TITLE = "Athletes — KHO KHO LOCK IN 2027";
const DESCRIPTION = "Every participant's profile, progress charts, activity calendar and badges will live here.";

export const Route = createFileRoute("/athletes")({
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
  return <ComingSoon icon={Users} title="Athletes" text={DESCRIPTION} />;
}
