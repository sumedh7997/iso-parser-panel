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
