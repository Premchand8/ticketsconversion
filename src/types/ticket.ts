export type TransportType = "train" | "bus" | "flight" | "unknown";

export type BookingPlatform =
  | "IRCTC"
  | "Via.com"
  | "SeatSeller"
  | "RedBus"
  | "Other"
  | "Unknown";

export type FieldConfidence = "high" | "medium" | "low" | "missing";

export type TicketFormatFamily =
  | "irctc_ers_official"
  | "irctc_ers_browser"
  | "via_bus"
  | "seatseller_bus"
  | "via_flight"
  | "generic_train"
  | "generic_bus"
  | "generic_flight"
  | "not_a_ticket"
  | "unknown";

export type VerificationState = "pending_review" | "confirmed" | "rejected";

export type BookingStatus =
  | "Confirmed"
  | "Waitlisted"
  | "RAC"
  | "Cancelled"
  | "Booked"
  | "Unknown"
  | "";

export interface FieldMeta {
  confidence: FieldConfidence;
  source?: string;
}

export interface ExtractedPassenger {
  name: string | null;
  age: number | null;
  gender: string | null;
  mobile: string | null;
  email: string | null;
  seatNumber: string | null;
  coachNumber: string | null;
  berthType: string | null;
  bookingStatus: string | null;
  currentStatus: string | null;
  cateringOption: string | null;
  passportNumber: string | null;
  passengerType: string | null;
  remarks: string | null;
  fieldMeta?: Record<string, FieldMeta>;
}

export interface TrainDetails {
  trainName: string | null;
  trainNumber: string | null;
  pnrNumber: string | null;
  boardingStation: string | null;
  boardingStationCode: string | null;
  destinationStation: string | null;
  destinationStationCode: string | null;
  className: string | null;
  classCode: string | null;
  coachNumber: string | null;
  seatBerthNumber: string | null;
  quota: string | null;
  reservationStatus: string | null;
  currentBookingStatus: string | null;
  chartStatus: string | null;
  racOrWlNumber: string | null;
  distanceKm: number | null;
  transactionId: string | null;
  invoiceNumber: string | null;
  cateringCharges: number | null;
}

export interface BusDetails {
  busOperator: string | null;
  busName: string | null;
  busType: string | null;
  busRegistrationNumber: string | null;
  serviceId: string | null;
  boardingPoint: string | null;
  droppingPoint: string | null;
  boardingTime: string | null;
  arrivalTime: string | null;
  reportingTime: string | null;
  seatNumber: string | null;
  ticketNumber: string | null;
  supplierPnr: string | null;
  operatorContact: string | null;
  trackingUrl: string | null;
}

export interface FlightDetails {
  airlineName: string | null;
  flightNumber: string | null;
  airlinePnr: string | null;
  eTicketNumber: string | null;
  departureAirport: string | null;
  departureAirportCode: string | null;
  arrivalAirport: string | null;
  arrivalAirportCode: string | null;
  terminal: string | null;
  departureTime: string | null;
  arrivalTime: string | null;
  seatNumber: string | null;
  baggageAllowance: string | null;
  cabinBaggage: string | null;
  checkInStatus: string | null;
  gateNumber: string | null;
  duration: string | null;
  stops: string | null;
  passportNumber: string | null;
}

export interface ExtractionResult {
  transportType: TransportType;
  bookingPlatform: BookingPlatform;
  formatFamily: TicketFormatFamily;
  isTicket: boolean;
  classificationReason: string;
  usedOcr: boolean;
  rawText: string;
  pdfFileName: string;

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

  passengers: ExtractedPassenger[];
  train: TrainDetails | null;
  bus: BusDetails | null;
  flight: FlightDetails | null;

  additionalRemarks: string | null;
  missingFields: string[];
  uncertainFields: string[];
  fieldMeta: Record<string, FieldMeta>;
  warnings: string[];
}
