"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { ExtractionResult } from "@/types/ticket";
import { createRecordsFromExtraction } from "@/utils/bookingFactory";
import type { BookingRecord } from "@/types/booking";
import type { PassengerRecord } from "@/types/passenger";
import { buildTravelWorkbook, downloadBlob } from "@/lib/excel/exportWorkbook";

export interface SessionTicket {
  id: string;
  fileName: string;
  extraction: ExtractionResult;
  included: boolean;
}

interface SessionContextValue {
  tickets: SessionTicket[];
  upsertTicket: (id: string, fileName: string, extraction: ExtractionResult) => void;
  updateExtraction: (id: string, extraction: ExtractionResult) => void;
  removeTicket: (id: string) => void;
  clearAll: () => void;
  setIncluded: (id: string, included: boolean) => void;
  includeAllTickets: () => void;
  exportExcel: () => Promise<void>;
  includedCount: number;
  toExportRecords: () => { bookings: BookingRecord[]; passengers: PassengerRecord[] };
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [tickets, setTickets] = useState<SessionTicket[]>([]);

  const upsertTicket = useCallback(
    (id: string, fileName: string, extraction: ExtractionResult) => {
      setTickets((prev) => {
        const existing = prev.find((t) => t.id === id);
        if (existing) {
          return prev.map((t) =>
            t.id === id
              ? {
                  ...t,
                  fileName,
                  extraction,
                  included: extraction.isTicket ? t.included || true : false,
                }
              : t
          );
        }
        return [
          {
            id,
            fileName,
            extraction,
            included: extraction.isTicket,
          },
          ...prev,
        ];
      });
    },
    []
  );

  const updateExtraction = useCallback((id: string, extraction: ExtractionResult) => {
    setTickets((prev) =>
      prev.map((t) => (t.id === id ? { ...t, extraction, fileName: extraction.pdfFileName } : t))
    );
  }, []);

  const removeTicket = useCallback((id: string) => {
    setTickets((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const clearAll = useCallback(() => setTickets([]), []);

  const setIncluded = useCallback((id: string, included: boolean) => {
    setTickets((prev) => prev.map((t) => (t.id === id ? { ...t, included } : t)));
  }, []);

  const includeAllTickets = useCallback(() => {
    setTickets((prev) =>
      prev.map((t) => ({ ...t, included: t.extraction.isTicket }))
    );
  }, []);

  const toExportRecords = useCallback(() => {
    const bookings: BookingRecord[] = [];
    const passengers: PassengerRecord[] = [];
    for (const ticket of tickets) {
      if (!ticket.included || !ticket.extraction.isTicket) continue;
      const { booking, passengers: pax } = createRecordsFromExtraction(
        ticket.extraction,
        null
      );
      bookings.push(booking);
      passengers.push(...pax);
    }
    return { bookings, passengers };
  }, [tickets]);

  const exportExcel = useCallback(async () => {
    const { bookings, passengers } = toExportRecords();
    if (!bookings.length) {
      alert("No tickets ready to export. Upload and keep tickets included first.");
      return;
    }
    const blob = await buildTravelWorkbook({ bookings, passengers });
    downloadBlob(
      blob,
      `travel-tickets-${new Date().toISOString().slice(0, 10)}.xlsx`
    );
  }, [toExportRecords]);

  const includedCount = useMemo(
    () => tickets.filter((t) => t.included && t.extraction.isTicket).length,
    [tickets]
  );

  const value = useMemo(
    () => ({
      tickets,
      upsertTicket,
      updateExtraction,
      removeTicket,
      clearAll,
      setIncluded,
      includeAllTickets,
      exportExcel,
      includedCount,
      toExportRecords,
    }),
    [
      tickets,
      upsertTicket,
      updateExtraction,
      removeTicket,
      clearAll,
      setIncluded,
      includeAllTickets,
      exportExcel,
      includedCount,
      toExportRecords,
    ]
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used within SessionProvider");
  return ctx;
}
