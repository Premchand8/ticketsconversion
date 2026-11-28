# PDF Format Analysis – Travel Ticket Samples

**Analysis date:** 2026-11-28 (updated with user-attached samples)  
**Sample folders:** `samples/`  
**Inspection tool:** PyMuPDF (offline analysis only; app will use PDF.js + Tesseract.js in-browser)

---

## Executive Summary

| Metric | Finding |
|--------|---------|
| User-attached PDFs | **8** |
| Valid travel tickets among attachments | **6** |
| Non-ticket documents | **2** (PMJ trademark e-register pages) |
| Prior IRCTC samples retained | **6** |
| Transport coverage | **Train + Bus + Flight** |
| Text-based vs scanned | **All travel tickets are text-based** |
| Distinct ticket format families | **5** |

### Coverage by transport

| Transport | Formats identified | Sample count |
|-----------|--------------------|--------------|
| Train | IRCTC ERS Official (iText) + IRCTC ERS Browser Print | 8 |
| Bus | Via.com corporate bus ticket + SeatSeller / IntrCity | 2 |
| Flight | Via.com flight booking (IndiGo + Air India Express) | 2 |

---

## Classification Matrix – User-Attached Files

| File | Transport | Platform / Operator | Format family | Valid ticket? |
|------|-----------|---------------------|---------------|---------------|
| `MANDE_SUDHEER_16-08.pdf` | **Bus** | Via.com → Sri Sanvi Tours and Travels | Bus – Via Corporate | Yes |
| `SHAIK_MEHABOOB_2378.1.pdf` | **Bus** | SeatSeller → IntrCity SmartBus (1356) | Bus – SeatSeller/IntrCity | Yes |
| `Rakshit_sir_17-08-2026.pdf` | **Flight** | Via.com → IndiGo `6E-6784` | Flight – Via.com | Yes |
| `Rakshit_sir_17-08.pdf` | **Flight** | Via.com → Air India Express `IX-1407` | Flight – Via.com | Yes |
| `POOJARI_MADHAN_17-08.pdf` | **Train** | IRCTC | IRCTC ERS Browser Print (**Waitlisted**) | Yes |
| `SHAIK_ABDUL_RASH_18-08.pdf` | **Train** | IRCTC | IRCTC ERS Browser Print (**3 passengers**) | Yes |
| `PMJ_JEWELS_-_3303310.pdf` | — | IP India e-register | Trademark certificate | **No** |
| `PMJ_JEWELS_-_Logo_Mark_-_Registered.pdf` | — | IP India e-register | Trademark certificate | **No** |

Classifier must reject/flag non-ticket PDFs (trademark / unrelated) rather than forcing a travel category.

---

## Format Family 1 – IRCTC ERS Official Download (iText)

**Samples:** `Ticket_46337766981.pdf`, `Ticket_4756207841.pdf`, `Ticket_4857891654.pdf`, `Ticket_49281823211.pdf`, `Ticket_4943375738.pdf`

### Markers
- Header: `Electronic Reservation Slip (ERS)-Normal User`
- Producer: `iText 2.1.7 by 1T3XT`
- Portrait Letter (`612×792`)

### Layout quirks
- Boarding station duplicated in text (`From` appears twice, then `To`)
- Status packed as `CNF/COACH/SEAT/BERTH`
- Optional catering column on Duronto-style tickets
- Page 3 often image-only ads

### Consistently available
PNR, train no/name, class, quota, from/to, journey date, dep/arr datetime, booking datetime, distance, passengers (name/age/gender/status), transaction ID, fare breakdown, invoice number

### Missing on ERS
Mobile, email, explicit payment status, chart status

---

## Format Family 2 – IRCTC ERS Browser Print (Chrome/Skia)

**Samples:** `train ticket athama.pdf`, `POOJARI_MADHAN_17-08.pdf`, `SHAIK_ABDUL_RASH_18-08.pdf`

### Markers
- Same ERS title
- Producer: `Skia/PDF …`
- Metadata title often = PNR
- Footer: `Print ERS Without Advertisements`
- Amounts as `₹ …`
- Text order unstable (passenger table often before journey header)

### New edge cases from attached samples

#### Waitlisted – `POOJARI_MADHAN_17-08.pdf`
| Field | Value |
|-------|-------|
| PNR | `6948201801` |
| Train | `17440` / `HUMSAFAR EXPRES` |
| Class | THIRD AC (`3A`) |
| From → To | SRIKAKULAM ROAD (`CHE`) → TIRUPATI (`TPTY`) |
| Journey | 17-Aug-2026 dep 15:00 → arr 08:10 18-Aug-2026 |
| Booking | 16-Aug-2026 11:42:18 |
| Status | Booking `WL/134`, Current `WL/32` |
| Ticket-level badge | `WL` |
| Fare | Ticket `1385.00` + fee `35.40` = Total **`1420.40`** (no insurance line) |
| Passengers | 1 — POOJARI MADHAN (39/M) |

**Rules:** Preserve `WL` status; do not invent coach/seat; parse `WL/<number>` separately from `CNF/...`; optional insurance line may be absent.

#### Multi-passenger (3) – `SHAIK_ABDUL_RASH_18-08.pdf`
| Field | Value |
|-------|-------|
| PNR | `4243061413` |
| Train | `12711` / `PINAKINI SF EXP` |
| Class | CHAIR CAR (`CC`) |
| From → To | VIJAYAWADA JN (`BZA`) → ONGOLE (`OGL`) |
| Journey | 18-Aug-2026, 06:10 → 08:13 |
| Total | **996.75** (960 + 35.40 + 1.35) |
| Passengers | **3** — SHAIK ABDUL RASH (50/M, CNF/C2/9/WINDOW SIDE); KOMMURI DHARANI (31/M, CNF/C2/7/NO CHOICE); ELLIPILLA SANJAY (31/M, CNF/C2/8/NO CHOICE) |

**Rules:** One booking + 3 passenger rows; total amount once; berth type may be `NO CHOICE` or `WINDOW SIDE`.

---

## Format Family 3 – Bus Via.com Corporate Ticket

**Sample:** `MANDE_SUDHEER_16-08.pdf`

### Markers
- Title: `Your Bus Ticket` / heading `Bus Ticket`
- URL: `corp.via.com`
- Labels: `Service By`, `Via Booking Reference`, `Supplier PNR`, `Coach Type`
- Chrome/Skia print

### Extracted fields

| Field | Value |
|-------|-------|
| Booking platform | Via.com |
| Bus operator | Sri Sanvi Tours and Travels |
| Service ID | `SST-001` |
| Coach / bus name | Sri Sanvi Tours and Travels |
| Bus type | `2+1, Sleeper, AC` |
| From → To | Guntur → Hyderabad |
| Journey date | Sun, 16 Aug 2026 |
| Seat | `U13` (UpperBerth) |
| Supplier PNR | `TS260816110622885025CSQE` |
| Ticket number | `109041` |
| Via booking reference | `FMNKB45A7FF8B` |
| Passenger | Mr. MANDE SUDHEER (31/M) |
| Insurance | 0.0 |
| Grand total | **₹2,060.00** |
| GST number (buyer) | `36AADCP2976L1ZX` (company GST — not passenger mobile) |
| Boarding | Lodge Center / Near Ambedkar Statue / **10:00 PM** / helpline `9985444065` |
| Dropping | Ameerpet / Near Big Bazar / **05:08 AM** / helpline `9985444065` |

### Available
Operator, service id, coach type, from/to, journey date, seat, supplier PNR, ticket no, Via booking ref, passenger name/age/gender, total, boarding/dropping point + times + operator contact

### Missing / weak
- Email blank on ticket footer (`Phone: , Email:` not useful)
- Explicit payment status
- Bus registration number
- Tracking URL
- Arrival date as labelled field (derive from drop time if next day)
- Base fare vs taxes split (only Grand Total)

### Extraction challenges
- Pickup/drop labels and values are in adjacent columns; landmark/address may duplicate
- Seat string may include trailing comma: `U13 (UpperBerth),`
- Company GST block must not be mistaken for passenger identity
- Multiple ID fields: Via Booking Reference ≠ Supplier PNR ≠ Ticket No — map carefully:
  - `bookingId` ← Via Booking Reference
  - `pnr` / booking reference ← Supplier PNR
  - `ticketNumber` ← Ticket No

### Recommended rules
```text
Service By\s*:\s*(.+)
From\s*:\s*(.+)\s*To\s*:\s*(.+)
Date of Journey\s*:\s*(.+)
Seat Nos?\.\s*:\s*([A-Z0-9]+)
Supplier PNR\s*:\s*(\S+)
Ticket No\s*:\s*(\S+)
Via Booking Reference\s*:\s*(\S+)
Coach Type\s*:\s*(.+)
Grand Total\s*:\s*Rs\.\s*([\d,]+\.?\d*)
Passenger table rows: index, name, age, gender, seat
Boarding/Drop blocks: capture time as HH:MM AM/PM + helpline phone
```

---

## Format Family 4 – Bus SeatSeller / IntrCity

**Sample:** `SHAIK_MEHABOOB_2378.1.pdf`

### Markers
- Header company name (agent): `PMJ GEMS AND JEWELLERS PRIVATE LIMITED`
- `TICKET NUMBER:` + `PNR:`
- `Operator` + `IntrCity SmartBus`
- URL: `seatseller.travel/printTicket`
- Title pattern: `Tirupati → Guntur ... on 16-Aug-2026`

### Extracted fields

| Field | Value |
|-------|-------|
| Booking platform | SeatSeller |
| Bus operator | IntrCity SmartBus (1356) |
| Ticket number | `9BK47C45` |
| PNR | `IC272307839138` |
| From → To | Tirupati → Guntur (Andhra Pradesh) |
| Departure | 09:40 PM, 16-Aug-2026 |
| Arrival | 05:40 AM, 17-Aug-2026 |
| Bus type | A/C Sleeper (2+1) |
| Reporting time | 09:25 PM |
| Departure time | 09:40 PM |
| Total fare | **₹2538.00** (inc taxes and fees) |
| Boarding | Tirupati - IntrCity Lounge (+ landmark/address/contact `02265338124`) |
| Dropping | Guntur RTC Bus Stand (+ landmark/address/contact) |
| Passengers | **2** — Meda Ramu seat `4UB` status BOOKED contact `8688014707`; SHAIK MEHABOOB seat `4UC` status BOOKED contact `8688014707` |

### Available
Ticket number, PNR, operator, from/to, dep/arr datetime, bus type, reporting time, total fare, boarding/dropping addresses + contact, multi-passenger name/seat/status/mobile

### Missing
- Email
- Explicit base fare / tax split
- Bus registration number
- Tracking URL
- Gender/age (not on this format)
- Separate booking date

### Extraction challenges
- Arrival text may wrap: `05:40 AM 17-Aug-2026, 17- Aug-2026`
- Operator code in parentheses `(1356)`
- Contact appears per passenger and again at boarding/dropping — prefer passenger Contact No for mobile
- Agent header is company name, not passenger
- Two passengers share one total fare

### Recommended rules
```text
TICKET NUMBER:\s*(\S+)
PNR:\s*(\S+)
Operator\n(.+)
Passenger Name\n(.+)\nSeat No\n(\S+)\nContact No\n(\d{10})\nStatus\n(\w+)  (repeat)
Bus Type\n(.+)
Reporting time\n(.+)
Departure Time\n(.+)
Total Fare\n₹?\s*([\d,]+\.?\d*)
Boarding Point Address / Dropping Point Address blocks
Datetime: (\d{1,2}:\d{2}\s*[AP]M),?\s*(\d{1,2}-[A-Za-z]{3}-\d{4})
```

---

## Format Family 5 – Flight Via.com Booking Details

**Samples:**  
- `Rakshit_sir_17-08-2026.pdf` — IndiGo  
- `Rakshit_sir_17-08.pdf` — Air India Express  

### Markers
- Title: `Booking Details`
- `Booking ID: FMNKA…`
- Airline name + flight number (`6E-6784`, `IX-1407`)
- Footer brand: `Via.com`
- Columns: Passport Details / PNR / FF No / E-Ticket / Insurance No. / Status

### Sample A – IndiGo (`Rakshit_sir_17-08-2026.pdf`)

| Field | Value |
|-------|-------|
| Booking ID | `FMNKA45A9BNZM` |
| Booking date | Aug 16, 2026 |
| Airline | IndiGo |
| Flight | `6E-6784` |
| Route | BLR Bangalore Terminal-1 → HYD Hyderabad |
| Departure | Mon 17 Aug 2026, 21:30 |
| Arrival | Mon 17 Aug 2026, 22:45 |
| Duration | 1h 15m / Non Stop |
| Passenger | Mr RAKSHIT KUMAR KANKARIYA (Adult) |
| Passport | `Z4969171`, May 21 2029, India |
| Airline PNR / E-ticket | `MB4LRJ` (same value in PNR and E-Ticket columns) |
| Status | Confirmed |
| Seat | `8C` |
| Base fare | 9,669 |
| Taxes | 2,145.7 |
| Payment fee | 212 |
| Addon | 353 |
| Discount | -372.9 |
| Total | **12,006.8** |
| Cabin baggage | Adult 7 kg |
| Check-in baggage | Adult 15 kg |
| Refundable | Yes (label present) |

### Sample B – Air India Express (`Rakshit_sir_17-08.pdf`)

| Field | Value |
|-------|-------|
| Booking ID | `FMNKA45A9B5ZU` |
| Booking date | Aug 16, 2026 |
| Airline | AirIndiaExpress |
| Flight | `IX-1407` |
| Route | HYD Hyderabad → BLR Bangalore Terminal-2 |
| Departure | Mon 17 Aug 2026, 11:15 |
| Arrival | Mon 17 Aug 2026, 12:45 |
| Duration | 1h 30m / Non Stop |
| Passenger | Mr RAKSHIT KUMAR KANKARIYA (Adult) |
| PNR / E-ticket | `D8RH9Q` |
| Status | Confirmed |
| Seat | `4C` |
| Base fare | 11,700 |
| Taxes | 2,652.7 |
| Payment fee | 278 |
| Addon | 1,105 |
| Total | **15,735.7** |
| Cabin baggage | Adult 7 kg |
| Check-in baggage | **Not listed** on this ticket |
| Refundable | Yes |

### Available
Booking ID, booking date, airline, flight number, airports + city, terminal (when present), dep/arr datetime, passenger name, adult/child, passport (when present), airline PNR, e-ticket no, status, seat, fare breakdown, cabin baggage; check-in baggage when printed

### Missing / weak
- Mobile / email (footer Phone/Email empty)
- Gate number
- Check-in status
- Explicit payment status (beyond Confirmed booking status)
- FF number (shown as `-`)
- Insurance number (shown as `-`)
- Check-in baggage may be absent (Air India Express sample)

### Extraction challenges
- Passenger surname may wrap onto next line (`KANKARIYA` under given names)
- PNR and E-Ticket often identical on Via tickets — store both fields, allow same value
- Do **not** confuse Via `Booking ID` with airline `PNR`
- Airport blocks use `IATA City` then city/terminal/datetime on following lines
- Currency glyph may extract as private-use character; parse numeric amounts after fare labels
- Passport field concatenates number, expiry, country with commas/newlines
- Payment line order is not stable (Base Fare position varies between the two PDFs)

### Recommended rules
```text
Booking ID:\s*(\S+)
Booking Date:\s*(.+)
Airline line near flight: (IndiGo|AirIndiaExpress|Air India|Akasa|…)\n([A-Z0-9]+-\d+)
Airports: \b([A-Z]{3})\s+([A-Za-z .]+) with nearby Terminal-(\d) and Mon|Tue|… datetime
Passenger block: Mr|Ms|Mrs … + Adult|Child|Infant
PNR / E-Ticket tokens: [A-Z0-9]{5,8} in passenger detail row (ignore `-`)
Seat under Add-ons: passenger name then seat like \b([0-9]{1,2}[A-F])\b
Total Fare\n([\d,]+\.?\d*)
Cabin/Check-in Baggage: Adult:(\d+)\s*kg
Status: Confirmed|Cancelled|…
```

---

## Non-Ticket Documents (Ignore for Extraction)

| File | Content |
|------|---------|
| `PMJ_JEWELS_-_3303310.pdf` | IP India trademark e-register – TM App `3303310`, Class 14 |
| `PMJ_JEWELS_-_Logo_Mark_-_Registered.pdf` | IP India trademark e-register – TM App `3303261`, Class 9 |

**Rule:** If text contains `E-Register`, `TM Application No.`, `ipindiaonline.gov.in` → classify as `unsupported` / `not_a_ticket`, show clear UI error, do not create a booking.

---

## Cross-Format Field Consistency

### Usually available across travel tickets
- Transport type (after classification)
- Booking platform
- Passenger name(s)
- From / To
- Journey date
- Total amount
- Booking reference of some kind (PNR / booking ID / ticket no)
- Booking status (CNF/WL/BOOKED/Confirmed)

### Platform-specific ID mapping

| Format | Primary booking key | Secondary IDs |
|--------|---------------------|---------------|
| IRCTC | PNR (10-digit) | Transaction ID, Invoice PS… |
| Via Bus | Via Booking Reference | Supplier PNR, Ticket No |
| SeatSeller Bus | Ticket Number + PNR | — |
| Via Flight | Via Booking ID | Airline PNR / E-Ticket |

### Commonly missing (leave null)
- Email (almost never on these samples)
- Mobile (only SeatSeller bus reliably; Via bus has operator helpline only)
- Payment status distinct from booking status
- Gate / chart status / tracking URL / bus reg. no.

---

## Multi-Passenger Confirmed Samples

| File | Passengers | Shared total |
|------|------------|--------------|
| `Ticket_46337766981.pdf` | 2 | 788.60 |
| `Ticket_49281823211.pdf` | 2 | 2601.30 |
| `SHAIK_ABDUL_RASH_18-08.pdf` | **3** | 996.75 |
| `SHAIK_MEHABOOB_2378.1.pdf` | **2** | 2538.00 |

Expense engine must always sum **booking-level** totals.

---

## Recommended Classifier Logic

```text
1. If TM Application / E-Register / ipindiaonline → not_a_ticket
2. If Electronic Reservation Slip / Train No./Name / IRCTC → train / irctc_ers
3. If Bus Ticket + (Via Booking Reference|corp.via.com) → bus / via_bus
4. If TICKET NUMBER + Operator + (SeatSeller|IntrCity|Boarding Point Address) → bus / seatseller
5. If Booking ID + (IndiGo|AirIndia|Flight 1|Cabin Baggage) + Via.com → flight / via_flight
6. Else generic heuristics (redBus, airline codes, etc.) → unknown → manual classify
```

---

## Modular Extraction Plan (Updated)

```text
src/lib/extraction/
  pdfReader.ts
  ocrProcessor.ts
  ticketClassifier.ts
  trainExtractor.ts      # IRCTC Family A + B (CNF / RAC / WL)
  busExtractor.ts        # viaBus + seatSeller (+ generic bus fallback)
  flightExtractor.ts     # viaFlight (+ generic airline fallback)
  commonExtractor.ts     # amounts, dates, phones, IATA, station codes
  validation.ts
```

### Per-format rule modules (inside extractors)
- `parseIrctcErs(text)`
- `parseViaBus(text)`
- `parseSeatSellerBus(text)`
- `parseViaFlight(text)`
- `parseGeneric*(text)` fallbacks

### Validation highlights from real samples
- Do not treat waitlist (`WL/32`) as confirmed seat
- Do not swap Via Booking ID with airline PNR
- Do not use company GST name as passenger name
- Overnight bus/train: keep distinct departure and arrival dates
- Missing check-in baggage / insurance / email → blank, not invented

---

## OCR Status

All current **travel** samples have selectable text → OCR not required for baseline testing.  
Keep OCR path for future scanned uploads (density threshold).

---

## Sample Set Used for Implementation Testing

### Implement & test now
1. Train IRCTC official + browser print (incl. WL + 3-passenger)
2. Bus Via.com
3. Bus SeatSeller/IntrCity
4. Flight Via.com IndiGo
5. Flight Via.com Air India Express
6. Non-ticket rejection (PMJ trademark PDFs)

### Still desirable later (not blocking Phase 2)
- RedBus native PDF
- Akasa / Air India mainline / international itinerary
- Cancelled ticket
- RAC train status
- True scanned image PDF

---

## Phase Gate

| Item | Status |
|------|--------|
| Inspect attached samples | **Done** |
| Identify train / bus / flight formats | **Done** |
| Document fields, gaps, rules | **Done** (this file) |
| Non-ticket handling defined | **Done** |

**Ready for Phase 2:** data model + Next.js scaffold + extraction engine wired to these formats.

Say the word and implementation starts.
