import type {
  BookingPlatform,
  BookingStatus,
  BusDetails,
  FieldMeta,
  FlightDetails,
  TicketFormatFamily,
  TrainDetails,
  TransportType,
  VerificationState,
} from "./ticket";

export interface BookingRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  verificationState: VerificationState;

  transportType: TransportType;
  bookingPlatform: BookingPlatform;
  formatFamily: TicketFormatFamily;
  pdfFileName: string;
  sourceFileId: string | null;

  bookingId: string | null;
  bookingDate: string | null;
  bookingReference: string | null;
  pnr: string | null;
  ticketNumber: string | null;

  from: string | null;
  to: string | null;
  boardingLocation: string | null;
  destinationLocation: string | null;
  journeyDate: string | null;
  departureTime: string | null;
  arrivalDate: string | null;
  arrivalTime: string | null;

  totalAmount: number | null;
  baseFare: number | null;
  taxes: number | null;
  convenienceFee: number | null;
  insuranceAmount: number | null;
  paymentStatus: string | null;
  bookingStatus: BookingStatus;

  train: TrainDetails | null;
  bus: BusDetails | null;
  flight: FlightDetails | null;

  additionalRemarks: string | null;
  missingFields: string[];
  uncertainFields: string[];
  fieldMeta: Record<string, FieldMeta>;
  warnings: string[];
  usedOcr: boolean;
  passengerIds: string[];
}

export interface DuplicateMatch {
  existing: BookingRecord;
  reason: string;
}
