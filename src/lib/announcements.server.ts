import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { PublicAnnouncement } from "./admin";

/** What every visitor sees: the newest published announcements only. The home page must load even when this fails. */
export async function listPublishedAnnouncements(): Promise<PublicAnnouncement[]> {
  const { data, error } = await supabaseAdmin
    .from("announcements")
    .select("id, title, body, created_at")
    .eq("published", true)
    .order("created_at", { ascending: false })
    .order("id")
    .limit(5);
  if (error) {
    console.error("Announcements failed to load", error.message);
    return [];
  }
  return data.map((row) => ({ id: row.id, title: row.title, body: row.body, at: row.created_at }));
}
