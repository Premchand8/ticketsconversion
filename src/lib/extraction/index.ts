import type { ExtractionResult, TransportType } from "@/types/ticket";
import { extractBusTicket } from "./busExtractor";
import { extractFlightTicket } from "./flightExtractor";
import { needsOcr, runOcrOnCanvases } from "./ocrProcessor";
import { classifyTicketText } from "./ticketClassifier";
import { extractTrainTicket } from "./trainExtractor";
import { validateExtraction } from "./validation";
import {
  extractTextFromArrayBuffer,
  renderPdfPagesToCanvases,
} from "@/lib/pdf/pdfReader";

export interface ProcessPdfOptions {
  fileName: string;
  data: ArrayBuffer;
  transportOverride?: TransportType;
  onProgress?: (message: string, progress?: number) => void;
}

function notATicketResult(
  fileName: string,
  text: string,
  reason: string
): ExtractionResult {
  return {
    transportType: "unknown",
    bookingPlatform: "Unknown",
    formatFamily: "not_a_ticket",
    isTicket: false,
    classificationReason: reason,
    usedOcr: false,
    rawText: text,
    pdfFileName: fileName,
    bookingId: null,
    bookingDate: null,
    bookingReference: null,
    pnr: null,
    ticketNumber: null,
    from: null,
    to: null,
    boardingLocation: null,
    destinationLocation: null,
    journeyDate: null,
    departureTime: null,
    arrivalDate: null,
    arrivalTime: null,
    totalAmount: null,
    baseFare: null,
    taxes: null,
    convenienceFee: null,
    insuranceAmount: null,
    paymentStatus: null,
    bookingStatus: "",
    passengers: [],
    train: null,
    bus: null,
    flight: null,
    additionalRemarks: reason,
    missingFields: [],
    uncertainFields: [],
    fieldMeta: {},
    warnings: [reason],
  };
}

export async function processPdfTicket(
  options: ProcessPdfOptions
): Promise<ExtractionResult> {
  const { fileName, data, transportOverride, onProgress } = options;
  onProgress?.("Reading PDF text…", 0.1);

  let textResult = await extractTextFromArrayBuffer(data);
  let usedOcr = false;

  if (needsOcr(textResult.charCount)) {
    onProgress?.("Low text density — starting OCR…", 0.25);
    const canvases = await renderPdfPagesToCanvases(data, 2);
    const ocrText = await runOcrOnCanvases(canvases, (info) => {
      onProgress?.(info.status, 0.25 + info.progress * 0.45);
    });
    if (ocrText.replace(/\s+/g, "").length > textResult.charCount) {
      textResult = {
        ...textResult,
        text: ocrText,
        charCount: ocrText.replace(/\s+/g, "").length,
        meaningful: ocrText.replace(/\s+/g, "").length >= 80,
      };
      usedOcr = true;
    }
  }

  onProgress?.("Classifying ticket…", 0.75);
  const classification = classifyTicketText(textResult.text);

  if (!classification.isTicket || classification.formatFamily === "not_a_ticket") {
    return notATicketResult(fileName, textResult.text, classification.reason);
  }

  let transportType = classification.transportType;
  if (transportOverride && transportOverride !== "unknown") {
    transportType = transportOverride;
  }

  onProgress?.("Extracting fields…", 0.85);

  let result: ExtractionResult;
  if (transportType === "train") {
    result = extractTrainTicket(
      textResult.text,
      fileName,
      classification.formatFamily.startsWith("irctc")
        ? classification.formatFamily
        : "generic_train"
    );
  } else if (transportType === "bus") {
    result = extractBusTicket(
      textResult.text,
      fileName,
      classification.formatFamily.includes("bus")
        ? classification.formatFamily
        : "generic_bus"
    );
  } else if (transportType === "flight") {
    result = extractFlightTicket(
      textResult.text,
      fileName,
      classification.formatFamily.includes("flight")
        ? classification.formatFamily
        : "generic_flight"
    );
  } else {
    result = notATicketResult(
      fileName,
      textResult.text,
      "Unable to determine transport type"
    );
  }

  result.usedOcr = usedOcr;
  result.classificationReason = classification.reason;
  if (transportOverride) {
    result.transportType = transportOverride;
    result.warnings = [
      ...result.warnings,
      `Transport type manually set to ${transportOverride}`,
    ];
  }

  const issues = validateExtraction(result);
  for (const issue of issues) {
    if (issue.severity === "warning" && !result.warnings.includes(issue.message)) {
      result.warnings.push(issue.message);
    }
  }

  onProgress?.("Done", 1);
  return result;
}

export { classifyTicketText, validateExtraction };
