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

const SIGNED_URL_SECONDS = 60 * 60;

/** Evidence is private: only the participant's or an organiser's server-checked request gets a temporary link. */
export async function signEvidence(rows: EvidencePathRow[]): Promise<EvidenceUrls[]> {
  const paths = rows.flatMap((row) =>
    EVIDENCE_CATEGORIES.map((key) => row[EVIDENCE_COLUMNS[key]]).filter(
      (path): path is string => path !== null,
    ),
  );
  if (paths.length === 0) return rows.map(() => emptyEvidence());

  const { data, error } = await supabaseAdmin.storage
    .from(EVIDENCE_BUCKET)
    .createSignedUrls(paths, SIGNED_URL_SECONDS);
  if (error) throw new Error("Could not open evidence photos.");
  const urls = new Map(data.map((item) => [item.path, item.signedUrl]));

  return rows.map((row) => {
    const evidence = emptyEvidence();
    for (const key of EVIDENCE_CATEGORIES) {
      const path = row[EVIDENCE_COLUMNS[key]];
      evidence[key] = path ? (urls.get(path) ?? null) : null;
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
