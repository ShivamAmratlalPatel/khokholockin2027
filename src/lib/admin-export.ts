import { CLUB_NAME } from "./format";
import type { ExportData } from "./admin";

export type Cell = string | number;
export type Sheet = Cell[][];

const yesNo = (value: boolean) => (value ? "Yes" : "No");

export function resultsSheet(data: ExportData): Sheet {
  return [
    ["Name", "Club", "Date", "Steps", "Cardio minutes", "Lifting reps", "Last changed (UTC)"],
    ...data.results.map((row) => [row.name, CLUB_NAME[row.club], row.date, row.steps, row.cardio, row.lifts, row.updatedAt.slice(0, 19).replace("T", " ")]),
  ];
}

export function participantsSheet(data: ExportData): Sheet {
  return [
    ["Name", "Club", "Approved", "Active", "Days logged"],
    ...data.participants.map((row) => [row.name, CLUB_NAME[row.club], yesNo(row.approved), yesNo(row.active), row.daysLogged]),
  ];
}

/** Text that a spreadsheet would run as a formula is kept as text. */
export function safeText(value: string): string {
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

function csvCell(cell: Cell): string {
  if (typeof cell === "number") return String(cell);
  const text = safeText(cell);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** Comma separated, with the byte-order mark and line endings Excel expects. */
export function toCsv(sheet: Sheet): string {
  return `\uFEFF${sheet.map((row) => row.map(csvCell).join(",")).join("\r\n")}\r\n`;
}

/** Same guard for the workbook, so both files hold the same values. */
export const safeSheet = (sheet: Sheet): Sheet => sheet.map((row) => row.map((cell) => (typeof cell === "string" ? safeText(cell) : cell)));
