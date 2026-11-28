import type {
  BusDetails,
  ExtractedPassenger,
  FlightDetails,
  TrainDetails,
} from "@/types/ticket";

export function normalizeWhitespace(text: string): string {
  return text
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\r/g, "")
    .trim();
}

export function cleanText(text: string): string {
  return normalizeWhitespace(text.replace(/\uFFFD/g, ""));
}

export function parseAmount(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw
    .replace(/₹/g, "")
    .replace(/Rs\.?/gi, "")
    .replace(/INR/gi, "")
    .replace(/,/g, "")
    .replace(/[^\d.-]/g, "")
    .trim();
  if (!cleaned || cleaned === "-" || cleaned === ".") return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

export function findAmountAfterLabel(text: string, label: string): number | null {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(`${escaped}\\s*[:\\n]?\\s*(?:₹|Rs\\.?|INR)?\\s*([\\d,]+(?:\\.\\d+)?)`, "i"),
    new RegExp(`${escaped}\\s*\\n\\s*(?:₹|Rs\\.?|INR)?\\s*([\\d,]+(?:\\.\\d+)?)`, "i"),
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[1]) {
      const amount = parseAmount(match[1]);
      if (amount !== null) return amount;
    }
  }
  return null;
}

const MONTHS: Record<string, string> = {
  jan: "01",
  january: "01",
  feb: "02",
  february: "02",
  mar: "03",
  march: "03",
  apr: "04",
  april: "04",
  may: "05",
  jun: "06",
  june: "06",
  jul: "07",
  july: "07",
  aug: "08",
  august: "08",
  sep: "09",
  sept: "09",
  september: "09",
  oct: "10",
  october: "10",
  nov: "11",
  november: "11",
  dec: "12",
  december: "12",
};

export function toIsoDate(
  day: string,
  monthToken: string,
  year: string
): string | null {
  const month = MONTHS[monthToken.toLowerCase()];
  if (!month) return null;
  const d = day.padStart(2, "0");
  return `${year}-${month}-${d}`;
}

export function parseFlexibleDate(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const text = cleanText(raw);

  let m = text.match(/(\d{1,2})-([A-Za-z]{3,9})-(\d{4})/);
  if (m) return toIsoDate(m[1], m[2], m[3]);

  m = text.match(
    /(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)?\s*(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})/i
  );
  if (m) return toIsoDate(m[1], m[2], m[3]);

  m = text.match(/([A-Za-z]{3,9})\s+(\d{1,2}),\s*(\d{4})/i);
  if (m) return toIsoDate(m[2], m[1], m[3]);

  m = text.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  if (m) {
    const year = m[3].length === 2 ? `20${m[3]}` : m[3];
    return `${year}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`;
  }

  return null;
}

export function parseTime(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const text = cleanText(raw);

  let m = text.match(/\b(\d{1,2}):(\d{2})\s*([AaPp][Mm])\b/);
  if (m) {
    let hours = Number(m[1]);
    const minutes = m[2];
    const mer = m[3].toUpperCase();
    if (mer === "PM" && hours < 12) hours += 12;
    if (mer === "AM" && hours === 12) hours = 0;
    return `${String(hours).padStart(2, "0")}:${minutes}`;
  }

  m = text.match(/\b(\d{2}):(\d{2})\b/);
  if (m) return `${m[1]}:${m[2]}`;

  return null;
}

export function extractFirstMatch(
  text: string,
  patterns: RegExp[]
): string | null {
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[1]?.trim()) return cleanText(match[1]);
  }
  return null;
}

export function extractPhone(text: string): string | null {
  const match = text.match(/\b([6-9]\d{9})\b/);
  return match?.[1] ?? null;
}

export function emptyTrainDetails(): TrainDetails {
  return {
    trainName: null,
    trainNumber: null,
    pnrNumber: null,
    boardingStation: null,
    boardingStationCode: null,
    destinationStation: null,
    destinationStationCode: null,
    className: null,
    classCode: null,
    coachNumber: null,
    seatBerthNumber: null,
    quota: null,
    reservationStatus: null,
    currentBookingStatus: null,
    chartStatus: null,
    racOrWlNumber: null,
    distanceKm: null,
    transactionId: null,
    invoiceNumber: null,
    cateringCharges: null,
  };
}

export function emptyBusDetails(): BusDetails {
  return {
    busOperator: null,
    busName: null,
    busType: null,
    busRegistrationNumber: null,
    serviceId: null,
    boardingPoint: null,
    droppingPoint: null,
    boardingTime: null,
    arrivalTime: null,
    reportingTime: null,
    seatNumber: null,
    ticketNumber: null,
    supplierPnr: null,
    operatorContact: null,
    trackingUrl: null,
  };
}

export function emptyFlightDetails(): FlightDetails {
  return {
    airlineName: null,
    flightNumber: null,
    airlinePnr: null,
    eTicketNumber: null,
    departureAirport: null,
    departureAirportCode: null,
    arrivalAirport: null,
    arrivalAirportCode: null,
    terminal: null,
    departureTime: null,
    arrivalTime: null,
    seatNumber: null,
    baggageAllowance: null,
    cabinBaggage: null,
    checkInStatus: null,
    gateNumber: null,
    duration: null,
    stops: null,
    passportNumber: null,
  };
}

export function emptyPassenger(): ExtractedPassenger {
  return {
    name: null,
    age: null,
    gender: null,
    mobile: null,
    email: null,
    seatNumber: null,
    coachNumber: null,
    berthType: null,
    bookingStatus: null,
    currentStatus: null,
    cateringOption: null,
    passportNumber: null,
    passengerType: null,
    remarks: null,
  };
}

export function computeMissingFields(
  values: Record<string, unknown>,
  required: string[]
): string[] {
  return required.filter((key) => {
    const value = values[key];
    if (value === null || value === undefined || value === "") return true;
    if (Array.isArray(value) && value.length === 0) return true;
    return false;
  });
}
