"use client";

import Link from "next/link";

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">About / Privacy</h1>
        <p className="mt-1 text-sm text-slate-500">
          Hosted converter — browser processing only. No account. No database. No permanent save.
        </p>
      </div>

      <div className="card space-y-3 p-5 text-sm text-slate-600">
        <h2 className="font-semibold text-slate-900">How it works</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Upload train / bus / flight PDF tickets in bulk.</li>
          <li>Text extraction runs in your browser (PDF.js; OCR only if needed).</li>
          <li>Review or edit fields, then download Excel.</li>
          <li>Excel includes a <strong>Complete Data</strong> sheet with passenger, from/to and fares.</li>
        </ul>
      </div>

      <div className="card space-y-3 p-5 text-sm text-slate-600">
        <h2 className="font-semibold text-slate-900">Data policy</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Ticket contents are not uploaded to any backend API.</li>
          <li>Nothing is stored in IndexedDB / localStorage for bookings.</li>
          <li>Session data lives in memory for this browser tab only.</li>
          <li>Closing or refreshing the page clears the session — download Excel first.</li>
        </ul>
      </div>

      <Link href="/upload" className="btn-primary">
        Go to Convert
      </Link>
    </div>
  );
}
