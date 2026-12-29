import type { CategoryKey } from "./placeholder-data";

export const EVIDENCE_BUCKET = "activity-evidence";
export const EVIDENCE_MAX_BYTES = 10 * 1024 * 1024;
export const EVIDENCE_ACCEPT = "image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif";
export const EVIDENCE_CATEGORIES = [
  "steps",
  "cardio",
  "lifts",
] as const satisfies readonly CategoryKey[];

export const EVIDENCE_COLUMNS = {
  steps: "steps_evidence_path",
  cardio: "cardio_evidence_path",
  lifts: "lifts_evidence_path",
} as const;

export type EvidencePathRow = {
  steps_evidence_path: string | null;
  cardio_evidence_path: string | null;
  lifts_evidence_path: string | null;
};
export type EvidenceUrls = Record<CategoryKey, string | null>;
export type EvidenceChanges = {
  files: Partial<Record<CategoryKey, File>>;
  remove: Partial<Record<CategoryKey, boolean>>;
};

export function emptyEvidence(): EvidenceUrls {
  return { steps: null, cardio: null, lifts: null };
}

type EvidenceFile = Pick<File, "name" | "size" | "type">;

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif",
};

export function evidenceExtension(file: EvidenceFile): string | null {
  return EXTENSIONS[file.type] ?? null;
}

export function validateEvidenceFile(file: EvidenceFile): string | null {
  if (!evidenceExtension(file)) return "Choose a JPG, PNG, WebP or HEIC image.";
  if (file.size <= 0) return "That image is empty. Choose another photo.";
  if (file.size > EVIDENCE_MAX_BYTES) return "Keep each evidence photo under 10 MB.";
  return null;
}
