import fs from "node:fs";
import path from "node:path";
import { classifyTicketText } from "../src/lib/extraction/ticketClassifier";
import { extractTrainTicket } from "../src/lib/extraction/trainExtractor";
import { extractBusTicket } from "../src/lib/extraction/busExtractor";
import { extractFlightTicket } from "../src/lib/extraction/flightExtractor";
import type { ExtractionResult } from "../src/types/ticket";

const extractedDir = path.join(process.cwd(), "samples", "_extracted");

const expectations: Record<
  string,
  {
    transport: string;
    platform?: string;
    pnr?: string;
    passengers?: number;
    total?: number;
    statusIncludes?: string;
    fromIncludes?: string;
    toIncludes?: string;
    notTicket?: boolean;
  }
> = {
  "Ticket_46337766981.txt": {
    transport: "train",
    platform: "IRCTC",
    pnr: "4633776698",
    passengers: 2,
    total: 788.6,
    fromIncludes: "KACHEGUDA",
    toIncludes: "BENGALURU",
  },
  "Ticket_4756207841.txt": {
    transport: "train",
    platform: "IRCTC",
    pnr: "4756207841",
    passengers: 1,
    total: 122.25,
    fromIncludes: "CHARLAPALLI",
    toIncludes: "ODELA",
  },
  "Ticket_4857891654.txt": {
    transport: "train",
    platform: "IRCTC",
    pnr: "4857891654",
    passengers: 1,
    total: 122.25,
  },
  "Ticket_49281823211.txt": {
    transport: "train",
    platform: "IRCTC",
    pnr: "4928182321",
    passengers: 2,
    total: 2601.3,
  },
  "Ticket_4943375738.txt": {
    transport: "train",
    platform: "IRCTC",
    pnr: "4943375738",
    passengers: 1,
    total: 122.25,
  },
  "train ticket athama.txt": {
    transport: "train",
    platform: "IRCTC",
    pnr: "4537288060",
    passengers: 1,
    total: 117.25,
  },
  "POOJARI_MADHAN_17-08.txt": {
    transport: "train",
    platform: "IRCTC",
    pnr: "6948201801",
    passengers: 1,
    total: 1420.4,
    statusIncludes: "Waitlisted",
  },
  "SHAIK_ABDUL_RASH_18-08.txt": {
    transport: "train",
    platform: "IRCTC",
    pnr: "4243061413",
    passengers: 3,
    total: 996.75,
  },
  "MANDE_SUDHEER_16-08.txt": {
    transport: "bus",
    platform: "Via.com",
    passengers: 1,
    total: 2060,
    fromIncludes: "Guntur",
    toIncludes: "Hyderabad",
  },
  "SHAIK_MEHABOOB_2378.1.txt": {
    transport: "bus",
    platform: "SeatSeller",
    passengers: 2,
    total: 2538,
    fromIncludes: "Tirupati",
    toIncludes: "Guntur",
  },
  "Rakshit_sir_17-08-2026.txt": {
    transport: "flight",
    platform: "Via.com",
    passengers: 1,
    total: 12006.8,
    fromIncludes: "BLR",
    toIncludes: "HYD",
  },
  "Rakshit_sir_17-08.txt": {
    transport: "flight",
    platform: "Via.com",
    passengers: 1,
    total: 15735.7,
    fromIncludes: "HYD",
    toIncludes: "BLR",
  },
  "PMJ_JEWELS_-_3303310.txt": {
    transport: "unknown",
    notTicket: true,
  },
  "PMJ_JEWELS_-_Logo_Mark_-_Registered.txt": {
    transport: "unknown",
    notTicket: true,
  },
};

function runExtractor(fileName: string, text: string): ExtractionResult {
  const classification = classifyTicketText(text);
  if (!classification.isTicket || classification.formatFamily === "not_a_ticket") {
    return {
      transportType: "unknown",
      bookingPlatform: "Unknown",
      formatFamily: "not_a_ticket",
      isTicket: false,
      classificationReason: classification.reason,
      usedOcr: false,
      rawText: text,
      pdfFileName: fileName,
      bookingId: null,
      bookingDate: null,
      bookingReference: null,
      pnr: null,
      ticketNumber: null,
      from: null,
      to: null,
      boardingLocation: null,
      destinationLocation: null,
      journeyDate: null,
      departureTime: null,
      arrivalDate: null,
      arrivalTime: null,
      totalAmount: null,
      baseFare: null,
      taxes: null,
      convenienceFee: null,
      insuranceAmount: null,
      paymentStatus: null,
      bookingStatus: "",
      passengers: [],
      train: null,
      bus: null,
      flight: null,
      additionalRemarks: classification.reason,
      missingFields: [],
      uncertainFields: [],
      fieldMeta: {},
      warnings: [],
    };
  }

  if (classification.transportType === "train") {
    return extractTrainTicket(text, fileName, classification.formatFamily);
  }
  if (classification.transportType === "bus") {
    return extractBusTicket(text, fileName, classification.formatFamily);
  }
  return extractFlightTicket(text, fileName, classification.formatFamily);
}

function approxEqual(a: number | null, b: number, tolerance = 0.05) {
  if (a === null) return false;
  return Math.abs(a - b) <= tolerance;
}

const files = fs
  .readdirSync(extractedDir)
  .filter(
    (f) =>
      f.endsWith(".txt") &&
      !f.endsWith("_blocks.txt") &&
      !f.includes(".pdfjs.") &&
      f !== "_summary.json"
  );

const report: string[] = [];
let passed = 0;
let failed = 0;

report.push("# Extraction Test Report");
report.push("");
report.push(`Generated: ${new Date().toISOString()}`);
report.push("");
report.push("Tests run against locally extracted PDF text (samples/_extracted).");
report.push("This validates classifier + format extractors. Browser PDF.js/OCR paths are exercised in the app UI.");
report.push("");

for (const file of files.sort()) {
  const text = fs.readFileSync(path.join(extractedDir, file), "utf8");
  const result = runExtractor(file.replace(/\.txt$/, ".pdf"), text);
  const expected = expectations[file];
  const checks: Array<{ name: string; ok: boolean; detail: string }> = [];

  if (!expected) {
    checks.push({
      name: "expectation defined",
      ok: false,
      detail: "No expectation mapped for this sample",
    });
  } else if (expected.notTicket) {
    checks.push({
      name: "not a ticket",
      ok: !result.isTicket,
      detail: `isTicket=${result.isTicket}; ${result.classificationReason}`,
    });
  } else {
    checks.push({
      name: "transport",
      ok: result.transportType === expected.transport,
      detail: `${result.transportType} (expected ${expected.transport})`,
    });
    if (expected.platform) {
      checks.push({
        name: "platform",
        ok: result.bookingPlatform === expected.platform,
        detail: `${result.bookingPlatform}`,
      });
    }
    if (expected.pnr) {
      checks.push({
        name: "pnr",
        ok: result.pnr === expected.pnr,
        detail: `${result.pnr}`,
      });
    }
    if (expected.passengers !== undefined) {
      checks.push({
        name: "passenger count",
        ok: result.passengers.length === expected.passengers,
        detail: `${result.passengers.length}`,
      });
    }
    if (expected.total !== undefined) {
      checks.push({
        name: "total amount",
        ok: approxEqual(result.totalAmount, expected.total),
        detail: `${result.totalAmount}`,
      });
    }
    if (expected.statusIncludes) {
      checks.push({
        name: "status",
        ok: (result.bookingStatus || "").includes(expected.statusIncludes),
        detail: `${result.bookingStatus}`,
      });
    }
    if (expected.fromIncludes) {
      checks.push({
        name: "from",
        ok: (result.from || "").toUpperCase().includes(expected.fromIncludes.toUpperCase()),
        detail: `${result.from}`,
      });
    }
    if (expected.toIncludes) {
      checks.push({
        name: "to",
        ok: (result.to || "").toUpperCase().includes(expected.toIncludes.toUpperCase()),
        detail: `${result.to}`,
      });
    }
  }

  const ok = checks.every((c) => c.ok);
  if (ok) passed += 1;
  else failed += 1;

  report.push(`## ${file}`);
  report.push("");
  report.push(`- Result: **${ok ? "PASS" : "FAIL"}**`);
  report.push(`- Detected: ${result.transportType} / ${result.bookingPlatform} / ${result.formatFamily}`);
  report.push(`- PNR/Ref: ${result.pnr || result.bookingId || "—"}`);
  report.push(`- Route: ${result.from || "—"} → ${result.to || "—"}`);
  report.push(`- Journey: ${result.journeyDate || "—"} ${result.departureTime || ""}`);
  report.push(`- Total: ${result.totalAmount ?? "—"}`);
  report.push(
    `- Passengers (${result.passengers.length}): ${result.passengers.map((p) => p.name).join(", ") || "—"}`
  );
  report.push(`- Missing fields: ${result.missingFields.join(", ") || "none"}`);
  report.push("");
  report.push("| Check | OK | Detail |");
  report.push("|---|---|---|");
  for (const check of checks) {
    report.push(`| ${check.name} | ${check.ok ? "yes" : "no"} | ${check.detail} |`);
  }
  report.push("");
}

report.push("## Summary");
report.push("");
report.push(`- Passed: ${passed}`);
report.push(`- Failed: ${failed}`);
report.push(`- Total: ${passed + failed}`);
report.push("");
report.push("### Notes");
report.push("");
report.push("- 100% accuracy is not claimed for untested operator formats.");
report.push("- Manual review screen remains mandatory before Confirm & Save.");
report.push("- Non-ticket PMJ trademark PDFs are expected to be rejected.");

const outPath = path.join(process.cwd(), "EXTRACTION_TEST_REPORT.md");
fs.writeFileSync(outPath, report.join("\n"), "utf8");
console.log(report.join("\n"));
console.log(`\nWrote ${outPath}`);
process.exit(failed > 0 ? 1 : 0);
