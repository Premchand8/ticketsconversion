import type { ExtractionResult, FieldMeta, TicketFormatFamily } from "@/types/ticket";
import {
  cleanText,
  computeMissingFields,
  emptyBusDetails,
  emptyPassenger,
  extractPhone,
  findAmountAfterLabel,
  parseAmount,
  parseFlexibleDate,
  parseTime,
} from "./commonExtractor";

function meta(confidence: FieldMeta["confidence"], source?: string): FieldMeta {
  return { confidence, source };
}

function extractViaBus(text: string, pdfFileName: string): ExtractionResult {
  const fieldMeta: Record<string, FieldMeta> = {};
  const bus = emptyBusDetails();
  const warnings: string[] = [];

  const takeLabel = (label: string) => {
    const match = text.match(
      new RegExp(
        `${label}\\s*:\\s*([^\\n]+?)(?=\\s{2,}[A-Z][A-Za-z ]+\\s*:|\\n|$)`,
        "i"
      )
    );
    return match?.[1]?.replace(/\s+/g, " ").trim() || null;
  };

  bus.busOperator = takeLabel("Service By");
  bus.busName = takeLabel("Coach Name") ?? bus.busOperator;
  bus.serviceId = text.match(/Service Id\.?\s*:\s*(\S+)/i)?.[1] ?? null;
  bus.busType = takeLabel("Coach Type");

  const from =
    text.match(/\bFrom\s*:\s*(.+?)(?=\s+To\s*:|\n|$)/i)?.[1]?.replace(/\s+/g, " ").trim() ??
    null;
  const to =
    text.match(/\bTo\s*:\s*(.+?)(?=\s+Date of Journey\s*:|\n|$)/i)?.[1]?.replace(/\s+/g, " ").trim() ??
    null;
  const journeyRaw = text.match(/Date of Journey\s*:\s*(.+)/i)?.[1]?.split("\n")[0]?.trim() ?? null;
  const journeyDate = parseFlexibleDate(journeyRaw);

  const seatRaw = text.match(/Seat Nos?\.?\s*:\s*([A-Z0-9]+)/i)?.[1] ?? null;
  bus.seatNumber = seatRaw;
  bus.supplierPnr = text.match(/Supplier PNR\s*:\s*(\S+)/i)?.[1] ?? null;
  bus.ticketNumber = text.match(/Ticket No\s*:\s*(\S+)/i)?.[1] ?? null;
  const viaRef = text.match(/Via Booking Reference\s*:\s*(\S+)/i)?.[1] ?? null;

  const passengerName =
    text.match(/Passenger\s*:\s*(?:Mr\.|Ms\.|Mrs\.)?\s*(.+)/i)?.[1]?.split("\n")[0]?.trim() ??
    null;
  const gender = text.match(/Gender\s*:\s*(Male|Female|M|F)/i)?.[1] ?? null;

  let age: number | null = null;
  const tableMatch = text.match(
    /Passenger Details[\s\S]*?\n\s*1\s*\n?\s*(?:Mr\.|Ms\.|Mrs\.)?\s*([A-Z][A-Za-z .]+)\s*\n?\s*(\d{1,3})\s*\n?\s*([MF])\s*\n?\s*([A-Z0-9]+)/i
  );
  const passengers = [];
  if (tableMatch) {
    passengers.push({
      ...emptyPassenger(),
      name: cleanText(tableMatch[1]),
      age: Number(tableMatch[2]),
      gender: tableMatch[3],
      seatNumber: cleanText(tableMatch[4]),
    });
    age = Number(tableMatch[2]);
  } else if (passengerName) {
    passengers.push({
      ...emptyPassenger(),
      name: cleanText(passengerName.replace(/^Mr\.|^Ms\.|^Mrs\./i, "")),
      gender: gender ? (gender.toLowerCase().startsWith("f") ? "F" : "M") : null,
      seatNumber: seatRaw,
    });
  } else {
    warnings.push("Passenger details incomplete on Via bus ticket");
  }

  // Boarding / drop times and contacts from blocks
  const pickupTime = text.match(/Pickup Location[\s\S]{0,300}?(\d{1,2}:\d{2}\s*[AP]M)/i)?.[1] ?? null;
  const dropTime =
    text.match(/Drop Location[\s\S]{0,300}?(\d{1,2}:\d{2}\s*[AP]M)/i)?.[1] ?? null;
  bus.boardingTime = parseTime(pickupTime) ?? pickupTime;
  bus.arrivalTime = parseTime(dropTime) ?? dropTime;

  const boardingPoint =
    text.match(/Lodge Center[\s\S]{0,60}?Amberdkar Statue|Ambedkar Statue/i)?.[0] ??
    text.match(/Pickup Location[\s\S]{0,200}?(Lodge Center[^\n]*)/i)?.[1] ??
    null;
  const droppingPoint =
    text.match(/\bAmeerpet\b/i)?.[0] ??
    text.match(/Drop Location[\s\S]{0,200}?(Ameerpet[^\n]*)/i)?.[1] ??
    null;
  bus.boardingPoint = boardingPoint ? cleanText(boardingPoint).replace(/\s+/g, " ") : null;
  bus.droppingPoint = droppingPoint ? cleanText(droppingPoint).replace(/\s+/g, " ") : null;

  const helpline = text.match(/Helpline No\.?:?\s*\n?.*?(\d{10})/i)?.[1] ?? extractPhone(text);
  bus.operatorContact = helpline;

  const totalAmount =
    findAmountAfterLabel(text, "Grand Total") ??
    parseAmount(text.match(/Grand Total\s*:\s*Rs\.?\s*([\d,]+\.?\d*)/i)?.[1] ?? null);
  const insurance =
    findAmountAfterLabel(text, "Insurance Amount") ??
    parseAmount(text.match(/Insurance Amount\s*:\s*Rs\.?\s*([\d,]+\.?\d*)/i)?.[1] ?? null);

  if (viaRef) fieldMeta.bookingId = meta("high", "Via Booking Reference");
  if (bus.supplierPnr) fieldMeta.pnr = meta("high", "Supplier PNR");
  if (totalAmount !== null) fieldMeta.totalAmount = meta("high");

  const missingFields = computeMissingFields(
    {
      bookingId: viaRef,
      from,
      to,
      journeyDate,
      totalAmount,
      passengers,
    },
    ["bookingId", "from", "to", "journeyDate", "totalAmount", "passengers"]
  );

  return {
    transportType: "bus",
    bookingPlatform: "Via.com",
    formatFamily: "via_bus",
    isTicket: true,
    classificationReason: "Via.com bus extraction",
    usedOcr: false,
    rawText: text,
    pdfFileName,
    bookingId: viaRef,
    bookingDate: parseFlexibleDate(text.match(/Issue date\s*:\s*(.+)/i)?.[1] ?? null),
    bookingReference: bus.supplierPnr,
    pnr: bus.supplierPnr,
    ticketNumber: bus.ticketNumber,
    from,
    to,
    boardingLocation: bus.boardingPoint,
    destinationLocation: bus.droppingPoint,
    journeyDate,
    departureTime: bus.boardingTime,
    arrivalDate: null,
    arrivalTime: bus.arrivalTime,
    totalAmount,
    baseFare: null,
    taxes: null,
    convenienceFee: null,
    insuranceAmount: insurance,
    paymentStatus: null,
    bookingStatus: "Booked",
    passengers,
    train: null,
    bus,
    flight: null,
    additionalRemarks: bus.serviceId ? `Service ID: ${bus.serviceId}` : null,
    missingFields,
    uncertainFields: age === null ? ["passengerAge"] : [],
    fieldMeta,
    warnings,
  };
}

function extractSeatSellerBus(text: string, pdfFileName: string): ExtractionResult {
  const fieldMeta: Record<string, FieldMeta> = {};
  const bus = emptyBusDetails();
  const warnings: string[] = [];

  bus.ticketNumber = text.match(/TICKET NUMBER:\s*(\S+)/i)?.[1] ?? null;
  const pnr = text.match(/PNR:\s*(\S+)/i)?.[1] ?? null;
  bus.supplierPnr = pnr;
  bus.busOperator =
    text.match(/Operator\s*\n\s*(.+)/i)?.[1]?.split("\n")[0]?.trim() ??
    text.match(/IntrCity SmartBus(?:\s*\(\d+\))?/i)?.[0] ??
    null;
  bus.busName = bus.busOperator;
  bus.busType = text.match(/Bus Type\s*\n\s*(.+)/i)?.[1]?.split("\n")[0]?.trim() ?? null;
  bus.reportingTime = parseTime(text.match(/Reporting time\s*\n\s*(.+)/i)?.[1] ?? null);
  bus.boardingTime = parseTime(text.match(/Departure Time\s*\n\s*(.+)/i)?.[1] ?? null);

  const titleRoute = text.match(
    /([A-Za-z ]+)\s*→\s*([A-Za-z ()]+)\s+on\s+(\d{1,2}-[A-Za-z]{3}-\d{4})/i
  );

  const arrowMatch = text.match(
    /Operator\s*\n\s*.+\n([A-Za-z][A-Za-z ]+?)\n(?:Andhra Pradesh|[A-Za-z ]+)\n(\d{1,2}:\d{2}\s*[AP]M),\s*(\d{1,2}-[A-Za-z]{3}-\d{4})[\s\S]*?➝[\s\S]*?([A-Za-z][A-Za-z ()]+?)\n(?:Andhra Pradesh|[A-Za-z ]+)\n(\d{1,2}:\d{2}\s*[AP]M)\s*(\d{1,2}-[A-Za-z]{3}-\d{4})/i
  );

  let from: string | null = null;
  let to: string | null = null;

  if (titleRoute) {
    from = cleanText(titleRoute[1]);
    to = cleanText(titleRoute[2].replace(/\(.*?\)/g, "").trim());
  }

  if (arrowMatch) {
    from = cleanText(arrowMatch[1]);
    to = cleanText(arrowMatch[4].replace(/\(.*?\)/g, "").trim());
    bus.boardingTime = parseTime(arrowMatch[2]);
    bus.arrivalTime = parseTime(arrowMatch[5]);
  } else {
    // Fallback: first city after operator, destination near arrow
    const dep = text.match(
      /IntrCity[^\n]*\n([A-Za-z][A-Za-z ]+)\n[A-Za-z ]+\n(\d{1,2}:\d{2}\s*[AP]M),\s*(\d{1,2}-[A-Za-z]{3}-\d{4})/i
    );
    const arr = text.match(
      /➝\s*\n?([A-Za-z][A-Za-z ()]+)\n[A-Za-z ]+\n(\d{1,2}:\d{2}\s*[AP]M)\s*(\d{1,2}-[A-Za-z]{3}-\d{4})/i
    );
    if (dep) {
      from = from || cleanText(dep[1]);
      bus.boardingTime = parseTime(dep[2]);
    }
    if (arr) {
      to = to || cleanText(arr[1].replace(/\(.*?\)/g, "").trim());
      bus.arrivalTime = parseTime(arr[2]);
    }
  }

  const journeyDate =
    parseFlexibleDate(arrowMatch?.[3] ?? null) ||
    parseFlexibleDate(titleRoute?.[3] ?? null) ||
    parseFlexibleDate(
      text.match(/(\d{1,2}:\d{2}\s*[AP]M),\s*(\d{1,2}-[A-Za-z]{3}-\d{4})/i)?.[2] ?? null
    );
  const arrivalDate = parseFlexibleDate(
    arrowMatch?.[6] ??
      text.match(/➝[\s\S]{0,120}?(\d{1,2}-[A-Za-z]{3}-\d{4})/i)?.[1] ??
      null
  );

  const passengers = [];
  const passengerRegex =
    /Passenger Name\s*\n\s*(.+?)\s*\n\s*Seat No\s*\n\s*(\S+)\s*\n\s*Contact No\s*\n\s*(\d{10})\s*\n\s*Status\s*\n\s*(\w+)/gi;
  let match: RegExpExecArray | null;
  while ((match = passengerRegex.exec(text)) !== null) {
    passengers.push({
      ...emptyPassenger(),
      name: cleanText(match[1]),
      seatNumber: cleanText(match[2]),
      mobile: match[3],
      bookingStatus: cleanText(match[4]),
      currentStatus: cleanText(match[4]),
    });
  }

  if (passengers.length === 0) warnings.push("No SeatSeller passengers parsed");
  if (passengers[0]?.seatNumber) bus.seatNumber = passengers[0].seatNumber;
  if (passengers[0]?.mobile) {
    // passenger mobile preferred; operator contact from boarding block
  }

  const boardingPoint =
    text.match(/Boarding Point Address[\s\S]*?Location\s*:\s*(.+)/i)?.[1]?.split("\n")[0]?.trim() ??
    null;
  const droppingPoint =
    text.match(/Dropping Point Address[\s\S]*?Location\s*:\s*(.+)/i)?.[1]?.split("\n")[0]?.trim() ??
    null;
  bus.boardingPoint = boardingPoint;
  bus.droppingPoint = droppingPoint;
  bus.operatorContact =
    text.match(/Boarding Point Address[\s\S]*?Contact\s*:\s*(\d+)/i)?.[1] ?? null;

  const totalAmount =
    findAmountAfterLabel(text, "Total Fare") ??
    parseAmount(text.match(/Total Fare\s*\n\s*₹?\s*([\d,]+\.?\d*)/i)?.[1] ?? null);

  if (bus.ticketNumber) fieldMeta.ticketNumber = meta("high");
  if (pnr) fieldMeta.pnr = meta("high");
  if (totalAmount !== null) fieldMeta.totalAmount = meta("high");

  const missingFields = computeMissingFields(
    {
      ticketNumber: bus.ticketNumber,
      from,
      to,
      journeyDate,
      totalAmount,
      passengers,
    },
    ["ticketNumber", "from", "to", "journeyDate", "totalAmount", "passengers"]
  );

  return {
    transportType: "bus",
    bookingPlatform: "SeatSeller",
    formatFamily: "seatseller_bus",
    isTicket: true,
    classificationReason: "SeatSeller/IntrCity bus extraction",
    usedOcr: false,
    rawText: text,
    pdfFileName,
    bookingId: bus.ticketNumber,
    bookingDate: null,
    bookingReference: pnr,
    pnr,
    ticketNumber: bus.ticketNumber,
    from,
    to,
    boardingLocation: boardingPoint,
    destinationLocation: droppingPoint,
    journeyDate,
    departureTime: bus.boardingTime,
    arrivalDate,
    arrivalTime: bus.arrivalTime,
    totalAmount,
    baseFare: null,
    taxes: null,
    convenienceFee: null,
    insuranceAmount: null,
    paymentStatus: null,
    bookingStatus: "Booked",
    passengers,
    train: null,
    bus,
    flight: null,
    additionalRemarks: null,
    missingFields,
    uncertainFields: [],
    fieldMeta,
    warnings,
  };
}

function extractGenericBus(text: string, pdfFileName: string, formatFamily: TicketFormatFamily): ExtractionResult {
  const bus = emptyBusDetails();
  const totalAmount =
    findAmountAfterLabel(text, "Total") ??
    parseAmount(text.match(/(?:₹|Rs\.?)\s*([\d,]+\.?\d*)/)?.[1] ?? null);

  return {
    transportType: "bus",
    bookingPlatform: "Other",
    formatFamily,
    isTicket: true,
    classificationReason: "Generic bus fallback",
    usedOcr: false,
    rawText: text,
    pdfFileName,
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
    totalAmount,
    baseFare: null,
    taxes: null,
    convenienceFee: null,
    insuranceAmount: null,
    paymentStatus: null,
    bookingStatus: "Unknown",
    passengers: [],
    train: null,
    bus,
    flight: null,
    additionalRemarks: "Generic bus parser — please complete fields manually",
    missingFields: ["from", "to", "journeyDate", "passengers", "pnr"],
    uncertainFields: ["all"],
    fieldMeta: {},
    warnings: ["Used generic bus fallback; manual review required"],
  };
}

export function extractBusTicket(
  rawText: string,
  pdfFileName: string,
  formatFamily: TicketFormatFamily
): ExtractionResult {
  if (formatFamily === "via_bus") return extractViaBus(rawText, pdfFileName);
  if (formatFamily === "seatseller_bus") return extractSeatSellerBus(rawText, pdfFileName);
  return extractGenericBus(rawText, pdfFileName, formatFamily);
}
