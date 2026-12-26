import { createFileRoute } from "@tanstack/react-router";
import { PlusCircle } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

const TITLE = "Log activity — KHO KHO LOCK IN 2027";
const DESCRIPTION = "Pick your name, enter your passcode and record your steps, cardio minutes and weightlifting reps for any day in January.";

export const Route = createFileRoute("/log")({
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
  return <ComingSoon icon={PlusCircle} title="Log activity" text={DESCRIPTION} />;
}
