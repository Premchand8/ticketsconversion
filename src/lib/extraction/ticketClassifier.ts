import type { BookingPlatform, TicketFormatFamily, TransportType } from "@/types/ticket";

export interface ClassificationResult {
  transportType: TransportType;
  bookingPlatform: BookingPlatform;
  formatFamily: TicketFormatFamily;
  isTicket: boolean;
  reason: string;
}

export function classifyTicketText(rawText: string): ClassificationResult {
  const text = rawText || "";
  const lower = text.toLowerCase();

  if (
    /tm application no/i.test(text) ||
    /e-register\s*-\s*main page/i.test(text) ||
    /ipindiaonline\.gov\.in/i.test(text) ||
    (/view registration certificate/i.test(text) && /trademark/i.test(lower) === false && /class\s+\d+/i.test(text))
  ) {
    return {
      transportType: "unknown",
      bookingPlatform: "Unknown",
      formatFamily: "not_a_ticket",
      isTicket: false,
      reason: "Detected IP India trademark / e-register document",
    };
  }

  if (
    /electronic reservation slip/i.test(text) ||
    (/train no\.?\s*\/\s*name/i.test(text) && /\bPNR\b/.test(text)) ||
    (/irctc/i.test(text) && /\bPNR\b/.test(text) && /passenger details/i.test(text))
  ) {
    const browserPrint =
      /print ers without advertisements/i.test(text) ||
      /skia\/pdf/i.test(text) === false && /₹\s*[\d,]+\.\d{2}/.test(text);

    // Prefer browser family when ₹ fare style or WL badge layout quirks appear with disordered passenger-first text
    const looksBrowser =
      /Print ERS Without Advertisements/i.test(text) ||
      (/Transaction ID:/i.test(text) && /₹\s*[\d,]+\.\d{2}/.test(text));

    return {
      transportType: "train",
      bookingPlatform: "IRCTC",
      formatFamily: looksBrowser || browserPrint ? "irctc_ers_browser" : "irctc_ers_official",
      isTicket: true,
      reason: "Matched IRCTC Electronic Reservation Slip markers",
    };
  }

  if (
    (/bus ticket/i.test(text) && /via booking reference/i.test(text)) ||
    (/corp\.via\.com/i.test(text) && /supplier pnr/i.test(text)) ||
    (/service by\s*:/i.test(text) && /coach type\s*:/i.test(text) && /grand total/i.test(text))
  ) {
    return {
      transportType: "bus",
      bookingPlatform: "Via.com",
      formatFamily: "via_bus",
      isTicket: true,
      reason: "Matched Via.com bus ticket markers",
    };
  }

  if (
    (/ticket number\s*:/i.test(text) && /operator/i.test(text) && /boarding point address/i.test(text)) ||
    /seatseller\.travel/i.test(text) ||
    (/intrcity/i.test(text) && /seat no/i.test(text) && /total fare/i.test(text))
  ) {
    return {
      transportType: "bus",
      bookingPlatform: "SeatSeller",
      formatFamily: "seatseller_bus",
      isTicket: true,
      reason: "Matched SeatSeller / IntrCity bus ticket markers",
    };
  }

  if (
    /redbus/i.test(text) ||
    (/boarding point/i.test(text) && /dropping point/i.test(text) && /bus/i.test(lower))
  ) {
    return {
      transportType: "bus",
      bookingPlatform: /redbus/i.test(text) ? "RedBus" : "Other",
      formatFamily: "generic_bus",
      isTicket: true,
      reason: "Matched generic bus ticket markers",
    };
  }

  if (
    (/booking id\s*:/i.test(text) &&
      (/\bIndiGo\b/i.test(text) ||
        /AirIndiaExpress/i.test(text) ||
        /Air India/i.test(text) ||
        /Akasa/i.test(text) ||
        /Cabin Baggage/i.test(text) ||
        /Flight 1/i.test(text))) ||
    (/via\.com/i.test(text) && /e-ticket/i.test(text) && /pnr/i.test(text) && /flight/i.test(lower))
  ) {
    return {
      transportType: "flight",
      bookingPlatform: "Via.com",
      formatFamily: "via_flight",
      isTicket: true,
      reason: "Matched Via.com flight booking markers",
    };
  }

  if (
    /\b(6E|AI|IX|QP|UK|SG)-\d{2,4}\b/i.test(text) ||
    (/e-ticket/i.test(text) && /flight/i.test(lower) && /\b[A-Z]{3}\b/.test(text))
  ) {
    return {
      transportType: "flight",
      bookingPlatform: "Other",
      formatFamily: "generic_flight",
      isTicket: true,
      reason: "Matched generic flight ticket markers",
    };
  }

  if (/\bPNR\b/.test(text) && /train/i.test(lower)) {
    return {
      transportType: "train",
      bookingPlatform: "Other",
      formatFamily: "generic_train",
      isTicket: true,
      reason: "Matched generic train markers",
    };
  }

  return {
    transportType: "unknown",
    bookingPlatform: "Unknown",
    formatFamily: "unknown",
    isTicket: false,
    reason: "No known travel ticket markers found",
  };
}
