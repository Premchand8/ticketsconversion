import type {
  BookingStatus,
  ExtractedPassenger,
  ExtractionResult,
  FieldMeta,
  TicketFormatFamily,
} from "@/types/ticket";
import {
  cleanText,
  computeMissingFields,
  emptyPassenger,
  emptyTrainDetails,
  findAmountAfterLabel,
  parseAmount,
  parseFlexibleDate,
  parseTime,
} from "./commonExtractor";

function meta(confidence: FieldMeta["confidence"], source?: string): FieldMeta {
  return { confidence, source };
}

function parseStatusToken(token: string | null | undefined) {
  if (!token) {
    return {
      bookingStatus: null,
      currentStatus: null,
      coachNumber: null,
      seatNumber: null,
      berthType: null,
      reservationStatus: null,
      racOrWlNumber: null,
    };
  }
  const normalized = cleanText(token).replace(/\s*\/\s*/g, "/");
  const parts = normalized.split("/").map((p) => p.trim()).filter(Boolean);

  if (/^WL/i.test(parts[0]) || /^RLWL/i.test(parts[0]) || /^PQWL/i.test(parts[0]) || /^RSWL/i.test(parts[0])) {
    return {
      bookingStatus: normalized,
      currentStatus: normalized,
      coachNumber: null,
      seatNumber: null,
      berthType: null,
      reservationStatus: parts[0].toUpperCase(),
      racOrWlNumber: parts[1] ?? null,
    };
  }

  if (/^RAC/i.test(parts[0])) {
    return {
      bookingStatus: normalized,
      currentStatus: normalized,
      coachNumber: parts[1] ?? null,
      seatNumber: parts[2] ?? null,
      berthType: parts.slice(3).join(" ") || null,
      reservationStatus: "RAC",
      racOrWlNumber: parts[2] ?? parts[1] ?? null,
    };
  }

  return {
    bookingStatus: normalized,
    currentStatus: normalized,
    coachNumber: parts[1] ?? null,
    seatNumber: parts[2] ?? null,
    berthType: parts.slice(3).join(" ") || null,
    reservationStatus: parts[0] ?? null,
    racOrWlNumber: null,
  };
}

function extractStations(text: string) {
  // Limit to journey header to avoid matching instruction text like "GGM (IT)"
  const header =
    text.match(
      /Booked\s*From[\s\S]{0,500}?Passenger Details/i
    )?.[0] ||
    text.match(
      /Electronic Reservation Slip[\s\S]{0,800}?Passenger Details/i
    )?.[0] ||
    text.slice(0, 1200);

  const stationRegex = /([A-Z][A-Z0-9 .&'-]{2,40}?)\s*\(([A-Z]{2,5})\)/g;
  const stations: Array<{ name: string; code: string }> = [];
  let match: RegExpExecArray | null;
  while ((match = stationRegex.exec(header)) !== null) {
    const name = cleanText(match[1]);
    const code = match[2];
    if (
      /GENERAL|SECOND|THIRD|SLEEPER|CHAIR|ACRONYMS|INDIAN|RAILWAYS|SUPPLIER|RECIPIENT/i.test(
        name
      )
    ) {
      continue;
    }
    if (/^(IT|NA|DL|GN)$/i.test(code)) continue;
    if (!stations.find((s) => s.code === code && s.name === name)) {
      stations.push({ name, code });
    }
  }

  const uniqueByCode: Array<{ name: string; code: string }> = [];
  for (const s of stations) {
    if (!uniqueByCode.find((u) => u.code === s.code)) uniqueByCode.push(s);
  }

  const from = uniqueByCode[0] ?? null;
  const to = uniqueByCode.length > 1 ? uniqueByCode[uniqueByCode.length - 1] : null;
  return { from, to };
}

function extractPassengers(text: string): ExtractedPassenger[] {
  const fromCompact: ExtractedPassenger[] = [];
  const fromMultiline: ExtractedPassenger[] = [];
  let match: RegExpExecArray | null;

  // Compact / single-line rows (PDF.js often emits one line per passenger)
  // Status may appear as "WL /32" or "CNF/S6/27/UPPER"
  const rowRegex =
    /(\d+)\.\s*([A-Z][A-Z .]+?)\s+(\d{1,3})\s+([MF])\s+(?:(NO FOOD|VEG|NON[\s-]?VEG)\s+)?((?:CNF|RAC|WL|RLWL|PQWL|RSWL)\s*\/\s*[^\s]+)(?:\s+((?:CNF|RAC|WL|RLWL|PQWL|RSWL)\s*\/\s*[^\s]+))?/gi;

  while ((match = rowRegex.exec(text)) !== null) {
    // Skip matches that clearly crossed newlines into the next passenger index
    if (/\d+\./.test(match[2])) continue;
    const bookingStatusRaw = cleanText(match[6]);
    const currentStatusRaw = cleanText(match[7] || match[6]);
    const parsed = parseStatusToken(currentStatusRaw || bookingStatusRaw);

    fromCompact.push({
      ...emptyPassenger(),
      name: cleanText(match[2]),
      age: Number(match[3]),
      gender: match[4],
      cateringOption: match[5] ? cleanText(match[5]) : null,
      bookingStatus: bookingStatusRaw,
      currentStatus: currentStatusRaw,
      coachNumber: parsed.coachNumber,
      seatNumber: parsed.seatNumber,
      berthType: parsed.berthType,
    });
  }

  // Newline-separated fields (common PDF.js / PyMuPDF reading order)
  const altRegex =
    /(\d+)\.\s*\r?\n?\s*([A-Z][A-Z .]+?)\s*\r?\n\s*(\d{1,3})\s*\r?\n\s*([MF])\s*\r?\n\s*(?:(NO FOOD|VEG|NON[\s-]?VEG)\s*\r?\n\s*)?((?:CNF|RAC|WL|RLWL|PQWL|RSWL)\s*\/[^\n]*)\s*\r?\n\s*((?:CNF|RAC|WL|RLWL|PQWL|RSWL)\s*\/[^\n]*)/gi;
  while ((match = altRegex.exec(text)) !== null) {
    const parsed = parseStatusToken(match[7] || match[6]);
    fromMultiline.push({
      ...emptyPassenger(),
      name: cleanText(match[2]),
      age: Number(match[3]),
      gender: match[4],
      cateringOption: match[5] ? cleanText(match[5]) : null,
      bookingStatus: cleanText(match[6]),
      currentStatus: cleanText(match[7]),
      coachNumber: parsed.coachNumber,
      seatNumber: parsed.seatNumber,
      berthType: parsed.berthType,
    });
  }

  return fromMultiline.length >= fromCompact.length ? fromMultiline : fromCompact;
}

function deriveBookingStatus(passengers: ExtractedPassenger[], text: string): BookingStatus {
  const statuses = passengers.map((p) => (p.currentStatus || p.bookingStatus || "").toUpperCase());
  if (statuses.some((s) => s.includes("CAN"))) return "Cancelled";
  if (statuses.every((s) => /^WL|RLWL|PQWL|RSWL/.test(s)) || /\bWL\b/.test(text) && statuses.some((s) => s.startsWith("WL"))) {
    if (statuses.length > 0 && statuses.every((s) => s.startsWith("WL") || s.startsWith("RLWL") || s.startsWith("PQWL") || s.startsWith("RSWL"))) {
      return "Waitlisted";
    }
  }
  if (statuses.some((s) => s.startsWith("RAC"))) return "RAC";
  if (statuses.some((s) => s.startsWith("CNF"))) return "Confirmed";
  return "Unknown";
}

export function extractTrainTicket(
  rawText: string,
  pdfFileName: string,
  formatFamily: TicketFormatFamily
): ExtractionResult {
  const text = rawText;
  const fieldMeta: Record<string, FieldMeta> = {};
  const train = emptyTrainDetails();
  const warnings: string[] = [];

  const pnr =
    text.match(/\bPNR\b[\s\S]{0,40}?(\d{10})\b/)?.[1] ||
    text.match(/\b(\d{10})\b/)?.[1] ||
    null;
  if (pnr) {
    train.pnrNumber = pnr;
    fieldMeta.pnr = meta("high", "PNR");
  } else {
    fieldMeta.pnr = meta("missing");
  }

  const trainMatch =
    text.match(
      /(?:PNR\s+)?Train No\.?\s*\/\s*Name\s+Class[\s\S]{0,40}?(\d{3,5})\s*\/\s*([A-Z0-9 .]+?)\s+(?:THIRD|SECOND|FIRST|SLEEPER|CHAIR|AC)\b/i
    ) ||
    text.match(/(\d{3,5})\s*\/\s*([A-Z0-9 .]*?(?:EXP|EXPRESS|SF|DURONTO|HUMSAFAR|MAIL|PASS)[A-Z0-9 .]*?)(?=\s{2,}|\s+THIRD|\s+SECOND|\s+FIRST|\s+SLEEPER|\s+CHAIR|\n|$)/i);
  if (trainMatch) {
    train.trainNumber = cleanText(trainMatch[1]);
    train.trainName = cleanText(trainMatch[2]);
    fieldMeta.trainNumber = meta("high");
    fieldMeta.trainName = meta("high");
  }

  const classMatch = text.match(
    /(SLEEPER CLASS|SECOND SITTING|THIRD AC|SECOND AC|FIRST AC|CHAIR CAR|AC CHAIR CAR|3A|2A|1A|SL|2S|CC)\s*(?:\(([A-Z0-9]+)\))?/i
  );
  // Prefer full labelled class line
  const classLine = text.match(
    /(SLEEPER CLASS \(SL\)|SECOND SITTING \(2S\)|THIRD AC \(3A\)|SECOND AC \(2A\)|FIRST AC \(1A\)|CHAIR CAR \(CC\)|AC CHAIR CAR \([A-Z0-9]+\))/i
  );
  if (classLine) {
    const full = cleanText(classLine[1]);
    const code = full.match(/\(([A-Z0-9]+)\)/)?.[1] ?? null;
    train.className = full;
    train.classCode = code;
    fieldMeta.className = meta("high");
  } else if (classMatch) {
    train.className = cleanText(classMatch[0]);
    train.classCode = classMatch[2] ? cleanText(classMatch[2]) : null;
    fieldMeta.className = meta("medium");
  }

  const quotaMatch = text.match(/\b(GENERAL|TATKAL|PREMIUM TATKAL|LADIES|SENIOR CITIZEN)\s*\(([A-Z]{2})\)/i);
  if (quotaMatch) {
    train.quota = `${cleanText(quotaMatch[1])} (${quotaMatch[2].toUpperCase()})`;
    fieldMeta.quota = meta("high");
  }

  const { from, to } = extractStations(text);
  if (from) {
    train.boardingStation = from.name;
    train.boardingStationCode = from.code;
    fieldMeta.from = meta("high");
  }
  if (to) {
    train.destinationStation = to.name;
    train.destinationStationCode = to.code;
    fieldMeta.to = meta("high");
  }

  const startDateRaw = text.match(/Start Date\*\s*([0-9]{1,2}-[A-Za-z]{3}-\d{4})/i)?.[1] ?? null;
  const depMatch = text.match(/Departure\*\s*(\d{2}:\d{2})\s+([0-9]{1,2}-[A-Za-z]{3}-\d{4})/i);
  const arrMatch = text.match(/Arrival\*\s*(\d{2}:\d{2})\s+([0-9]{1,2}-[A-Za-z]{3}-\d{4})/i);
  const bookingDateRaw =
    text.match(/Booking Date[\s\S]{0,40}?(\d{1,2}-[A-Za-z]{3}-\d{4}\s+\d{2}:\d{2}:\d{2})/i)?.[1] ??
    text.match(/(\d{1,2}-[A-Za-z]{3}-\d{4}\s+\d{2}:\d{2}:\d{2})\s*HRS/i)?.[1] ??
    null;

  const journeyDate = parseFlexibleDate(startDateRaw || depMatch?.[2] || null);
  const departureTime = depMatch?.[1] ?? null;
  const arrivalDate = parseFlexibleDate(arrMatch?.[2] || null);
  const arrivalTime = arrMatch?.[1] ?? null;
  const bookingDate = bookingDateRaw
    ? `${parseFlexibleDate(bookingDateRaw.split(" ")[0]) ?? ""} ${parseTime(bookingDateRaw) ?? ""}`.trim() ||
      bookingDateRaw
    : null;

  if (journeyDate) fieldMeta.journeyDate = meta("high");
  if (departureTime) fieldMeta.departureTime = meta("high");
  if (arrivalTime) fieldMeta.arrivalTime = meta("high");
  if (arrivalDate) fieldMeta.arrivalDate = meta("high");

  const distance = text.match(/(\d+)\s*KM\b/i)?.[1];
  if (distance) train.distanceKm = Number(distance);

  train.transactionId = text.match(/Transaction ID:\s*(\d+)/i)?.[1] ?? null;
  train.invoiceNumber = text.match(/Invoice Number:\s*(PS\d+)/i)?.[1] ?? null;

  const passengers = extractPassengers(text);
  if (passengers.length === 0) warnings.push("No passengers parsed from IRCTC passenger table");

  // Prefer first passenger seat/coach for booking-level convenience fields
  if (passengers[0]) {
    train.coachNumber = passengers[0].coachNumber;
    train.seatBerthNumber = passengers[0].seatNumber;
    const parsed = parseStatusToken(passengers[0].currentStatus || passengers[0].bookingStatus);
    train.reservationStatus = parsed.reservationStatus;
    train.currentBookingStatus = passengers[0].currentStatus;
    train.racOrWlNumber = parsed.racOrWlNumber;
  }

  const paymentBlock =
    text.match(/Payment Details([\s\S]{0,500}?)(?:PG Charges|Beware of fraudulent)/i)?.[1] ||
    text.match(/Payment Details([\s\S]{0,500})/i)?.[1] ||
    "";

  const amountAfter = (label: string) =>
    parseAmount(
      paymentBlock.match(
        new RegExp(
          `${label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[\\s\\S]{0,40}?(?:₹|Rs\\.?)?\\s*([\\d,]+\\.\\d{2})`,
          "i"
        )
      )?.[1] ?? null
    ) ??
    findAmountAfterLabel(text, label);

  const ticketFare = amountAfter("Ticket Fare");
  const convenience = amountAfter("IRCTC Convenience Fee");
  const insurance = amountAfter("Travel Insurance Premium");
  const catering = amountAfter("Catering Charges");
  train.cateringCharges = catering;

  let totalAmount =
    amountAfter("Total Fare \\(all inclusive\\)") ??
    amountAfter("Total Fare") ??
    null;

  // Browser print: collect ₹ amounts in payment block
  if (totalAmount === null) {
    const rupeeAmounts = [...text.matchAll(/₹\s*([\d,]+\.\d{2})/g)].map((m) => parseAmount(m[1]));
    const valid = rupeeAmounts.filter((n): n is number => n !== null);
    if (valid.length > 0) totalAmount = valid[valid.length - 1];
  }

  // Official ERS sometimes lists plain amounts under labels
  if (totalAmount === null) {
    const plain = [...paymentBlock.matchAll(/^\s*([\d,]+\.\d{2})\s*$/gm)].map((m) =>
      parseAmount(m[1])
    );
    const valid = plain.filter((n): n is number => n !== null);
    if (valid.length > 0) totalAmount = valid[valid.length - 1];
  }

  const bookingStatus = deriveBookingStatus(passengers, text);

  const fromLabel = from ? `${from.name} (${from.code})` : null;
  const toLabel = to ? `${to.name} (${to.code})` : null;

  const missingFields = computeMissingFields(
    {
      pnr,
      from: fromLabel,
      to: toLabel,
      journeyDate,
      departureTime,
      totalAmount,
      passengers,
    },
    ["pnr", "from", "to", "journeyDate", "departureTime", "totalAmount", "passengers"]
  );

  const uncertainFields: string[] = [];
  if (!train.trainName) uncertainFields.push("trainName");
  if (formatFamily === "irctc_ers_browser") uncertainFields.push("layoutOrder");

  return {
    transportType: "train",
    bookingPlatform: "IRCTC",
    formatFamily,
    isTicket: true,
    classificationReason: "IRCTC ERS extraction",
    usedOcr: false,
    rawText: text,
    pdfFileName,
    bookingId: pnr,
    bookingDate,
    bookingReference: pnr,
    pnr,
    ticketNumber: train.invoiceNumber,
    from: fromLabel,
    to: toLabel,
    boardingLocation: fromLabel,
    destinationLocation: toLabel,
    journeyDate,
    departureTime,
    arrivalDate,
    arrivalTime,
    totalAmount,
    baseFare: ticketFare,
    taxes: null,
    convenienceFee: convenience,
    insuranceAmount: insurance,
    paymentStatus: null,
    bookingStatus,
    passengers,
    train,
    bus: null,
    flight: null,
    additionalRemarks: train.transactionId ? `Transaction ID: ${train.transactionId}` : null,
    missingFields,
    uncertainFields,
    fieldMeta,
    warnings,
  };
}
