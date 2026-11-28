# Extraction Test Report

Generated: 2026-11-28T07:12:08.914Z

Tests run against locally extracted PDF text (samples/_extracted).
This validates classifier + format extractors. Browser PDF.js/OCR paths are exercised in the app UI.

## MANDE_SUDHEER_16-08.txt

- Result: **PASS**
- Detected: bus / Via.com / via_bus
- PNR/Ref: TS260816110622885025CSQE
- Route: Guntur → Hyderabad
- Journey: 2026-08-16 22:00
- Total: 2060
- Passengers (1): MANDE SUDHEER
- Missing fields: none

| Check | OK | Detail |
|---|---|---|
| transport | yes | bus (expected bus) |
| platform | yes | Via.com |
| passenger count | yes | 1 |
| total amount | yes | 2060 |
| from | yes | Guntur |
| to | yes | Hyderabad |

## PMJ_JEWELS_-_3303310.txt

- Result: **PASS**
- Detected: unknown / Unknown / not_a_ticket
- PNR/Ref: —
- Route: — → —
- Journey: — 
- Total: —
- Passengers (0): —
- Missing fields: none

| Check | OK | Detail |
|---|---|---|
| not a ticket | yes | isTicket=false; Detected IP India trademark / e-register document |

## PMJ_JEWELS_-_Logo_Mark_-_Registered.txt

- Result: **PASS**
- Detected: unknown / Unknown / not_a_ticket
- PNR/Ref: —
- Route: — → —
- Journey: — 
- Total: —
- Passengers (0): —
- Missing fields: none

| Check | OK | Detail |
|---|---|---|
| not a ticket | yes | isTicket=false; Detected IP India trademark / e-register document |

## POOJARI_MADHAN_17-08.txt

- Result: **PASS**
- Detected: train / IRCTC / irctc_ers_browser
- PNR/Ref: 6948201801
- Route: SRIKAKULAM ROAD (CHE) → TIRUPATI (TPTY)
- Journey: 2026-08-17 15:00
- Total: 1420.4
- Passengers (1): POOJARI MADHAN
- Missing fields: none

| Check | OK | Detail |
|---|---|---|
| transport | yes | train (expected train) |
| platform | yes | IRCTC |
| pnr | yes | 6948201801 |
| passenger count | yes | 1 |
| total amount | yes | 1420.4 |
| status | yes | Waitlisted |

## Rakshit_sir_17-08-2026.txt

- Result: **PASS**
- Detected: flight / Via.com / via_flight
- PNR/Ref: MB4LRJ
- Route: BLR Bangalore → HYD Hyderabad
- Journey: 2026-08-17 21:30
- Total: 12006.8
- Passengers (1): Mr RAKSHIT KUMAR KANKARIYA
- Missing fields: none

| Check | OK | Detail |
|---|---|---|
| transport | yes | flight (expected flight) |
| platform | yes | Via.com |
| passenger count | yes | 1 |
| total amount | yes | 12006.8 |
| from | yes | BLR Bangalore |
| to | yes | HYD Hyderabad |

## Rakshit_sir_17-08.txt

- Result: **PASS**
- Detected: flight / Via.com / via_flight
- PNR/Ref: D8RH9Q
- Route: HYD Hyderabad → BLR Bangalore
- Journey: 2026-08-17 11:15
- Total: 15735.7
- Passengers (1): Mr RAKSHIT KUMAR KANKARIYA
- Missing fields: none

| Check | OK | Detail |
|---|---|---|
| transport | yes | flight (expected flight) |
| platform | yes | Via.com |
| passenger count | yes | 1 |
| total amount | yes | 15735.7 |
| from | yes | HYD Hyderabad |
| to | yes | BLR Bangalore |

## SHAIK_ABDUL_RASH_18-08.txt

- Result: **PASS**
- Detected: train / IRCTC / irctc_ers_browser
- PNR/Ref: 4243061413
- Route: VIJAYAWADA JN (BZA) → ONGOLE (OGL)
- Journey: 2026-08-18 06:10
- Total: 996.75
- Passengers (3): SHAIK ABDUL RASH, KOMMURI DHARANI, ELLIPILLA SANJAY
- Missing fields: none

| Check | OK | Detail |
|---|---|---|
| transport | yes | train (expected train) |
| platform | yes | IRCTC |
| pnr | yes | 4243061413 |
| passenger count | yes | 3 |
| total amount | yes | 996.75 |

## SHAIK_MEHABOOB_2378.1.txt

- Result: **PASS**
- Detected: bus / SeatSeller / seatseller_bus
- PNR/Ref: IC272307839138
- Route: Tirupati → Guntur
- Journey: 2026-08-16 21:40
- Total: 2538
- Passengers (2): Meda Ramu, SHAIK MEHABOOB
- Missing fields: none

| Check | OK | Detail |
|---|---|---|
| transport | yes | bus (expected bus) |
| platform | yes | SeatSeller |
| passenger count | yes | 2 |
| total amount | yes | 2538 |
| from | yes | Tirupati |
| to | yes | Guntur |

## Ticket_46337766981.txt

- Result: **PASS**
- Detected: train / IRCTC / irctc_ers_official
- PNR/Ref: 4633776698
- Route: KACHEGUDA (KCG) → KSR BENGALURU (SBC)
- Journey: 2025-08-13 19:05
- Total: 788.6
- Passengers (2): MADDELA PREMCHAN, MADDELA SAMATHA
- Missing fields: none

| Check | OK | Detail |
|---|---|---|
| transport | yes | train (expected train) |
| platform | yes | IRCTC |
| pnr | yes | 4633776698 |
| passenger count | yes | 2 |
| total amount | yes | 788.6 |
| from | yes | KACHEGUDA (KCG) |
| to | yes | KSR BENGALURU (SBC) |

## Ticket_4756207841.txt

- Result: **PASS**
- Detected: train / IRCTC / irctc_ers_official
- PNR/Ref: 4756207841
- Route: CHARLAPALLI (CHZ) → ODELA (OEA)
- Journey: 2026-04-11 08:30
- Total: 122.25
- Passengers (1): PONNAM KOMRAMMA
- Missing fields: none

| Check | OK | Detail |
|---|---|---|
| transport | yes | train (expected train) |
| platform | yes | IRCTC |
| pnr | yes | 4756207841 |
| passenger count | yes | 1 |
| total amount | yes | 122.25 |
| from | yes | CHARLAPALLI (CHZ) |
| to | yes | ODELA (OEA) |

## Ticket_4857891654.txt

- Result: **PASS**
- Detected: train / IRCTC / irctc_ers_official
- PNR/Ref: 4857891654
- Route: CHARLAPALLI (CHZ) → MANCHIRYAL (MCI)
- Journey: 2026-05-13 05:30
- Total: 122.25
- Passengers (1): PONNAM KOMRAMMA
- Missing fields: none

| Check | OK | Detail |
|---|---|---|
| transport | yes | train (expected train) |
| platform | yes | IRCTC |
| pnr | yes | 4857891654 |
| passenger count | yes | 1 |
| total amount | yes | 122.25 |

## Ticket_49281823211.txt

- Result: **PASS**
- Detected: train / IRCTC / irctc_ers_official
- PNR/Ref: 4928182321
- Route: YESVANTPUR JN (YPR) → SECUNDERABAD JN (SC)
- Journey: 2025-08-16 23:40
- Total: 2601.3
- Passengers (2): MADDELA SAMATHA, MADDELA PREMCHAN
- Missing fields: none

| Check | OK | Detail |
|---|---|---|
| transport | yes | train (expected train) |
| platform | yes | IRCTC |
| pnr | yes | 4928182321 |
| passenger count | yes | 2 |
| total amount | yes | 2601.3 |

## Ticket_4943375738.txt

- Result: **PASS**
- Detected: train / IRCTC / irctc_ers_official
- PNR/Ref: 4943375738
- Route: ODELA (OEA) → CHARLAPALLI (CHZ)
- Journey: 2026-04-11 16:20
- Total: 122.25
- Passengers (1): PONNAM KOMRAMMA
- Missing fields: none

| Check | OK | Detail |
|---|---|---|
| transport | yes | train (expected train) |
| platform | yes | IRCTC |
| pnr | yes | 4943375738 |
| passenger count | yes | 1 |
| total amount | yes | 122.25 |

## train ticket athama.txt

- Result: **PASS**
- Detected: train / IRCTC / irctc_ers_browser
- PNR/Ref: 4537288060
- Route: CHARLAPALLI (CHZ) → MANCHIRYAL (MCI)
- Journey: 2025-09-11 05:25
- Total: 117.25
- Passengers (1): PADMA
- Missing fields: none

| Check | OK | Detail |
|---|---|---|
| transport | yes | train (expected train) |
| platform | yes | IRCTC |
| pnr | yes | 4537288060 |
| passenger count | yes | 1 |
| total amount | yes | 117.25 |

## Summary

- Passed: 14
- Failed: 0
- Total: 14

### Notes

- 100% accuracy is not claimed for untested operator formats.
- Manual review screen remains mandatory before Confirm & Save.
- Non-ticket PMJ trademark PDFs are expected to be rejected.