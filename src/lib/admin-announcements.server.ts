import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { AdminAnnouncement, AdminResult, AnnouncementInput } from "./admin";
import { asAdmin, audit } from "./admin-session.server";

// Announcement management. Every export runs inside asAdmin.

const GONE = "That announcement no longer exists.";

export function adminAnnouncements(): Promise<AdminResult<{ announcements: AdminAnnouncement[] }>> {
  return asAdmin(async () => {
    const { data, error } = await supabaseAdmin
      .from("announcements")
      .select("id, title, body, published, updated_at")
      .order("created_at", { ascending: false })
      .order("id")
      .limit(200);
    if (error) throw new Error("Could not load the announcements.");
    return {
      ok: true,
      announcements: data.map((row) => ({ id: row.id, title: row.title, body: row.body, published: row.published, updatedAt: row.updated_at })),
    };
  });
}

export function adminSaveAnnouncement(input: AnnouncementInput): Promise<AdminResult> {
  return asAdmin(async (admin) => {
    const values = { title: input.title, body: input.body, published: input.published };
    if (!input.id) {
      const created = await supabaseAdmin.from("announcements").insert(values).select("id").single();
      if (created.error) throw new Error("Could not save the announcement.");
      await audit(admin, "announcement.created", "announcement", created.data.id, { title: input.title, published: input.published });
      return { ok: true };
    }
    const before = await supabaseAdmin.from("announcements").select("title, published").eq("id", input.id).maybeSingle();
    if (before.error) throw new Error("Could not load the announcement.");
    if (!before.data) return { ok: false, error: GONE };
    const { error } = await supabaseAdmin.from("announcements").update(values).eq("id", input.id);
    if (error) throw new Error("Could not save the announcement.");
    await audit(admin, "announcement.edited", "announcement", input.id, {
      title: input.title,
      before: { title: before.data.title, published: before.data.published },
      after: { title: input.title, published: input.published },
    });
    return { ok: true };
  });
}

export function adminDeleteAnnouncement(id: string): Promise<AdminResult> {
  return asAdmin(async (admin) => {
    const { data, error } = await supabaseAdmin.from("announcements").delete().eq("id", id).select("id, title").maybeSingle();
    if (error) throw new Error("Could not delete the announcement.");
    if (!data) return { ok: false, error: GONE };
    await audit(admin, "announcement.deleted", "announcement", data.id, { title: data.title });
    return { ok: true };
  });
}
