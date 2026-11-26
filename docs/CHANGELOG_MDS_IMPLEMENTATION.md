# MDS implementation update

## MDS form and mapping changes
- Replaced the misleading Trace ID input with Network Reference Number (ISO DE63.3), mapped to FREC positions 5–13 and the MDS switch serial fields.
- Kept RRN mapped to DE37 / FREC 71–82 and Acquirer Institution ID mapped to DE32 / FREC 83–92 (right-justified with leading spaces).
- Added optional Processing Code (DE3, FREC 52–57; defaults to 000000), POS Entry Mode (DE22, FREC 68–70; defaults to 902), and Currency Code (DE49, FREC 125–127 and SHDR 12–14; defaults to 840).
- Approval Code (DE38) is now mandatory for every MDS message type and maps to FREC 119–124.
- Transaction date/time is sourced from the entered local transaction date/time and formatted to FREC 19–30 (MMDDYY + HHMMSS).
- FHDR settlement date is generated automatically from the machine's current local date in MMDDYY format at positions 5–10.
- Added transaction accordion notes for the DE22 default and settlement amount override positions (FREC 176–187).
- Added ISO DE, FREC/SHDR positions, and CoreAuth column descriptions to the form fields.
- MDS generation validates all records as exactly 250 characters and requires a single currency per file because SHDR contains one currency field.

## Visa record-length guard
- The legacy Visa serializer now checks every emitted non-empty record and blocks output if any record is not exactly 130 characters.

## Verification
- `npm run test:mds` passes.
- A production Vite build could not be verified in this execution environment because the supplied `node_modules` archive lacks the Linux Rolldown native binding. Reinstall dependencies on the target build environment (`npm ci`) before running `npm run build`.

## Currency template correction
- Overwrites all three mapped currency slots in each FREC (positions 125–127, 164–166, and 200–202) with the selected currency, defaulting to 840 when omitted.
- Added regression assertions for all three FREC currency positions.
- Settlement amount is generated from the transaction amount rather than relying on the sample amount in the FREC template.


### STRL template correction
- Replaced the STRL template's stale currency value with the selected currency, defaulting to `840` when omitted.
- Replaced the STRL template's stale amount with the current batch debit total in the corresponding fixed-width amount field.
- Added regression coverage for an omitted currency code and a `15.10` transaction, including FREC local/settlement amounts and STRL total/amount fields.

### Preserve STRL baseline segment
- Stopped mapping the transaction/debit amount into STRL positions 164–177.
- Restored that 14-character segment to the baseline sample value (`00000000001750`) and added a regression assertion so transaction amount changes do not overwrite it.
- STRL debit total/count remain mapped in positions 27–40 and 41–48; the STRL currency field at positions 147–149 still uses the selected currency and defaults to `840`.
