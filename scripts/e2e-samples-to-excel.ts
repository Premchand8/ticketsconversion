/**
 * End-to-end: sample ticket texts → extraction → Excel workbook
 * Proves the sample reference set converts to a usable .xlsx
 */
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { classifyTicketText } from "../src/lib/extraction/ticketClassifier";
import { extractTrainTicket } from "../src/lib/extraction/trainExtractor";
import { extractBusTicket } from "../src/lib/extraction/busExtractor";
import { extractFlightTicket } from "../src/lib/extraction/flightExtractor";
import { buildTravelWorkbook } from "../src/lib/excel/exportWorkbook";
import type { ExtractionResult } from "../src/types/ticket";
import type { BookingRecord } from "../src/types/booking";
import type { PassengerRecord } from "../src/types/passenger";

const extractedDir = path.join(process.cwd(), "samples", "_extracted");
const outDir = path.join(process.cwd(), "samples", "_exports");
fs.mkdirSync(outDir, { recursive: true });

function extract(fileName: string, text: string): ExtractionResult {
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

function toRecords(extraction: ExtractionResult): {
  booking: BookingRecord;
  passengers: PassengerRecord[];
} {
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

async function main() {
  const files = fs
    .readdirSync(extractedDir)
    .filter((f) => f.endsWith(".txt") && !f.endsWith("_blocks.txt"));

  const bookings: BookingRecord[] = [];
  const passengers: PassengerRecord[] = [];
  const skipped: string[] = [];

  for (const file of files.sort()) {
    const text = fs.readFileSync(path.join(extractedDir, file), "utf8");
    const pdfName = file.replace(/\.txt$/, ".pdf");
    const result = extract(pdfName, text);
    if (!result.isTicket) {
      skipped.push(`${pdfName} (${result.classificationReason})`);
      continue;
    }
    const records = toRecords(result);
    bookings.push(records.booking);
    passengers.push(...records.passengers);
    console.log(
      `✓ ${pdfName} → ${result.transportType} | ${result.from} → ${result.to} | ₹${result.totalAmount} | pax ${result.passengers.length}`
    );
  }

  const blob = await buildTravelWorkbook({ bookings, passengers });
  const buffer = Buffer.from(await blob.arrayBuffer());
  const outPath = path.join(outDir, "sample-tickets-export.xlsx");
  fs.writeFileSync(outPath, buffer);

  console.log("\n---");
  console.log(`Bookings exported: ${bookings.length}`);
  console.log(`Passengers exported: ${passengers.length}`);
  console.log(`Skipped non-tickets: ${skipped.length}`);
  skipped.forEach((s) => console.log(`  - ${s}`));
  console.log(`Excel written: ${outPath}`);
  console.log(`File size: ${buffer.length} bytes`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
