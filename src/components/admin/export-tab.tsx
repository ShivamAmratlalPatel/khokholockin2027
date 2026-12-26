import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Download, FileSpreadsheet } from "lucide-react";
import { participantsSheet, resultsSheet, safeSheet, toCsv } from "@/lib/admin-export";
import { adminExportFn } from "@/lib/admin.functions";
import { deliverFile } from "@/lib/download";
import { fmt } from "@/lib/format";
import { cn } from "@/lib/utils";
import { card, heading, smallButton } from "./shared";

type Files = { results: Blob; participants: Blob; workbook: Blob; counts: { results: number; participants: number } };
const CSV = "text/csv;charset=utf-8";

export function ExportTab() {
  const queryClient = useQueryClient();
  const loadExport = useServerFn(adminExportFn);
  const [files, setFiles] = useState<Files | null>(null);
  const [error, setError] = useState<string | null>(null);

  // The files are built first, so each download button can hand its file over straight from the tap.
  const prepare = useMutation({
    mutationFn: async (): Promise<Files | string> => {
      const result = await loadExport();
      if (!result.ok) return result.error;
      const results = resultsSheet(result.data);
      const participants = participantsSheet(result.data);
      const { default: writeExcelFile } = await import("write-excel-file/universal-single-thread");
      const workbook = await writeExcelFile([
        { sheet: "Daily results", data: safeSheet(results) },
        { sheet: "Participants", data: safeSheet(participants) },
      ]).toBlob();
      return {
        results: new Blob([toCsv(results)], { type: CSV }),
        participants: new Blob([toCsv(participants)], { type: CSV }),
        workbook,
        counts: { results: result.data.results.length, participants: result.data.participants.length },
      };
    },
    onSuccess: (result) => {
      if (typeof result === "string") {
        setFiles(null);
        setError(result);
      } else {
        setFiles(result);
        setError(null);
      }
      void queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: () => {
      setFiles(null);
      setError("The files could not be prepared. Nothing was downloaded.");
    },
  });

  return (
    <section aria-labelledby="export-heading" className={card}>
      <h2 id="export-heading" className={cn(heading, "flex items-center gap-2")}>
        <FileSpreadsheet className="size-6 shrink-0 text-gold" aria-hidden />
        Export
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        All participants and every saved result, as files for Excel, Numbers or Google Sheets. Passcodes are never included. Each export is written to the audit log.
      </p>
      <button type="button" className={cn(smallButton, "mt-4")} disabled={prepare.isPending} onClick={() => prepare.mutate()}>
        {prepare.isPending ? "Preparing…" : files ? "Prepare again" : "Prepare files"}
      </button>
      {error ? <p role="alert" className="mt-3 text-sm font-semibold text-destructive">{error}</p> : null}
      {files ? (
        <div className="mt-4 space-y-2">
          <p role="status" className="text-sm font-semibold">
            Ready: {fmt(files.counts.results)} results and {fmt(files.counts.participants)} participants.
          </p>
          <DownloadButton label="Excel workbook (.xlsx)" onClick={() => deliverFile(files.workbook, "kho-kho-lock-in-2027.xlsx")} />
          <DownloadButton label="Daily results (.csv)" onClick={() => deliverFile(files.results, "kho-kho-lock-in-results.csv")} />
          <DownloadButton label="Participants (.csv)" onClick={() => deliverFile(files.participants, "kho-kho-lock-in-participants.csv")} />
        </div>
      ) : null}
    </section>
  );
}

function DownloadButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={cn(smallButton, "w-full justify-start sm:w-auto sm:min-w-72")}>
      <Download className="size-4" aria-hidden />
      {label}
    </button>
  );
}
