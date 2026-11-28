import type { BookingRecord, DuplicateMatch } from "@/types/booking";
import type { ExtractionResult } from "@/types/ticket";

function normalizeName(name: string | null | undefined): string {
  return (name || "").toLowerCase().replace(/[^a-z]/g, "");
}

function passengerKey(names: Array<string | null | undefined>): string {
  return names
    .map(normalizeName)
    .filter(Boolean)
    .sort()
    .join("|");
}

export function buildDuplicateFingerprint(
  transportType: string,
  pnrOrRef: string | null,
  journeyDate: string | null,
  passengerNames: Array<string | null | undefined>
): string {
  return [
    transportType || "",
    (pnrOrRef || "").toUpperCase(),
    journeyDate || "",
    passengerKey(passengerNames),
  ].join("::");
}

export function findDuplicateBooking(
  extraction: ExtractionResult,
  existing: BookingRecord[]
): DuplicateMatch | null {
  const incomingRef =
    extraction.pnr || extraction.bookingReference || extraction.bookingId || extraction.ticketNumber;
  const incomingKey = buildDuplicateFingerprint(
    extraction.transportType,
    incomingRef,
    extraction.journeyDate,
    extraction.passengers.map((p) => p.name)
  );

  for (const booking of existing) {
    if (booking.verificationState !== "confirmed") continue;
    const existingRef =
      booking.pnr || booking.bookingReference || booking.bookingId || booking.ticketNumber;
    // We don't have passenger names on booking; compare refs + journey + transport first
    if (
      booking.transportType === extraction.transportType &&
      existingRef &&
      incomingRef &&
      existingRef.toUpperCase() === incomingRef.toUpperCase() &&
      (booking.journeyDate || "") === (extraction.journeyDate || "")
    ) {
      return {
        existing: booking,
        reason: `Same ${booking.transportType} reference (${existingRef}) on ${booking.journeyDate || "unknown date"}`,
      };
    }

    const existingKey = buildDuplicateFingerprint(
      booking.transportType,
      existingRef,
      booking.journeyDate,
      [] // names compared only when refs match above
    );
    if (existingKey === incomingKey && incomingRef) {
      return {
        existing: booking,
        reason: "Matching transport, reference, journey date and passengers",
      };
    }
  }

  return null;
}
