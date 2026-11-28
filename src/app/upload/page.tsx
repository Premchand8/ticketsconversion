"use client";

import { useCallback, useMemo, useState } from "react";
import { ExtractionReviewCard } from "@/components/upload/ExtractionReviewCard";
import { processPdfTicket } from "@/lib/extraction";
import { useSession } from "@/lib/session/SessionStore";
import type { ExtractionResult } from "@/types/ticket";

interface UploadItem {
  id: string;
  file: File;
  status: "queued" | "processing" | "ready" | "error";
  progressMessage?: string;
  progress?: number;
  extraction?: ExtractionResult;
  error?: string;
}

export default function UploadPage() {
  const {
    upsertTicket,
    updateExtraction,
    removeTicket,
    exportExcel,
    includedCount,
    clearAll,
    tickets,
  } = useSession();
  const [items, setItems] = useState<UploadItem[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [busy, setBusy] = useState(false);

  const readyItems = useMemo(
    () => items.filter((i) => i.status === "ready" && i.extraction?.isTicket),
    [items]
  );

  const updateItem = (id: string, patch: Partial<UploadItem>) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const processFile = useCallback(
    async (itemId: string, file: File) => {
      updateItem(itemId, {
        status: "processing",
        progressMessage: "Reading PDF in browser…",
        progress: 0.05,
        error: undefined,
      });
      try {
        const data = await file.arrayBuffer();
        const extraction = await processPdfTicket({
          fileName: file.name,
          data,
          onProgress: (message, progress) =>
            updateItem(itemId, { progressMessage: message, progress }),
        });

        // Session-only: keep in memory for this browser tab
        upsertTicket(itemId, file.name, extraction);

        updateItem(itemId, {
          status: "ready",
          extraction,
          progress: 1,
          progressMessage: "Ready — edit if needed, then export Excel",
        });
      } catch (err) {
        updateItem(itemId, {
          status: "error",
          error: err instanceof Error ? err.message : "Failed to process PDF",
        });
      }
    },
    [upsertTicket]
  );

  const enqueueFiles = async (fileList: FileList | File[]) => {
    const files = [...fileList].filter(
      (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
    );
    if (!files.length) return;

    const newItems: UploadItem[] = files.map((file) => ({
      id: crypto.randomUUID(),
      file,
      status: "queued" as const,
    }));
    setItems((prev) => [...newItems, ...prev]);
    setBusy(true);
    for (const item of newItems) {
      await processFile(item.id, item.file);
    }
    setBusy(false);
  };

  const loadDemoSamples = async () => {
    const urls = ["/sample-bus.pdf", "/sample-train.pdf", "/sample-flight.pdf"];
    setBusy(true);
    try {
      const files: File[] = [];
      for (const url of urls) {
        const res = await fetch(url);
        if (!res.ok) continue;
        const blob = await res.blob();
        files.push(
          new File([blob], url.replace(/^\//, ""), { type: "application/pdf" })
        );
      }
      if (files.length) await enqueueFiles(files);
    } finally {
      setBusy(false);
    }
  };

  const onExtractionChange = (itemId: string, next: ExtractionResult) => {
    updateItem(itemId, { extraction: next });
    updateExtraction(itemId, next);
  };

  const clearSession = () => {
    if (!confirm("Clear all tickets from this browser session?")) return;
    clearAll();
    setItems([]);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Upload Tickets</h1>
          <p className="mt-1 text-sm text-slate-500">
            Browser-only. Upload PDFs, extract locally, download Excel. Nothing is saved to a server
            or permanent database — data stays in this tab until you close it.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            className="btn-primary"
            disabled={busy || includedCount === 0}
            onClick={() => void exportExcel()}
          >
            Download Excel ({includedCount})
          </button>
          {(items.length > 0 || tickets.length > 0) && (
            <button className="btn-secondary" disabled={busy} onClick={clearSession}>
              Clear session
            </button>
          )}
        </div>
      </div>

      <div className="card grid gap-3 border-indigo-100 bg-indigo-50/40 p-4 text-sm text-slate-700 md:grid-cols-3">
        <div>
          <div className="font-semibold text-indigo-800">1. Upload PDFs</div>
          <div className="text-xs text-slate-600">Bulk train + bus + flight</div>
        </div>
        <div>
          <div className="font-semibold text-indigo-800">2. Review in browser</div>
          <div className="text-xs text-slate-600">Edit fields if needed</div>
        </div>
        <div>
          <div className="font-semibold text-indigo-800">3. Download Excel</div>
          <div className="text-xs text-slate-600">Complete Data sheet — no login / no save</div>
        </div>
      </div>

      <div
        className={`card border-dashed p-8 text-center transition ${
          dragOver ? "border-indigo-400 bg-indigo-50/60" : "border-slate-300"
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          void enqueueFiles(e.dataTransfer.files);
        }}
      >
        <div className="mx-auto max-w-md">
          <div className="text-lg font-semibold text-slate-900">Drag & drop PDF tickets</div>
          <p className="mt-2 text-sm text-slate-500">
            Processing runs only in your browser. Refreshing or closing the tab clears the session.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <label className="btn-primary cursor-pointer">
              Choose files
              <input
                type="file"
                accept="application/pdf,.pdf"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files) void enqueueFiles(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
            <button
              type="button"
              className="btn-secondary"
              disabled={busy}
              onClick={() => void loadDemoSamples()}
            >
              Load sample tickets
            </button>
          </div>
        </div>
      </div>

      {items.length > 0 ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-500">
            <span>
              {readyItems.length} ready · {includedCount} in Excel export · session only
            </span>
            {includedCount > 0 ? (
              <button className="btn-primary" onClick={() => void exportExcel()}>
                Download Excel now
              </button>
            ) : null}
          </div>

          {items.map((item) => (
            <div key={item.id} className="space-y-3">
              {item.status === "processing" || item.status === "queued" ? (
                <div className="card p-5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="font-semibold text-slate-900">{item.file.name}</div>
                      <div className="mt-1 text-sm text-slate-500">
                        {item.progressMessage || "Queued"}
                      </div>
                    </div>
                    <div className="text-sm font-semibold text-indigo-600">
                      {Math.round((item.progress || 0) * 100)}%
                    </div>
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-indigo-600 transition-all"
                      style={{ width: `${Math.round((item.progress || 0.05) * 100)}%` }}
                    />
                  </div>
                </div>
              ) : null}

              {item.status === "error" ? (
                <div className="card border-rose-200 p-5">
                  <div className="font-semibold text-rose-700">{item.file.name}</div>
                  <p className="mt-1 text-sm text-rose-600">{item.error}</p>
                  <button
                    className="btn-secondary mt-3"
                    onClick={() => void processFile(item.id, item.file)}
                  >
                    Retry
                  </button>
                </div>
              ) : null}

              {item.status === "ready" && item.extraction ? (
                <ExtractionReviewCard
                  extraction={item.extraction}
                  busy={busy}
                  onChange={(next) => onExtractionChange(item.id, next)}
                  onConfirm={() => void exportExcel()}
                  onRemove={() => {
                    removeTicket(item.id);
                    setItems((prev) => prev.filter((x) => x.id !== item.id));
                  }}
                  onReprocess={() => void processFile(item.id, item.file)}
                />
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
