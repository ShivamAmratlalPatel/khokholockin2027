import { createServerFn } from "@tanstack/react-start";
import { listPublishedAnnouncements } from "./announcements.server";

// Public: published announcements only.
export const listAnnouncementsFn = createServerFn({ method: "GET" }).handler(async () => listPublishedAnnouncements());
