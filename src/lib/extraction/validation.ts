import type { ExtractionResult } from "@/types/ticket";
import { parseFlexibleDate } from "./commonExtractor";

export interface ValidationIssue {
  field: string;
  message: string;
  severity: "error" | "warning";
}

export function validateExtraction(result: ExtractionResult): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (!result.isTicket) {
    issues.push({
      field: "isTicket",
      message: "Document is not a travel ticket",
      severity: "error",
    });
    return issues;
  }

  if (!result.transportType || result.transportType === "unknown") {
    issues.push({
      field: "transportType",
      message: "Transport type could not be determined",
      severity: "error",
    });
  }

  if (!result.passengers.length) {
    issues.push({
      field: "passengers",
      message: "No passengers extracted",
      severity: "error",
    });
  }

  for (const [index, passenger] of result.passengers.entries()) {
    if (!passenger.name) {
      issues.push({
        field: `passengers[${index}].name`,
        message: `Passenger ${index + 1} name is missing`,
        severity: "error",
      });
    }
  }

  if (result.journeyDate && !parseFlexibleDate(result.journeyDate) && !/^\d{4}-\d{2}-\d{2}/.test(result.journeyDate)) {
    issues.push({
      field: "journeyDate",
      message: "Journey date format looks invalid",
      severity: "warning",
    });
  }

  if (result.arrivalDate && result.journeyDate && result.arrivalDate < result.journeyDate) {
    issues.push({
      field: "arrivalDate",
      message: "Arrival date is before journey date",
      severity: "warning",
    });
  }

  if (result.totalAmount !== null && result.totalAmount < 0) {
    issues.push({
      field: "totalAmount",
      message: "Total amount cannot be negative",
      severity: "error",
    });
  }

  if (result.transportType === "train" && result.pnr && !/^\d{10}$/.test(result.pnr)) {
    issues.push({
      field: "pnr",
      message: "IRCTC PNR should be 10 digits",
      severity: "warning",
    });
  }

  if (result.bookingStatus === "Waitlisted") {
    const hasSeat = result.passengers.some((p) => p.seatNumber && !/^WL/i.test(p.bookingStatus || ""));
    if (hasSeat) {
      issues.push({
        field: "bookingStatus",
        message: "Waitlisted booking unexpectedly has confirmed seat data",
        severity: "warning",
      });
    }
  }

  return issues;
}

export function isExtractionSaveable(result: ExtractionResult): boolean {
  const issues = validateExtraction(result);
  return !issues.some((i) => i.severity === "error");
}
