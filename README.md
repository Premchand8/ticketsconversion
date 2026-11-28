# TicketConvert — Travel Ticket PDF to Excel

Browser-only travel ticket manager for Train (IRCTC), Bus (Via.com / SeatSeller) and Flight (Via.com) PDFs.

## Privacy

- No backend server
- No external AI APIs
- PDF processing with PDF.js (+ Tesseract.js OCR when needed)
- Excel generation with ExcelJS
- Persistence in IndexedDB

## Quick start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Features

- Multi PDF upload + drag/drop
- Automatic transport classification with manual override
- Extraction review before save
- Multi-passenger bookings
- Duplicate detection warnings
- Dashboard, bookings, passengers, expenses
- 6-sheet Excel export
- Backup / restore JSON

## Sample PDFs

Place tickets in `samples/`. Format notes live in `PDF_FORMAT_ANALYSIS.md`.

## Extraction tests

```bash
npm run test:extract
```

Writes `EXTRACTION_TEST_REPORT.md`.
