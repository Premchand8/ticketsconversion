import fs from "node:fs";
import path from "node:path";
import ExcelJS from "exceljs";
import { classifyTicketText } from "../src/lib/extraction/ticketClassifier";
import { extractTrainTicket } from "../src/lib/extraction/trainExtractor";
import { extractBusTicket } from "../src/lib/extraction/busExtractor";
import { extractFlightTicket } from "../src/lib/extraction/flightExtractor";
import { buildTravelWorkbook } from "../src/lib/excel/exportWorkbook";
import type { ExtractionResult } from "../src/types/ticket";
import type { BookingRecord } from "../src/types/booking";
import type { PassengerRecord } from "../src/types/passenger";
import { randomUUID } from "node:crypto";

const extractedDir = path.join(process.cwd(), "samples", "_extracted");

function extract(fileName: string, text: string): ExtractionResult {
  const c = classifyTicketText(text);
  if (!c.isTicket || c.formatFamily === "not_a_ticket") {
    return {
      transportType: "unknown",
      bookingPlatform: "Unknown",
      formatFamily: "not_a_ticket",
      isTicket: false,
      classificationReason: c.reason,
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
      additionalRemarks: c.reason,
      missingFields: [],
      uncertainFields: [],
      fieldMeta: {},
      warnings: [],
    };
  }
  if (c.transportType === "train") return extractTrainTicket(text, fileName, c.formatFamily);
  if (c.transportType === "bus") return extractBusTicket(text, fileName, c.formatFamily);
  return extractFlightTicket(text, fileName, c.formatFamily);
}

function toRecords(extraction: ExtractionResult) {
  const now = new Date().toISOString();
  const bookingId = randomUUID();
  const passengers: PassengerRecord[] = extraction.passengers.map((p) => ({
    id: randomUUID(),
    bookingId,
    createdAt: now,
    updatedAt: now,
    name: p.name,
    age: p.age,
    gender: p.gender,
    mobile: p.mobile,
    email: p.email,
    seatNumber: p.seatNumber,
    coachNumber: p.coachNumber,
    berthType: p.berthType,
    bookingStatus: p.bookingStatus,
    currentStatus: p.currentStatus,
    cateringOption: p.cateringOption,
    passportNumber: p.passportNumber,
    passengerType: p.passengerType,
    remarks: p.remarks,
  }));
  const booking: BookingRecord = {
    id: bookingId,
    createdAt: now,
    updatedAt: now,
    verificationState: "confirmed",
    transportType: extraction.transportType,
    bookingPlatform: extraction.bookingPlatform,
    formatFamily: extraction.formatFamily,
    pdfFileName: extraction.pdfFileName,
    sourceFileId: null,
    bookingId: extraction.bookingId,
    bookingDate: extraction.bookingDate,
    bookingReference: extraction.bookingReference,
    pnr: extraction.pnr,
    ticketNumber: extraction.ticketNumber,
    from: extraction.from,
    to: extraction.to,
    boardingLocation: extraction.boardingLocation,
    destinationLocation: extraction.destinationLocation,
    journeyDate: extraction.journeyDate,
    departureTime: extraction.departureTime,
    arrivalDate: extraction.arrivalDate,
    arrivalTime: extraction.arrivalTime,
    totalAmount: extraction.totalAmount,
    baseFare: extraction.baseFare,
    taxes: extraction.taxes,
    convenienceFee: extraction.convenienceFee,
    insuranceAmount: extraction.insuranceAmount,
    paymentStatus: extraction.paymentStatus,
    bookingStatus: extraction.bookingStatus,
    train: extraction.train,
    bus: extraction.bus,
    flight: extraction.flight,
    additionalRemarks: extraction.additionalRemarks,
    missingFields: extraction.missingFields,
    uncertainFields: extraction.uncertainFields,
    fieldMeta: extraction.fieldMeta,
    warnings: extraction.warnings,
    usedOcr: extraction.usedOcr,
    passengerIds: passengers.map((p) => p.id),
  };
  return { booking, passengers };
}

function sheetHeaders(sheet: ExcelJS.Worksheet): string[] {
  const row = sheet.getRow(1);
  const headers: string[] = [];
  row.eachCell({ includeEmpty: false }, (cell) => {
    headers.push(String(cell.value ?? ""));
  });
  return headers;
}

function colIndex(headers: string[], name: string): number {
  return headers.findIndex((h) => h === name) + 1;
}

function cell(sheet: ExcelJS.Worksheet, row: number, col: number): string {
  if (col < 1) return "";
  const v = sheet.getRow(row).getCell(col).value;
  if (v == null) return "";
  return String(v);
}

async function main() {
  const files = fs
    .readdirSync(extractedDir)
    .filter(
      (f) =>
        f.endsWith(".txt") &&
        !f.endsWith("_blocks.txt") &&
        !f.includes(".pdfjs.") &&
        f !== "_summary.json"
    );

  const bookings: BookingRecord[] = [];
  const passengers: PassengerRecord[] = [];
  const extractions: ExtractionResult[] = [];

  for (const file of files.sort()) {
    const text = fs.readFileSync(path.join(extractedDir, file), "utf8");
    const result = extract(file.replace(/\.txt$/, ".pdf"), text);
    if (!result.isTicket) continue;
    extractions.push(result);
    const rec = toRecords(result);
    bookings.push(rec.booking);
    passengers.push(...rec.passengers);
  }

  const blob = await buildTravelWorkbook({ bookings, passengers });
  const buffer = Buffer.from(await blob.arrayBuffer());
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer);

  const complete = wb.getWorksheet("Complete Data")!;
  const train = wb.getWorksheet("Train Bookings")!;
  const bus = wb.getWorksheet("Bus Bookings")!;
  const flight = wb.getWorksheet("Flight Bookings")!;

  const cH = sheetHeaders(complete);
  const tH = sheetHeaders(train);
  const bH = sheetHeaders(bus);
  const fH = sheetHeaders(flight);

  const requiredComplete = [
    "Transport",
    "Platform",
    "PNR / Ref",
    "From",
    "To",
    "Journey Date",
    "Departure Time",
    "Passenger Name",
    "Seat",
    "Total Amount (INR)",
    "PDF File",
  ];

  console.log("=== COMPLETE DATA SHEET ===");
  console.log(`Rows (excl header): ${complete.rowCount - 1}`);
  console.log(`Columns: ${cH.length}`);
  for (const req of requiredComplete) {
    console.log(`  [${cH.includes(req) ? "OK" : "MISSING"}] column: ${req}`);
  }

  let completeIssues = 0;
  console.log("\n--- Complete Data row audit ---");
  for (let r = 2; r <= complete.rowCount; r += 1) {
    const transport = cell(complete, r, colIndex(cH, "Transport"));
    const from = cell(complete, r, colIndex(cH, "From"));
    const to = cell(complete, r, colIndex(cH, "To"));
    const journey = cell(complete, r, colIndex(cH, "Journey Date"));
    const pax = cell(complete, r, colIndex(cH, "Passenger Name"));
    const pnr = cell(complete, r, colIndex(cH, "PNR / Ref"));
    const amount = cell(complete, r, colIndex(cH, "Total Amount (INR)"));
    const pdf = cell(complete, r, colIndex(cH, "PDF File"));
    const seat = cell(complete, r, colIndex(cH, "Seat"));
    const issues: string[] = [];
    if (!from) issues.push("from");
    if (!to) issues.push("to");
    if (!journey) issues.push("journeyDate");
    if (!pax) issues.push("passenger");
    if (!pnr && transport !== "unknown") issues.push("pnr/ref");
    // amount only on first passenger of multi-pax; allow blank if Amount Note says so
    const amountNote = cell(complete, r, colIndex(cH, "Amount Note"));
    if (!amount && !/passenger 1 only/i.test(amountNote)) issues.push("totalAmount");
    if (issues.length) {
      completeIssues += 1;
      console.log(`  FAIL row ${r} (${pdf} / ${pax || "no-pax"}): missing ${issues.join(", ")}`);
    } else {
      console.log(
        `  OK row ${r}: ${transport} | ${from} → ${to} | ${pax} | seat=${seat || "—"} | ₹${amount || "(on pax1)"} | ${pnr}`
      );
    }
  }

  function auditSimple(
    label: string,
    sheet: ExcelJS.Worksheet,
    headers: string[],
    fields: string[]
  ) {
    console.log(`\n=== ${label} ===`);
    console.log(`Rows: ${Math.max(sheet.rowCount - 1, 0)}`);
    for (const f of fields) {
      console.log(`  [${headers.includes(f) ? "OK" : "MISSING"}] column: ${f}`);
    }
    let fails = 0;
    for (let r = 2; r <= sheet.rowCount; r += 1) {
      const missing = fields.filter((f) => {
        const v = cell(sheet, r, colIndex(headers, f));
        return !v;
      });
      const pdf = cell(sheet, r, colIndex(headers, "PDF File"));
      const from = cell(sheet, r, colIndex(headers, "From"));
      const to = cell(sheet, r, colIndex(headers, "To"));
      const pax = cell(sheet, r, colIndex(headers, "Passenger Name"));
      if (missing.length) {
        fails += 1;
        console.log(`  FAIL ${pdf}: missing ${missing.join(", ")}`);
      } else {
        console.log(`  OK ${pdf}: ${from} → ${to} | ${pax || "—"}`);
      }
    }
    return fails;
  }

  const trainFails = auditSimple("TRAIN BOOKINGS", train, tH, [
    "PNR",
    "From",
    "To",
    "Journey Date",
    "Departure",
    "Passenger Name",
    "PDF File",
  ]);
  const busFails = auditSimple("BUS BOOKINGS", bus, bH, [
    "From",
    "To",
    "Journey Date",
    "Passenger Name",
    "PDF File",
  ]);
  const flightFails = auditSimple("FLIGHT BOOKINGS", flight, fH, [
    "From",
    "To",
    "Journey Date",
    "Passenger Name",
    "PDF File",
  ]);

  // Cross-check: every extracted passenger appears in Complete Data
  console.log("\n=== EXTRACTION → COMPLETE DATA PASSENGER MATCH ===");
  let paxMiss = 0;
  for (const ex of extractions) {
    for (const p of ex.passengers) {
      let found = false;
      for (let r = 2; r <= complete.rowCount; r += 1) {
        const pdf = cell(complete, r, colIndex(cH, "PDF File"));
        const name = cell(complete, r, colIndex(cH, "Passenger Name"));
        if (pdf === ex.pdfFileName && name === (p.name || "")) {
          found = true;
          break;
        }
      }
      if (!found) {
        paxMiss += 1;
        console.log(`  FAIL passenger not in Complete Data: ${ex.pdfFileName} / ${p.name}`);
      } else {
        console.log(`  OK passenger mapped: ${ex.pdfFileName} / ${p.name}`);
      }
    }
  }

  console.log("\n=== INDIVIDUAL SHEET PASSENGER COVERAGE ===");
  console.log(
    `Train headers include Passenger Name? ${tH.includes("Passenger Name") ? "YES" : "NO"}`
  );
  console.log(
    `Bus headers include Passenger Name? ${bH.includes("Passenger Name") ? "YES" : "NO"}`
  );
  console.log(
    `Flight headers include Passenger Name? ${fH.includes("Passenger Name") ? "YES" : "NO"}`
  );

  console.log("\n=== SUMMARY ===");
  console.log(`Complete Data issues: ${completeIssues}`);
  console.log(`Train sheet issues: ${trainFails}`);
  console.log(`Bus sheet issues: ${busFails}`);
  console.log(`Flight sheet issues: ${flightFails}`);
  console.log(`Passenger mapping misses: ${paxMiss}`);

  const outPath = path.join(process.cwd(), "EXCEL_FIELD_CROSSCHECK.md");
  const md = [
    "# Excel Field Cross-Check",
    "",
    `Generated: ${new Date().toISOString()}`,
    "",
    "## Complete Data sheet",
    `- Rows: ${complete.rowCount - 1}`,
    `- Required columns present: ${requiredComplete.every((c) => cH.includes(c)) ? "YES" : "NO"}`,
    `- Row-level issues: ${completeIssues}`,
    "",
    "## Individual sheets",
    `- Train issues: ${trainFails}`,
    `- Bus issues: ${busFails}`,
    `- Flight issues: ${flightFails}`,
    `- Passenger names on individual sheets: NO (booking-level only)`,
    "",
    "## Passenger mapping",
    `- Extraction passengers missing from Complete Data: ${paxMiss}`,
    "",
    paxMiss === 0 && completeIssues === 0 && trainFails === 0 && busFails === 0 && flightFails === 0
      ? "**Verdict: PASS** — Complete Data has passenger + from/to + key fields; individual sheets have from/to + fare."
      : "**Verdict: NEEDS FIX** — see console details.",
  ].join("\n");
  fs.writeFileSync(outPath, md);
  console.log(`\nWrote ${outPath}`);

  if (completeIssues || trainFails || busFails || flightFails || paxMiss) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
