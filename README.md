# ISO Recon Mapping Panel — React v2

This is a local experimental React presentation/application layer. The original GitHub repository is not modified by this build.

## Run

```bash
npm install
npm run dev
```

## Architecture

- One `index.html`.
- One React entry point.
- Reusable transaction/accordion components.
- One page state persisted in `localStorage` under `iso-recon-current-page`.
- Single final Validate and Generate action for the whole transaction set.
- Remove transaction action.
- Strict UI + validation-layer field validation.
- Existing 0200 single-transaction generator retained as the legacy-compatible path.
- Senior CTF sample is used as a reference fixture for the new transaction-type/block architecture.

## Important transaction-type note

The senior sample contains 0100→0110, 0220→0230, and 0400→0410 examples. The Visa mapping cross-reference permits 0400/0420 reversal request message types. This build exposes 0420→0430 as the requested UI type while using the 0400 sample block as the structural reference. Confirm 0420/0430 against your operational ISO profile before production use.


## 0420 purchase-reversal working model

- The existing 0200 legacy generator path is intentionally unchanged.
- 0420 uses the proven recent 2026-05-19 reversal CTF fixture as its structural record-family reference.
- A 0420 must select an original 0100, 0200, or 0220 transaction; the relationship is explicit in the transaction state.
- From the selected original, the 0420 form copies only fields used as original/shared transaction data: PAN, RRN, Transaction Identifier/TraceId, Merchant Type, Acquirer ID, and Approval Code when present. DE90 source fields are populated from the selected original.
- 0420 STAN, transaction date/time, and amount are new reversal values and remain user-entered.
- V22260 amount positions are patched from the 0420 amount only; existing 0200 behavior is not modified.
- All generated records are validated to exactly 130 characters.


## Proven 0100 → 0110 → 0220 → 0230 completion model

- The 2026 matched CTF `VR_Sumedh_1709_01a.ctf` is used as the source-of-truth fixture for the proven 0100/0220 detail-record shape.
- 0100 generates `V22200 + V22210 + V22220 + V22261`. 0220 generates the same four-record family; no `V22225` is added on this proven path.
- The original 0100 selector on a 0220 is optional. A 0220 can be generated standalone without any 0100 transaction present in the portal.
- If an original 0100 is selected, it is an optional prepopulation source for PAN, transaction date/time, Transaction Identifier/TraceId, RRN, STAN, amount, merchant type, and acquiring institution ID. These values remain editable after they are copied.
- Approval Code / DE38 is never required on the 0100 source and is not copied from it. The user can enter the 0110/database-derived approval code manually in the 0220. If omitted, generation still proceeds.
- For a linked 0220, the final editable 0220 values are authoritative: the user-entered transaction timestamp, amount, STAN, TraceId, RRN, PAN, merchant type, acquirer ID, and optional approval code are written to the generated record. POS condition code `06` remains part of the proven 0220 record shape.
- The VSS file header uses the file run date rather than the transaction date.
- The generated detail records are validated at 130 characters. The supplied matched file has a trailer count of 9 despite containing 8 detail records; the current workflow's count-consistency check is commented out, while the VSS mapping states that V22900 total record count equals detail record count. The application therefore emits the standards-based detail count.
- The private internal workflow-logic source supplied for analysis is not bundled into this application artifact.
