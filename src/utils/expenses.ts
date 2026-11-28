import type { BookingRecord } from "@/types/booking";
import type { PassengerRecord } from "@/types/passenger";

export function sumBookingAmounts(bookings: BookingRecord[]): number {
  return bookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
}

export function filterByDateRange(
  bookings: BookingRecord[],
  from?: string,
  to?: string
): BookingRecord[] {
  return bookings.filter((b) => {
    const d = b.journeyDate || "";
    if (from && d < from) return false;
    if (to && d > to) return false;
    return true;
  });
}

export function groupByMonth(bookings: BookingRecord[]) {
  const map = new Map<string, { amount: number; count: number }>();
  for (const b of bookings) {
    const key = (b.journeyDate || "").slice(0, 7) || "Unknown";
    const current = map.get(key) || { amount: 0, count: 0 };
    current.amount += b.totalAmount || 0;
    current.count += 1;
    map.set(key, current);
  }
  return [...map.entries()]
    .map(([month, value]) => ({ month, ...value }))
    .sort((a, b) => a.month.localeCompare(b.month));
}

export function passengerExpenseRows(
  bookings: BookingRecord[],
  passengers: PassengerRecord[]
) {
  const bookingMap = new Map(bookings.map((b) => [b.id, b]));
  const byName = new Map<string, Set<string>>();

  for (const p of passengers) {
    if (!p.name) continue;
    const set = byName.get(p.name) || new Set<string>();
    set.add(p.bookingId);
    byName.set(p.name, set);
  }

  return [...byName.entries()]
    .map(([name, ids]) => {
      let amount = 0;
      for (const id of ids) amount += bookingMap.get(id)?.totalAmount || 0;
      return { name, amount, bookingCount: ids.size };
    })
    .sort((a, b) => b.amount - a.amount);
}

export function dashboardStats(
  bookings: BookingRecord[],
  today = new Date().toISOString().slice(0, 10)
) {
  const train = bookings.filter((b) => b.transportType === "train");
  const bus = bookings.filter((b) => b.transportType === "bus");
  const flight = bookings.filter((b) => b.transportType === "flight");
  const cancelled = bookings.filter((b) =>
    (b.bookingStatus || "").toLowerCase().includes("cancel")
  );
  const upcoming = bookings.filter(
    (b) => b.journeyDate && b.journeyDate >= today && !cancelled.includes(b)
  );
  const completed = bookings.filter(
    (b) => b.journeyDate && b.journeyDate < today && !cancelled.includes(b)
  );

  return {
    totalBookings: bookings.length,
    trainBookings: train.length,
    busBookings: bus.length,
    flightBookings: flight.length,
    upcoming: upcoming.length,
    completed: completed.length,
    cancelled: cancelled.length,
    totalExpenses: sumBookingAmounts(bookings),
    trainExpenses: sumBookingAmounts(train),
    busExpenses: sumBookingAmounts(bus),
    flightExpenses: sumBookingAmounts(flight),
  };
}
