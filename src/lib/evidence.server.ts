import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  EVIDENCE_BUCKET,
  EVIDENCE_CATEGORIES,
  EVIDENCE_COLUMNS,
  emptyEvidence,
  evidenceExtension,
  type EvidencePathRow,
  type EvidenceUrls,
} from "./evidence";
import type { CategoryKey } from "./placeholder-data";

/** The evidence bucket is public, so a saved photo opens from a plain link with no sign-in. */
export function publicEvidenceUrls(rows: EvidencePathRow[]): EvidenceUrls[] {
  return rows.map((row) => {
    const evidence = emptyEvidence();
    for (const key of EVIDENCE_CATEGORIES) {
      const path = row[EVIDENCE_COLUMNS[key]];
      evidence[key] = path
        ? supabaseAdmin.storage.from(EVIDENCE_BUCKET).getPublicUrl(path).data.publicUrl
        : null;
    }
    return evidence;
  });
}

export async function uploadEvidenceFile(
  participantId: string,
  date: string,
  category: CategoryKey,
  file: File,
): Promise<string> {
  const extension = evidenceExtension(file);
  if (!extension) throw new Error("Unsupported evidence image.");
  const path = `${participantId}/${date}/${category}-${crypto.randomUUID()}.${extension}`;
  const { error } = await supabaseAdmin.storage.from(EVIDENCE_BUCKET).upload(path, file, {
    contentType: file.type,
    cacheControl: "3600",
    upsert: false,
  });
  if (error) throw new Error("Could not upload evidence photo.");
  return path;
}

/** Old photos are removed only after the replacement database update succeeds. */
export async function removeEvidence(paths: (string | null)[]): Promise<void> {
  const present = paths.filter((path): path is string => path !== null);
  if (present.length === 0) return;
  const { error } = await supabaseAdmin.storage.from(EVIDENCE_BUCKET).remove(present);
  if (error) console.error("Could not remove replaced activity evidence photos.");
}
