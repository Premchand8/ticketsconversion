"use client";

import { useCallback, useEffect, useState } from "react";
import type { BookingRecord } from "@/types/booking";
import type { PassengerRecord } from "@/types/passenger";
import {
  deleteBookingCascade,
  listBookings,
  listPassengers,
  saveBookingWithPassengers,
  updateBooking,
} from "@/lib/storage/db";

export function useTravelData() {
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [passengers, setPassengers] = useState<PassengerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setError(null);
      const [b, p] = await Promise.all([listBookings(), listPassengers()]);
      setBookings(b);
      setPassengers(p);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const saveConfirmed = useCallback(
    async (booking: BookingRecord, nextPassengers: PassengerRecord[]) => {
      await saveBookingWithPassengers(booking, nextPassengers);
      await refresh();
    },
    [refresh]
  );

  const removeBooking = useCallback(
    async (bookingId: string) => {
      await deleteBookingCascade(bookingId);
      await refresh();
    },
    [refresh]
  );

  const patchBooking = useCallback(
    async (booking: BookingRecord) => {
      await updateBooking(booking);
      await refresh();
    },
    [refresh]
  );

  return {
    bookings,
    passengers,
    loading,
    error,
    refresh,
    saveConfirmed,
    removeBooking,
    patchBooking,
  };
}
