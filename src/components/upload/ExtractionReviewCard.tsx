"use client";

import type { ExtractionResult, TransportType } from "@/types/ticket";
import { formatINR, statusColor } from "@/utils/format";

interface Props {
  extraction: ExtractionResult;
  onChange: (next: ExtractionResult) => void;
  onConfirm: () => void;
  onRemove: () => void;
  onReprocess: () => void;
  duplicateWarning?: string | null;
  busy?: boolean;
}

function Field({
  label,
  value,
  onChange,
  missing,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  missing?: boolean;
}) {
  return (
    <label className="block">
      <span className="label">
        {label}
        {missing ? <span className="ml-1 text-amber-600">missing</span> : null}
      </span>
      <input className="input" value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

export function ExtractionReviewCard({
  extraction,
  onChange,
  onConfirm,
  onRemove,
  onReprocess,
  duplicateWarning,
  busy,
}: Props) {
  const update = (patch: Partial<ExtractionResult>) => onChange({ ...extraction, ...patch });

  const updatePassenger = (index: number, patch: Partial<ExtractionResult["passengers"][number]>) => {
    const passengers = extraction.passengers.map((p, i) => (i === index ? { ...p, ...patch } : p));
    onChange({ ...extraction, passengers });
  };

  if (!extraction.isTicket) {
    return (
      <div className="card border-rose-200 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-semibold text-rose-700">Not a travel ticket</h3>
            <p className="mt-1 text-sm text-slate-600">{extraction.pdfFileName}</p>
            <p className="mt-2 text-sm text-slate-500">{extraction.classificationReason}</p>
          </div>
          <button className="btn-secondary" onClick={onRemove}>
            Remove
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="card p-5">
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-slate-900">{extraction.pdfFileName}</h3>
            <span className={`badge ${statusColor(extraction.bookingStatus)}`}>
              {extraction.bookingStatus || "Unknown"}
            </span>
            {extraction.usedOcr ? (
              <span className="badge border-indigo-200 bg-indigo-50 text-indigo-700">OCR used</span>
            ) : null}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {extraction.classificationReason} · {extraction.formatFamily}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn-secondary" onClick={onReprocess} disabled={busy}>
            Reprocess
          </button>
          <button className="btn-secondary" onClick={onRemove} disabled={busy}>
            Remove
          </button>
          <button className="btn-primary" onClick={onConfirm} disabled={busy}>
            Download Excel
          </button>
        </div>
      </div>

      {duplicateWarning ? (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Possible duplicate: {duplicateWarning}. Keep both only if you intentionally want another copy.
        </div>
      ) : null}

      {extraction.warnings.length > 0 ? (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
          {extraction.warnings.map((w) => (
            <div key={w}>• {w}</div>
          ))}
        </div>
      ) : null}

      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <label className="block">
          <span className="label">Transport</span>
          <select
            className="input"
            value={extraction.transportType}
            onChange={(e) => update({ transportType: e.target.value as TransportType })}
          >
            <option value="train">Train</option>
            <option value="bus">Bus</option>
            <option value="flight">Flight</option>
            <option value="unknown">Unknown</option>
          </select>
        </label>
        <Field
          label="Booking ID"
          value={extraction.bookingId || ""}
          missing={extraction.missingFields.includes("bookingId")}
          onChange={(v) => update({ bookingId: v || null })}
        />
        <Field
          label="PNR / Booking Ref"
          value={extraction.pnr || ""}
          missing={extraction.missingFields.includes("pnr")}
          onChange={(v) => update({ pnr: v || null, bookingReference: v || null })}
        />
        <Field label="Ticket Number" value={extraction.ticketNumber || ""} onChange={(v) => update({ ticketNumber: v || null })} />
        <Field
          label="From"
          value={extraction.from || ""}
          missing={extraction.missingFields.includes("from")}
          onChange={(v) => update({ from: v || null })}
        />
        <Field
          label="To"
          value={extraction.to || ""}
          missing={extraction.missingFields.includes("to")}
          onChange={(v) => update({ to: v || null })}
        />
        <Field
          label="Journey Date (YYYY-MM-DD)"
          value={extraction.journeyDate || ""}
          missing={extraction.missingFields.includes("journeyDate")}
          onChange={(v) => update({ journeyDate: v || null })}
        />
        <Field label="Departure Time" value={extraction.departureTime || ""} onChange={(v) => update({ departureTime: v || null })} />
        <Field label="Arrival Date" value={extraction.arrivalDate || ""} onChange={(v) => update({ arrivalDate: v || null })} />
        <Field label="Arrival Time" value={extraction.arrivalTime || ""} onChange={(v) => update({ arrivalTime: v || null })} />
        <Field label="Booking Status" value={extraction.bookingStatus || ""} onChange={(v) => update({ bookingStatus: v as ExtractionResult["bookingStatus"] })} />
        <Field label="Payment Status" value={extraction.paymentStatus || ""} onChange={(v) => update({ paymentStatus: v || null })} />
        <label className="block">
          <span className="label">Total Amount (INR)</span>
          <input
            className="input"
            type="number"
            step="0.01"
            value={extraction.totalAmount ?? ""}
            onChange={(e) =>
              update({ totalAmount: e.target.value === "" ? null : Number(e.target.value) })
            }
          />
          <div className="mt-1 text-xs text-slate-500">{formatINR(extraction.totalAmount)}</div>
        </label>
        <Field label="Base Fare" value={extraction.baseFare?.toString() || ""} onChange={(v) => update({ baseFare: v ? Number(v) : null })} />
        <Field label="Taxes" value={extraction.taxes?.toString() || ""} onChange={(v) => update({ taxes: v ? Number(v) : null })} />
      </div>

      {extraction.transportType === "train" && extraction.train ? (
        <div className="mt-5">
          <h4 className="mb-3 text-sm font-semibold text-slate-800">Train details</h4>
          <div className="grid gap-4 md:grid-cols-3">
            <Field
              label="Train Number"
              value={extraction.train.trainNumber || ""}
              onChange={(v) => update({ train: { ...extraction.train!, trainNumber: v || null } })}
            />
            <Field
              label="Train Name"
              value={extraction.train.trainName || ""}
              onChange={(v) => update({ train: { ...extraction.train!, trainName: v || null } })}
            />
            <Field
              label="Class"
              value={extraction.train.className || ""}
              onChange={(v) => update({ train: { ...extraction.train!, className: v || null } })}
            />
            <Field
              label="Quota"
              value={extraction.train.quota || ""}
              onChange={(v) => update({ train: { ...extraction.train!, quota: v || null } })}
            />
          </div>
        </div>
      ) : null}

      {extraction.transportType === "bus" && extraction.bus ? (
        <div className="mt-5">
          <h4 className="mb-3 text-sm font-semibold text-slate-800">Bus details</h4>
          <div className="grid gap-4 md:grid-cols-3">
            <Field
              label="Operator"
              value={extraction.bus.busOperator || ""}
              onChange={(v) => update({ bus: { ...extraction.bus!, busOperator: v || null } })}
            />
            <Field
              label="Bus Type"
              value={extraction.bus.busType || ""}
              onChange={(v) => update({ bus: { ...extraction.bus!, busType: v || null } })}
            />
            <Field
              label="Boarding Point"
              value={extraction.bus.boardingPoint || ""}
              onChange={(v) => update({ bus: { ...extraction.bus!, boardingPoint: v || null } })}
            />
            <Field
              label="Dropping Point"
              value={extraction.bus.droppingPoint || ""}
              onChange={(v) => update({ bus: { ...extraction.bus!, droppingPoint: v || null } })}
            />
          </div>
        </div>
      ) : null}

      {extraction.transportType === "flight" && extraction.flight ? (
        <div className="mt-5">
          <h4 className="mb-3 text-sm font-semibold text-slate-800">Flight details</h4>
          <div className="grid gap-4 md:grid-cols-3">
            <Field
              label="Airline"
              value={extraction.flight.airlineName || ""}
              onChange={(v) => update({ flight: { ...extraction.flight!, airlineName: v || null } })}
            />
            <Field
              label="Flight Number"
              value={extraction.flight.flightNumber || ""}
              onChange={(v) => update({ flight: { ...extraction.flight!, flightNumber: v || null } })}
            />
            <Field
              label="Airline PNR"
              value={extraction.flight.airlinePnr || ""}
              onChange={(v) => update({ flight: { ...extraction.flight!, airlinePnr: v || null } })}
            />
            <Field
              label="Seat"
              value={extraction.flight.seatNumber || ""}
              onChange={(v) => update({ flight: { ...extraction.flight!, seatNumber: v || null } })}
            />
            <Field
              label="Cabin Baggage"
              value={extraction.flight.cabinBaggage || ""}
              onChange={(v) => update({ flight: { ...extraction.flight!, cabinBaggage: v || null } })}
            />
            <Field
              label="Check-in Baggage"
              value={extraction.flight.baggageAllowance || ""}
              onChange={(v) => update({ flight: { ...extraction.flight!, baggageAllowance: v || null } })}
            />
          </div>
        </div>
      ) : null}

      <div className="mt-5">
        <div className="mb-3 flex items-center justify-between">
          <h4 className="text-sm font-semibold text-slate-800">
            Passengers ({extraction.passengers.length})
          </h4>
          <button
            className="btn-secondary"
            onClick={() =>
              onChange({
                ...extraction,
                passengers: [
                  ...extraction.passengers,
                  {
                    name: "",
                    age: null,
                    gender: null,
                    mobile: null,
                    email: null,
                    seatNumber: null,
                    coachNumber: null,
                    berthType: null,
                    bookingStatus: null,
                    currentStatus: null,
                    cateringOption: null,
                    passportNumber: null,
                    passengerType: null,
                    remarks: null,
                  },
                ],
              })
            }
          >
            Add passenger
          </button>
        </div>
        <div className="space-y-3">
          {extraction.passengers.map((p, index) => (
            <div key={index} className="rounded-xl border border-slate-200 p-4">
              <div className="grid gap-3 md:grid-cols-4">
                <Field label="Name" value={p.name || ""} onChange={(v) => updatePassenger(index, { name: v || null })} />
                <Field label="Age" value={p.age?.toString() || ""} onChange={(v) => updatePassenger(index, { age: v ? Number(v) : null })} />
                <Field label="Gender" value={p.gender || ""} onChange={(v) => updatePassenger(index, { gender: v || null })} />
                <Field label="Mobile" value={p.mobile || ""} onChange={(v) => updatePassenger(index, { mobile: v || null })} />
                <Field label="Coach" value={p.coachNumber || ""} onChange={(v) => updatePassenger(index, { coachNumber: v || null })} />
                <Field label="Seat" value={p.seatNumber || ""} onChange={(v) => updatePassenger(index, { seatNumber: v || null })} />
                <Field label="Berth" value={p.berthType || ""} onChange={(v) => updatePassenger(index, { berthType: v || null })} />
                <Field label="Status" value={p.currentStatus || p.bookingStatus || ""} onChange={(v) => updatePassenger(index, { currentStatus: v || null, bookingStatus: v || null })} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
