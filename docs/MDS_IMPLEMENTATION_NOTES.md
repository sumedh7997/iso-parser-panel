# Mastercard MDS TXT Generator — implementation notes

## Implemented

- Enabled the existing Mastercard navigation item and added a separate Mastercard MDS page. The VISA parser modules and VISA page are not modified.
- Added a network-specific serializer at `src/services/mastercard/mdsEngine.js`; it does not import or use the VISA amount encoder or VISA record patcher.
- Added a shared local date/time parser at `src/utils/dateTime.js`. The MDS serializer uses it; the existing VISA serializer remains unchanged to protect current VISA output.
- Preserved the existing transaction workflow concepts: multiple transactions, the four existing message types (0100, 0200, 0220, 0420), selecting an original transaction for 0220/0420, input prefill, validation, generated text preview, copy, and download.
- Generates FHDR, SHDR, one FREC per transaction, STRL, and FTRL in the same order as the supplied sample. Every emitted record is checked to be exactly 250 characters and records are joined with CRLF.
- Mapped documented positions for FHDR settlement date; SHDR country code; FREC date/time, PAN length/PAN, processing code (sample template value), STAN, MCC, POS entry mode, RRN, acquirer ID, response code, approval code, country code, local amount/type, settlement amount/type; and STRL debit total/count.
- Country code selector supports `840` (USA, as shown in the sample) and `702` (Singapore, as clarified for this project). The selected code is written to both SHDR and FREC.
- Amounts are encoded as unsigned minor-unit digits, zero-padded to 12 characters for FREC. VISA's final-digit/sign encoding is not used.
- 0420 reversals are marked `C` in both documented FREC transaction-type indicators. Other transaction types are marked `D`. STRL debit total/count excludes 0420 records.
- Added a standalone verification script: `npm run test:mds`.

## Assumptions and items to confirm against a real MDS match

- FHDR settlement date is taken from the first transaction's date because the definition describes FHDR settlement date but the form has no separate settlement-date input, and the supplied sample's header date matches its FREC date.
- Processor ID (`9000000037`), other unmapped FREC/STRL fields, and FTRL are preserved from the supplied sample template. The definition does not provide mapping rules for those fields, so the generator does not invent them.
- POS Entry Mode is set to `90`, matching the definition's DE22 value and sample. Response code is set to `00`, matching the definition's usual value. Processing code is preserved as `000000`, as described in the definition.
- The sample definition labels SHDR's field “Settlement Currency” but describes it as a country code; the implementation follows the clarified project rule that this is a country code, not a currency code.
- The generator uses the transaction date/time entered in the form as the local date/time supplied by the user; no timezone conversion is applied.
- The supplied sample is a candidate reference, not evidence of a confirmed match against production-like R01/R05 reports. Validate generated output against a known transaction/clearing result before relying on unmapped template fields.

## Verification

Run `npm run test:mds` from the project root. It checks 250-character records, date/amount positions, both supported country codes, debit/reversal indicators, debit totals/count, and validation failures.
