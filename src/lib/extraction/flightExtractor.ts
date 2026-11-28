import type { ExtractionResult, FieldMeta, TicketFormatFamily } from "@/types/ticket";
import {
  cleanText,
  computeMissingFields,
  emptyFlightDetails,
  emptyPassenger,
  findAmountAfterLabel,
  parseAmount,
  parseFlexibleDate,
  parseTime,
} from "./commonExtractor";

function meta(confidence: FieldMeta["confidence"], source?: string): FieldMeta {
  return { confidence, source };
}

function extractViaFlight(text: string, pdfFileName: string): ExtractionResult {
  const fieldMeta: Record<string, FieldMeta> = {};
  const flight = emptyFlightDetails();
  const warnings: string[] = [];

  const bookingId = text.match(/Booking ID:\s*(\S+)/i)?.[1] ?? null;
  const bookingDate = parseFlexibleDate(text.match(/Booking Date:\s*(.+)/i)?.[1] ?? null);

  const airlineMatch =
    text.match(/\b(IndiGo|AirIndiaExpress|Air India Express|Air India|Akasa Air|Akasa|SpiceJet|Vistara|Emirates|Qatar Airways)\b/i) ??
    null;
  flight.airlineName = airlineMatch?.[1] ? cleanText(airlineMatch[1]) : null;

  const flightNumber =
    text.match(/\b([A-Z0-9]{2,3}-\d{2,4})\b/)?.[1] ??
    text.match(/Flight:\s*([A-Z0-9-]+)/i)?.[1] ??
    null;
  flight.flightNumber = flightNumber;

  flight.duration = text.match(/\b(\d+h\s*\d*m?)\b/i)?.[1] ?? null;
  flight.stops = /Non Stop/i.test(text) ? "Non Stop" : null;

  // Airport blocks: IATA + city + optional terminal + datetime
  const airportRegex =
    /\b([A-Z]{3})\s+([A-Za-z .]+)\r?\n([A-Za-z .]+(?:,\s*Terminal-\d)?)\r?\n((?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+\d{1,2}\s+[A-Za-z]{3}\s+\d{4}),\s*(\d{1,2}:\d{2})/g;
  const airports: Array<{
    code: string;
    city: string;
    detail: string;
    date: string;
    time: string;
  }> = [];
  let m: RegExpExecArray | null;
  while ((m = airportRegex.exec(text)) !== null) {
    if (/ADD|PDF|APP|GET|QR/i.test(m[1])) continue;
    airports.push({
      code: m[1],
      city: cleanText(m[2]),
      detail: cleanText(m[3]),
      date: m[4],
      time: m[5],
    });
  }

  // Fallback looser pattern
  if (airports.length < 2) {
    const loose = [
      ...text.matchAll(
        /\b([A-Z]{3})\s+([A-Za-z .]+)\r?\n([^\n]*)\r?\n((?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)[^\n]*?),?\s*(\d{1,2}:\d{2})/g
      ),
    ];
    for (const item of loose) {
      if (!/BLR|HYD|DEL|BOM|MAA|CCU|PNQ|GOI|AMD|COK|GAU|IXC|JAI/i.test(item[1])) continue;
      airports.push({
        code: item[1],
        city: cleanText(item[2]),
        detail: cleanText(item[3]),
        date: item[4],
        time: item[5],
      });
    }
  }

  if (airports.length >= 2) {
    flight.departureAirportCode = airports[0].code;
    flight.departureAirport = `${airports[0].code} ${airports[0].city}`;
    flight.arrivalAirportCode = airports[1].code;
    flight.arrivalAirport = `${airports[1].code} ${airports[1].city}`;
    const terminal =
      airports[0].detail.match(/Terminal-(\d)/i)?.[1] ??
      airports[1].detail.match(/Terminal-(\d)/i)?.[1] ??
      null;
    flight.terminal = terminal ? `Terminal-${terminal}` : null;
    flight.departureTime = parseTime(airports[0].time);
    flight.arrivalTime = parseTime(airports[1].time);
  } else {
    warnings.push("Could not fully parse departure/arrival airport blocks");
  }

  const journeyDate = airports[0] ? parseFlexibleDate(airports[0].date) : null;
  const arrivalDate = airports[1] ? parseFlexibleDate(airports[1].date) : null;

  // Passenger + PNR/E-ticket row
  const passengerMatch =
    text.match(
      /(?:^|\n)\s*1\s*\r?\n\s*((?:Mr|Ms|Mrs)\s+[A-Z][A-Za-z ]+)\r?\n\s*([A-Z][A-Za-z ]+)\r?\n\s*(Adult|Child|Infant)/i
    ) ||
    text.match(
      /((?:Mr|Ms|Mrs)\s+[A-Z][A-Za-z]+(?:\s+[A-Z][A-Za-z]+)*)\r?\n\s*([A-Z][A-Za-z]+)\r?\n\s*(Adult|Child|Infant)/i
    );

  let passengerName: string | null = null;
  let passengerType: string | null = null;
  let passportNumber: string | null = null;
  if (passengerMatch) {
    passengerName = cleanText(`${passengerMatch[1]} ${passengerMatch[2]}`);
    passengerType = passengerMatch[3];
  } else {
    const alt = text.match(/((?:Mr|Ms|Mrs)\s+[A-Z][A-Za-z]+(?:\s+[A-Z][A-Za-z]+)*)/i);
    if (alt) passengerName = cleanText(alt[1]);
  }

  const passport = text.match(/\b([A-Z]\d{7})\b/)?.[1] ?? null;
  passportNumber = passport;
  flight.passportNumber = passport;

  // More reliable: PNR and E-Ticket often repeat after passport details
  const afterPassport = text.match(
    /(?:[A-Z]\d{7})[\s\S]{0,120}?([A-Z0-9]{5,8})\s*\n\s*-\s*\n\s*([A-Z0-9]{5,8})/i
  );
  const confirmedBlock = text.match(/Passport Details[\s\S]{0,500}?Confirmed/i)?.[0] ?? "";
  const sixCharTokens = (confirmedBlock.match(/\b(?![A-Z]{2}-\d)([A-Z0-9]{6})\b/g) || []).filter(
    (token) => !/ADULT|STATUS|AMOUNT|FLIGHT|INDIAN|REFUND|DETAIL/i.test(token)
  );
  flight.airlinePnr = afterPassport?.[1] ?? sixCharTokens[0] ?? null;
  flight.eTicketNumber = afterPassport?.[2] ?? afterPassport?.[1] ?? sixCharTokens[1] ?? flight.airlinePnr;

  // Seat under add-ons
  const seatMatch =
    text.match(/(?:Mr|Ms|Mrs)\s+[A-Z][A-Za-z ]+\n\s*([0-9]{1,2}[A-F])\b/i) ||
    text.match(/\bSeat\b[\s\S]{0,80}?\b([0-9]{1,2}[A-F])\b/i);
  flight.seatNumber = seatMatch?.[1] ?? null;

  flight.cabinBaggage =
    text.match(/Cabin Baggage[\s\S]{0,60}?Adult:\s*(\d+\s*kg)/i)?.[1] ?? null;
  flight.baggageAllowance =
    text.match(/Check-in Baggage[\s\S]{0,60}?Adult:\s*(\d+\s*kg)/i)?.[1] ?? null;

  const baseFare = findAmountAfterLabel(text, "Base Fare");
  const taxes = findAmountAfterLabel(text, "Taxes");
  const totalAmount =
    findAmountAfterLabel(text, "Total Fare") ??
    parseAmount(text.match(/Total Fare\s*\n\s*([\d,]+\.?\d*)/i)?.[1] ?? null);

  const status = /Confirmed/i.test(text)
    ? "Confirmed"
    : /Cancelled/i.test(text)
      ? "Cancelled"
      : "Unknown";

  const passengers = [
    {
      ...emptyPassenger(),
      name: passengerName,
      passengerType,
      passportNumber,
      seatNumber: flight.seatNumber,
      bookingStatus: status,
      currentStatus: status,
    },
  ];

  if (!passengerName) warnings.push("Passenger name uncertain on Via flight ticket");
  if (!flight.airlinePnr) warnings.push("Airline PNR not confidently detected");

  if (bookingId) fieldMeta.bookingId = meta("high");
  if (flight.airlinePnr) fieldMeta.pnr = meta("medium", "airline PNR");
  if (totalAmount !== null) fieldMeta.totalAmount = meta("high");
  if (journeyDate) fieldMeta.journeyDate = meta("high");

  const from = flight.departureAirport;
  const to = flight.arrivalAirport;

  const missingFields = computeMissingFields(
    {
      bookingId,
      from,
      to,
      journeyDate,
      totalAmount,
      passengers,
    },
    ["bookingId", "from", "to", "journeyDate", "totalAmount", "passengers"]
  );

  return {
    transportType: "flight",
    bookingPlatform: "Via.com",
    formatFamily: "via_flight",
    isTicket: true,
    classificationReason: "Via.com flight extraction",
    usedOcr: false,
    rawText: text,
    pdfFileName,
    bookingId,
    bookingDate,
    bookingReference: flight.airlinePnr,
    pnr: flight.airlinePnr,
    ticketNumber: flight.eTicketNumber,
    from,
    to,
    boardingLocation: from,
    destinationLocation: to,
    journeyDate,
    departureTime: flight.departureTime,
    arrivalDate,
    arrivalTime: flight.arrivalTime,
    totalAmount,
    baseFare,
    taxes,
    convenienceFee: findAmountAfterLabel(text, "Payment Fee"),
    insuranceAmount: null,
    paymentStatus: null,
    bookingStatus: status,
    passengers,
    train: null,
    bus: null,
    flight,
    additionalRemarks: flight.duration ? `Duration: ${flight.duration}` : null,
    missingFields,
    uncertainFields: !flight.airlinePnr ? ["pnr"] : [],
    fieldMeta,
    warnings,
  };
}

function extractGenericFlight(
  text: string,
  pdfFileName: string,
  formatFamily: TicketFormatFamily
): ExtractionResult {
  const flight = emptyFlightDetails();
  flight.flightNumber = text.match(/\b([A-Z0-9]{2,3}-\d{2,4})\b/)?.[1] ?? null;
  const totalAmount = parseAmount(text.match(/(?:Total Fare|Grand Total)[\s\S]{0,20}?([\d,]+\.?\d*)/i)?.[1] ?? null);

  return {
    transportType: "flight",
    bookingPlatform: "Other",
    formatFamily,
    isTicket: true,
    classificationReason: "Generic flight fallback",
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
    bus: null,
    flight,
    additionalRemarks: "Generic flight parser — please complete fields manually",
    missingFields: ["from", "to", "journeyDate", "passengers", "pnr"],
    uncertainFields: ["all"],
    fieldMeta: {},
    warnings: ["Used generic flight fallback; manual review required"],
  };
}

export function extractFlightTicket(
  rawText: string,
  pdfFileName: string,
  formatFamily: TicketFormatFamily
): ExtractionResult {
  if (formatFamily === "via_flight") return extractViaFlight(rawText, pdfFileName);
  return extractGenericFlight(rawText, pdfFileName, formatFamily);
}
