import type { BookingRecord } from "@/types/booking";
import type { PassengerRecord } from "@/types/passenger";
import type { ExtractionResult } from "@/types/ticket";

export function createRecordsFromExtraction(
  extraction: ExtractionResult,
  fileId: string | null
): { booking: BookingRecord; passengers: PassengerRecord[] } {
  const now = new Date().toISOString();
  const bookingId = crypto.randomUUID();

  const passengers: PassengerRecord[] = extraction.passengers.map((p) => ({
    id: crypto.randomUUID(),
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
    sourceFileId: fileId,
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
