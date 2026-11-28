import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { BookingRecord } from "@/types/booking";
import type { PassengerRecord } from "@/types/passenger";
import type { ExtractionResult } from "@/types/ticket";

interface TicketDB extends DBSchema {
  bookings: {
    key: string;
    value: BookingRecord;
    indexes: {
      "by-journey-date": string;
      "by-transport": string;
      "by-pnr": string;
    };
  };
  passengers: {
    key: string;
    value: PassengerRecord;
    indexes: { "by-booking": string; "by-name": string; "by-mobile": string };
  };
  files: {
    key: string;
    value: {
      id: string;
      fileName: string;
      mimeType: string;
      size: number;
      createdAt: string;
      blob: Blob;
    };
  };
  drafts: {
    key: string;
    value: {
      id: string;
      createdAt: string;
      extraction: ExtractionResult;
      fileId: string | null;
    };
  };
}

const DB_NAME = "travel-ticket-converter";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<TicketDB>> | null = null;

export function getDb() {
  if (typeof window === "undefined") {
    throw new Error("IndexedDB is only available in the browser");
  }
  if (!dbPromise) {
    dbPromise = openDB<TicketDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        const bookings = db.createObjectStore("bookings", { keyPath: "id" });
        bookings.createIndex("by-journey-date", "journeyDate");
        bookings.createIndex("by-transport", "transportType");
        bookings.createIndex("by-pnr", "pnr");

        const passengers = db.createObjectStore("passengers", { keyPath: "id" });
        passengers.createIndex("by-booking", "bookingId");
        passengers.createIndex("by-name", "name");
        passengers.createIndex("by-mobile", "mobile");

        db.createObjectStore("files", { keyPath: "id" });
        db.createObjectStore("drafts", { keyPath: "id" });
      },
    });
  }
  return dbPromise;
}

export async function saveFileBlob(file: File): Promise<string> {
  const db = await getDb();
  const id = crypto.randomUUID();
  await db.put("files", {
    id,
    fileName: file.name,
    mimeType: file.type || "application/pdf",
    size: file.size,
    createdAt: new Date().toISOString(),
    blob: file,
  });
  return id;
}

export async function getFileBlob(id: string) {
  const db = await getDb();
  return db.get("files", id);
}

export async function deleteFileBlob(id: string) {
  const db = await getDb();
  await db.delete("files", id);
}

export async function saveDraft(
  extraction: ExtractionResult,
  fileId: string | null
) {
  const db = await getDb();
  const id = crypto.randomUUID();
  await db.put("drafts", {
    id,
    createdAt: new Date().toISOString(),
    extraction,
    fileId,
  });
  return id;
}

export async function listDrafts() {
  const db = await getDb();
  return db.getAll("drafts");
}

export async function deleteDraft(id: string) {
  const db = await getDb();
  await db.delete("drafts", id);
}

export async function saveBookingWithPassengers(
  booking: BookingRecord,
  passengers: PassengerRecord[]
) {
  const db = await getDb();
  const tx = db.transaction(["bookings", "passengers"], "readwrite");
  await tx.objectStore("bookings").put(booking);
  for (const passenger of passengers) {
    await tx.objectStore("passengers").put(passenger);
  }
  await tx.done;
}

export async function updateBooking(booking: BookingRecord) {
  const db = await getDb();
  await db.put("bookings", { ...booking, updatedAt: new Date().toISOString() });
}

export async function updatePassenger(passenger: PassengerRecord) {
  const db = await getDb();
  await db.put("passengers", {
    ...passenger,
    updatedAt: new Date().toISOString(),
  });
}

export async function deleteBookingCascade(bookingId: string) {
  const db = await getDb();
  const tx = db.transaction(["bookings", "passengers", "files"], "readwrite");
  const booking = await tx.objectStore("bookings").get(bookingId);
  const passengers = await tx
    .objectStore("passengers")
    .index("by-booking")
    .getAll(bookingId);
  for (const passenger of passengers) {
    await tx.objectStore("passengers").delete(passenger.id);
  }
  if (booking?.sourceFileId) {
    await tx.objectStore("files").delete(booking.sourceFileId);
  }
  await tx.objectStore("bookings").delete(bookingId);
  await tx.done;
}

export async function listBookings(): Promise<BookingRecord[]> {
  const db = await getDb();
  const rows = await db.getAll("bookings");
  return rows.sort((a, b) => (b.journeyDate || "").localeCompare(a.journeyDate || ""));
}

export async function listPassengers(): Promise<PassengerRecord[]> {
  const db = await getDb();
  return db.getAll("passengers");
}

export async function getPassengersForBooking(bookingId: string) {
  const db = await getDb();
  return db.getAllFromIndex("passengers", "by-booking", bookingId);
}

export async function exportBackup(): Promise<string> {
  const db = await getDb();
  const bookings = await db.getAll("bookings");
  const passengers = await db.getAll("passengers");
  const drafts = await db.getAll("drafts");
  return JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      bookings,
      passengers,
      drafts,
    },
    null,
    2
  );
}

export async function importBackup(json: string) {
  const payload = JSON.parse(json) as {
    bookings?: BookingRecord[];
    passengers?: PassengerRecord[];
  };
  const db = await getDb();
  const tx = db.transaction(["bookings", "passengers"], "readwrite");
  for (const booking of payload.bookings || []) {
    await tx.objectStore("bookings").put(booking);
  }
  for (const passenger of payload.passengers || []) {
    await tx.objectStore("passengers").put(passenger);
  }
  await tx.done;
}
