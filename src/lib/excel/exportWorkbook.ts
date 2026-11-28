import ExcelJS from "exceljs";
import type { BookingRecord } from "@/types/booking";
import type { PassengerRecord } from "@/types/passenger";

function styleHeader(row: ExcelJS.Row) {
  row.font = { bold: true, color: { argb: "FFFFFFFF" } };
  row.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF4F46E5" },
  };
  row.alignment = { vertical: "middle", horizontal: "left", wrapText: true };
  row.height = 28;
}

function autoWidth(sheet: ExcelJS.Worksheet) {
  sheet.columns.forEach((column) => {
    let max = 14;
    column.eachCell?.({ includeEmpty: true }, (cell) => {
      const value = cell.value ? String(cell.value) : "";
      max = Math.max(max, Math.min(value.length + 2, 42));
    });
    column.width = max;
  });
}

function finalizeSheet(sheet: ExcelJS.Worksheet) {
  if (sheet.rowCount > 0) {
    styleHeader(sheet.getRow(1));
    sheet.views = [{ state: "frozen", ySplit: 1 }];
    sheet.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: 1, column: sheet.columnCount },
    };
  }
  autoWidth(sheet);
}

function completeRow(
  booking: BookingRecord,
  passenger: PassengerRecord | null,
  passengerIndex: number,
  passengerCount: number
) {
  const isFirstPassenger = passengerIndex <= 1;
  return {
    transportType: booking.transportType,
    platform: booking.bookingPlatform,
    bookingId: booking.bookingId,
    pnr: booking.pnr || booking.bookingReference,
    ticketNumber: booking.ticketNumber,
    bookingDate: booking.bookingDate,
    bookingStatus: booking.bookingStatus,
    paymentStatus: booking.paymentStatus,

    from: booking.from,
    to: booking.to,
    boardingLocation: booking.boardingLocation,
    destinationLocation: booking.destinationLocation,
    journeyDate: booking.journeyDate,
    departureTime: booking.departureTime,
    arrivalDate: booking.arrivalDate,
    arrivalTime: booking.arrivalTime,

    passengerNo: passenger ? passengerIndex : null,
    passengerName: passenger?.name ?? null,
    age: passenger?.age ?? null,
    gender: passenger?.gender ?? null,
    mobile: passenger?.mobile ?? null,
    email: passenger?.email ?? null,
    coachNumber: passenger?.coachNumber ?? booking.train?.coachNumber ?? null,
    seatNumber:
      passenger?.seatNumber ??
      booking.bus?.seatNumber ??
      booking.flight?.seatNumber ??
      booking.train?.seatBerthNumber ??
      null,
    berthType: passenger?.berthType ?? null,
    passengerBookingStatus: passenger?.bookingStatus ?? null,
    passengerCurrentStatus: passenger?.currentStatus ?? null,
    cateringOption: passenger?.cateringOption ?? null,
    passportNumber: passenger?.passportNumber ?? booking.flight?.passportNumber ?? null,
    passengerType: passenger?.passengerType ?? null,

    // Train-specific
    trainNumber: booking.train?.trainNumber ?? null,
    trainName: booking.train?.trainName ?? null,
    className: booking.train?.className ?? null,
    quota: booking.train?.quota ?? null,
    chartStatus: booking.train?.chartStatus ?? null,
    racOrWlNumber: booking.train?.racOrWlNumber ?? null,
    distanceKm: booking.train?.distanceKm ?? null,
    transactionId: booking.train?.transactionId ?? null,

    // Bus-specific
    busOperator: booking.bus?.busOperator ?? null,
    busName: booking.bus?.busName ?? null,
    busType: booking.bus?.busType ?? null,
    serviceId: booking.bus?.serviceId ?? null,
    boardingPoint: booking.bus?.boardingPoint ?? null,
    droppingPoint: booking.bus?.droppingPoint ?? null,
    boardingTime: booking.bus?.boardingTime ?? null,
    reportingTime: booking.bus?.reportingTime ?? null,
    operatorContact: booking.bus?.operatorContact ?? null,

    // Flight-specific
    airlineName: booking.flight?.airlineName ?? null,
    flightNumber: booking.flight?.flightNumber ?? null,
    airlinePnr: booking.flight?.airlinePnr ?? null,
    eTicketNumber: booking.flight?.eTicketNumber ?? null,
    departureAirport: booking.flight?.departureAirport ?? null,
    arrivalAirport: booking.flight?.arrivalAirport ?? null,
    terminal: booking.flight?.terminal ?? null,
    cabinBaggage: booking.flight?.cabinBaggage ?? null,
    checkInBaggage: booking.flight?.baggageAllowance ?? null,
    duration: booking.flight?.duration ?? null,
    stops: booking.flight?.stops ?? null,

    // Amounts — booking total only on first passenger row to avoid double-counting
    baseFare: isFirstPassenger ? booking.baseFare : null,
    taxes: isFirstPassenger ? booking.taxes : null,
    convenienceFee: isFirstPassenger ? booking.convenienceFee : null,
    insuranceAmount: isFirstPassenger ? booking.insuranceAmount : null,
    totalAmount: isFirstPassenger ? booking.totalAmount : null,
    amountNote:
      passengerCount > 1
        ? isFirstPassenger
          ? "Booking total (shared by all passengers)"
          : "Same booking — total shown on passenger 1 only"
        : "Booking total",

    passengerCount,
    additionalRemarks: booking.additionalRemarks,
    pdfFileName: booking.pdfFileName,
    bookingUuid: booking.id,
  };
}

export interface ExportInput {
  bookings: BookingRecord[];
  passengers: PassengerRecord[];
}

export async function buildTravelWorkbook(input: ExportInput): Promise<Blob> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Travel Ticket Converter";
  workbook.created = new Date();

  const bookingMap = new Map(input.bookings.map((b) => [b.id, b]));
  const passengersByBooking = new Map<string, PassengerRecord[]>();
  for (const p of input.passengers) {
    const list = passengersByBooking.get(p.bookingId) || [];
    list.push(p);
    passengersByBooking.set(p.bookingId, list);
  }

  // Sheet 1: Complete Data — everything in one place
  const complete = workbook.addWorksheet("Complete Data");
  complete.columns = [
    { header: "Transport", key: "transportType", width: 10 },
    { header: "Platform", key: "platform", width: 12 },
    { header: "Booking ID", key: "bookingId", width: 16 },
    { header: "PNR / Ref", key: "pnr", width: 16 },
    { header: "Ticket No", key: "ticketNumber", width: 14 },
    { header: "Booking Date", key: "bookingDate", width: 14 },
    { header: "Booking Status", key: "bookingStatus", width: 14 },
    { header: "Payment Status", key: "paymentStatus", width: 14 },

    { header: "From", key: "from", width: 22 },
    { header: "To", key: "to", width: 22 },
    { header: "Boarding Location", key: "boardingLocation", width: 22 },
    { header: "Destination Location", key: "destinationLocation", width: 22 },
    { header: "Journey Date", key: "journeyDate", width: 12 },
    { header: "Departure Time", key: "departureTime", width: 12 },
    { header: "Arrival Date", key: "arrivalDate", width: 12 },
    { header: "Arrival Time", key: "arrivalTime", width: 12 },

    { header: "Passenger No", key: "passengerNo", width: 12 },
    { header: "Passenger Name", key: "passengerName", width: 22 },
    { header: "Age", key: "age", width: 8 },
    { header: "Gender", key: "gender", width: 8 },
    { header: "Mobile", key: "mobile", width: 14 },
    { header: "Email", key: "email", width: 18 },
    { header: "Coach", key: "coachNumber", width: 10 },
    { header: "Seat", key: "seatNumber", width: 10 },
    { header: "Berth / Side", key: "berthType", width: 14 },
    { header: "Passenger Booking Status", key: "passengerBookingStatus", width: 18 },
    { header: "Passenger Current Status", key: "passengerCurrentStatus", width: 18 },
    { header: "Catering", key: "cateringOption", width: 12 },
    { header: "Passport", key: "passportNumber", width: 14 },
    { header: "Passenger Type", key: "passengerType", width: 12 },

    { header: "Train No", key: "trainNumber", width: 10 },
    { header: "Train Name", key: "trainName", width: 18 },
    { header: "Class", key: "className", width: 16 },
    { header: "Quota", key: "quota", width: 12 },
    { header: "Chart Status", key: "chartStatus", width: 12 },
    { header: "RAC / WL No", key: "racOrWlNumber", width: 12 },
    { header: "Distance (KM)", key: "distanceKm", width: 12 },
    { header: "Transaction ID", key: "transactionId", width: 16 },

    { header: "Bus Operator", key: "busOperator", width: 20 },
    { header: "Bus Name", key: "busName", width: 18 },
    { header: "Bus Type", key: "busType", width: 16 },
    { header: "Service ID", key: "serviceId", width: 12 },
    { header: "Boarding Point", key: "boardingPoint", width: 22 },
    { header: "Dropping Point", key: "droppingPoint", width: 22 },
    { header: "Boarding Time", key: "boardingTime", width: 12 },
    { header: "Reporting Time", key: "reportingTime", width: 12 },
    { header: "Operator Contact", key: "operatorContact", width: 14 },

    { header: "Airline", key: "airlineName", width: 16 },
    { header: "Flight No", key: "flightNumber", width: 12 },
    { header: "Airline PNR", key: "airlinePnr", width: 12 },
    { header: "E-Ticket No", key: "eTicketNumber", width: 12 },
    { header: "Departure Airport", key: "departureAirport", width: 18 },
    { header: "Arrival Airport", key: "arrivalAirport", width: 18 },
    { header: "Terminal", key: "terminal", width: 12 },
    { header: "Cabin Baggage", key: "cabinBaggage", width: 12 },
    { header: "Check-in Baggage", key: "checkInBaggage", width: 14 },
    { header: "Duration", key: "duration", width: 10 },
    { header: "Stops", key: "stops", width: 10 },

    { header: "Base Fare", key: "baseFare", style: { numFmt: "₹#,##0.00" }, width: 12 },
    { header: "Taxes", key: "taxes", style: { numFmt: "₹#,##0.00" }, width: 12 },
    { header: "Convenience Fee", key: "convenienceFee", style: { numFmt: "₹#,##0.00" }, width: 14 },
    { header: "Insurance", key: "insuranceAmount", style: { numFmt: "₹#,##0.00" }, width: 12 },
    { header: "Total Amount (INR)", key: "totalAmount", style: { numFmt: "₹#,##0.00" }, width: 16 },
    { header: "Amount Note", key: "amountNote", width: 36 },

    { header: "Passenger Count", key: "passengerCount", width: 14 },
    { header: "Remarks", key: "additionalRemarks", width: 24 },
    { header: "PDF File", key: "pdfFileName", width: 28 },
    { header: "Booking UUID", key: "bookingUuid", width: 36 },
  ];

  for (const booking of input.bookings) {
    const pax = passengersByBooking.get(booking.id) || [];
    if (pax.length === 0) {
      complete.addRow(completeRow(booking, null, 0, 0));
    } else {
      pax.forEach((passenger, index) => {
        complete.addRow(completeRow(booking, passenger, index + 1, pax.length));
      });
    }
  }
  finalizeSheet(complete);

  // Individual transport sheets — one row per passenger with route + key details
  const train = workbook.addWorksheet("Train Bookings");
  train.columns = [
    { header: "PNR", key: "pnr" },
    { header: "Train No", key: "trainNumber" },
    { header: "Train Name", key: "trainName" },
    { header: "Class", key: "className" },
    { header: "Quota", key: "quota" },
    { header: "From", key: "from" },
    { header: "To", key: "to" },
    { header: "Journey Date", key: "journeyDate" },
    { header: "Departure", key: "departureTime" },
    { header: "Arrival Date", key: "arrivalDate" },
    { header: "Arrival Time", key: "arrivalTime" },
    { header: "Passenger Name", key: "passengerName" },
    { header: "Age", key: "age" },
    { header: "Gender", key: "gender" },
    { header: "Coach", key: "coach" },
    { header: "Seat", key: "seat" },
    { header: "Berth", key: "berth" },
    { header: "Passenger Status", key: "passengerStatus" },
    { header: "Booking Status", key: "bookingStatus" },
    { header: "Total Amount", key: "totalAmount", style: { numFmt: "₹#,##0.00" } },
    { header: "PDF File", key: "pdfFileName" },
  ];
  input.bookings
    .filter((b) => b.transportType === "train")
    .forEach((b) => {
      const pax = passengersByBooking.get(b.id) || [];
      const rows = pax.length ? pax : [null];
      rows.forEach((p, index) => {
        train.addRow({
          pnr: b.pnr,
          trainNumber: b.train?.trainNumber,
          trainName: b.train?.trainName,
          className: b.train?.className,
          quota: b.train?.quota,
          from: b.from,
          to: b.to,
          journeyDate: b.journeyDate,
          departureTime: b.departureTime,
          arrivalDate: b.arrivalDate,
          arrivalTime: b.arrivalTime,
          passengerName: p?.name ?? null,
          age: p?.age ?? null,
          gender: p?.gender ?? null,
          coach: p?.coachNumber ?? b.train?.coachNumber ?? null,
          seat: p?.seatNumber ?? b.train?.seatBerthNumber ?? null,
          berth: p?.berthType ?? null,
          passengerStatus: p?.currentStatus || p?.bookingStatus || null,
          bookingStatus: b.bookingStatus,
          totalAmount: index === 0 ? b.totalAmount : null,
          pdfFileName: b.pdfFileName,
        });
      });
    });
  finalizeSheet(train);

  const bus = workbook.addWorksheet("Bus Bookings");
  bus.columns = [
    { header: "Platform", key: "platform" },
    { header: "Operator", key: "operator" },
    { header: "Bus Type", key: "busType" },
    { header: "Ticket No", key: "ticketNumber" },
    { header: "PNR", key: "pnr" },
    { header: "From", key: "from" },
    { header: "To", key: "to" },
    { header: "Journey Date", key: "journeyDate" },
    { header: "Boarding Point", key: "boardingPoint" },
    { header: "Dropping Point", key: "droppingPoint" },
    { header: "Departure", key: "departureTime" },
    { header: "Arrival", key: "arrivalTime" },
    { header: "Passenger Name", key: "passengerName" },
    { header: "Age", key: "age" },
    { header: "Gender", key: "gender" },
    { header: "Mobile", key: "mobile" },
    { header: "Seat", key: "seat" },
    { header: "Passenger Status", key: "passengerStatus" },
    { header: "Total Amount", key: "totalAmount", style: { numFmt: "₹#,##0.00" } },
    { header: "PDF File", key: "pdfFileName" },
  ];
  input.bookings
    .filter((b) => b.transportType === "bus")
    .forEach((b) => {
      const pax = passengersByBooking.get(b.id) || [];
      const rows = pax.length ? pax : [null];
      rows.forEach((p, index) => {
        bus.addRow({
          platform: b.bookingPlatform,
          operator: b.bus?.busOperator,
          busType: b.bus?.busType,
          ticketNumber: b.ticketNumber,
          pnr: b.pnr,
          from: b.from,
          to: b.to,
          journeyDate: b.journeyDate,
          boardingPoint: b.bus?.boardingPoint,
          droppingPoint: b.bus?.droppingPoint,
          departureTime: b.departureTime,
          arrivalTime: b.arrivalTime,
          passengerName: p?.name ?? null,
          age: p?.age ?? null,
          gender: p?.gender ?? null,
          mobile: p?.mobile ?? null,
          seat: p?.seatNumber ?? b.bus?.seatNumber ?? null,
          passengerStatus: p?.currentStatus || p?.bookingStatus || null,
          totalAmount: index === 0 ? b.totalAmount : null,
          pdfFileName: b.pdfFileName,
        });
      });
    });
  finalizeSheet(bus);

  const flight = workbook.addWorksheet("Flight Bookings");
  flight.columns = [
    { header: "Booking ID", key: "bookingId" },
    { header: "Airline", key: "airline" },
    { header: "Flight No", key: "flightNumber" },
    { header: "Airline PNR", key: "airlinePnr" },
    { header: "From", key: "from" },
    { header: "To", key: "to" },
    { header: "Journey Date", key: "journeyDate" },
    { header: "Departure", key: "departureTime" },
    { header: "Arrival", key: "arrivalTime" },
    { header: "Terminal", key: "terminal" },
    { header: "Passenger Name", key: "passengerName" },
    { header: "Seat", key: "seat" },
    { header: "Passport", key: "passport" },
    { header: "Cabin Baggage", key: "cabin" },
    { header: "Check-in Baggage", key: "checkin" },
    { header: "Passenger Status", key: "passengerStatus" },
    { header: "Total Amount", key: "totalAmount", style: { numFmt: "₹#,##0.00" } },
    { header: "PDF File", key: "pdfFileName" },
  ];
  input.bookings
    .filter((b) => b.transportType === "flight")
    .forEach((b) => {
      const pax = passengersByBooking.get(b.id) || [];
      const rows = pax.length ? pax : [null];
      rows.forEach((p, index) => {
        flight.addRow({
          bookingId: b.bookingId,
          airline: b.flight?.airlineName,
          flightNumber: b.flight?.flightNumber,
          airlinePnr: b.flight?.airlinePnr,
          from: b.from,
          to: b.to,
          journeyDate: b.journeyDate,
          departureTime: b.departureTime,
          arrivalTime: b.arrivalTime,
          terminal: b.flight?.terminal,
          passengerName: p?.name ?? null,
          seat: p?.seatNumber ?? b.flight?.seatNumber ?? null,
          passport: p?.passportNumber ?? b.flight?.passportNumber ?? null,
          cabin: b.flight?.cabinBaggage,
          checkin: b.flight?.baggageAllowance,
          passengerStatus: p?.currentStatus || p?.bookingStatus || null,
          totalAmount: index === 0 ? b.totalAmount : null,
          pdfFileName: b.pdfFileName,
        });
      });
    });
  finalizeSheet(flight);

  const summary = workbook.addWorksheet("Travel Expense Summary");
  summary.columns = [
    { header: "Metric", key: "metric" },
    { header: "Amount (INR)", key: "amount", style: { numFmt: "₹#,##0.00" } },
    { header: "Count", key: "count" },
  ];
  const sum = (rows: BookingRecord[]) =>
    rows.reduce((acc, b) => acc + (b.totalAmount || 0), 0);
  const trains = input.bookings.filter((b) => b.transportType === "train");
  const buses = input.bookings.filter((b) => b.transportType === "bus");
  const flights = input.bookings.filter((b) => b.transportType === "flight");
  summary.addRows([
    { metric: "Total Travel Expenses", amount: sum(input.bookings), count: input.bookings.length },
    { metric: "Train Expenditure", amount: sum(trains), count: trains.length },
    { metric: "Bus Expenditure", amount: sum(buses), count: buses.length },
    { metric: "Flight Expenditure", amount: sum(flights), count: flights.length },
  ]);
  finalizeSheet(summary);

  const buffer = await workbook.xlsx.writeBuffer();
  return new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}

export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}
