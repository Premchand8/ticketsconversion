"use client";

import Link from "next/link";
import { StatCard } from "@/components/shared/StatCard";
import { useSession } from "@/lib/session/SessionStore";
import { formatINR, statusColor, transportLabel } from "@/utils/format";

export default function DashboardPage() {
  const { tickets, includedCount, exportExcel, clearAll, toExportRecords } = useSession();
  const { bookings, passengers } = toExportRecords();

  const train = bookings.filter((b) => b.transportType === "train").length;
  const bus = bookings.filter((b) => b.transportType === "bus").length;
  const flight = bookings.filter((b) => b.transportType === "flight").length;
  const total = bookings.reduce((s, b) => s + (b.totalAmount || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">This browser session</h1>
          <p className="mt-1 text-sm text-slate-500">
            Temporary only. Closing or refreshing the tab clears tickets. Download Excel before you leave.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/upload" className="btn-secondary">
            Upload more
          </Link>
          <button
            className="btn-primary"
            disabled={includedCount === 0}
            onClick={() => void exportExcel()}
          >
            Download Excel ({includedCount})
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Tickets in session" value={tickets.filter((t) => t.extraction.isTicket).length} />
        <StatCard label="Train" value={train} />
        <StatCard label="Bus" value={bus} />
        <StatCard label="Flight" value={flight} />
        <StatCard label="Passengers" value={passengers.length} />
        <StatCard label="Total amount (session)" value={formatINR(total)} />
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold text-slate-900">Session tickets</h2>
          {tickets.length > 0 ? (
            <button
              className="text-sm font-semibold text-rose-600"
              onClick={() => {
                if (confirm("Clear this browser session?")) clearAll();
              }}
            >
              Clear all
            </button>
          ) : null}
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Transport</th>
                <th className="px-5 py-3">Route</th>
                <th className="px-5 py-3">Passenger(s)</th>
                <th className="px-5 py-3">Reference</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Amount</th>
              </tr>
            </thead>
            <tbody>
              {tickets.filter((t) => t.extraction.isTicket).length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                    No tickets in this session.{" "}
                    <Link href="/upload" className="font-semibold text-indigo-600">
                      Upload PDFs
                    </Link>
                  </td>
                </tr>
              ) : (
                tickets
                  .filter((t) => t.extraction.isTicket)
                  .map((t) => (
                    <tr key={t.id} className="border-t border-slate-100">
                      <td className="px-5 py-3 font-medium">
                        {transportLabel(t.extraction.transportType)}
                        <div className="text-xs font-normal text-slate-500">
                          {t.extraction.bookingPlatform}
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        {t.extraction.from || "—"} → {t.extraction.to || "—"}
                      </td>
                      <td className="px-5 py-3">
                        {t.extraction.passengers.map((p) => p.name).filter(Boolean).join(", ") ||
                          "—"}
                      </td>
                      <td className="px-5 py-3 font-mono text-xs">
                        {t.extraction.pnr || t.extraction.bookingId || t.extraction.ticketNumber || "—"}
                      </td>
                      <td className="px-5 py-3">
                        <span className={`badge ${statusColor(t.extraction.bookingStatus)}`}>
                          {t.extraction.bookingStatus || "Unknown"}
                        </span>
                      </td>
                      <td className="px-5 py-3 font-semibold">
                        {formatINR(t.extraction.totalAmount)}
                      </td>
                    </tr>
                  ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
