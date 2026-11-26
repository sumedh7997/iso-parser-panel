import { parseIsoLocalDateTime } from '../../utils/dateTime.js';

const sampleRecords = {"FHDR":"FHDR0807269000000037250MVERSION 12                                                                                                                                                                                                                        ","SHDR":"SHDR002    8402I                                                                                                                                                                                                                                          ","FREC":"FREC000000000I2202080726123030165434648604294141   000000140303554190 100079199701 999999999Term0009  00MD0290        6947058402000000000000D000000000000D00000000D840200000000000000000000D0000000000D84020000000000D4NNX 000000000000            000000 ","STRL":"STRL002    8402I          0000000000000000000001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000008402000000000000D00000000001750D00000000000000000000000000000000000000000000                            ","FTRL":"FTRL900000003700000000005                                                                                                                                                                                                                                 "};

const RECORD_LENGTH = 250;
const positions = {
  FHDR: { settlementDate: [5, 10], processorId: [11, 20] },
  SHDR: { countryCode: [12, 14] },
  FREC: {
    switchSerial: [5, 13], transactionDate: [19, 24], transactionTime: [25, 30], panLength: [31, 32],
    pan: [33, 51], processingCode: [52, 57], stan: [58, 63], mcc: [64, 67],
    posEntryMode: [68, 70], rrn: [71, 82], acquirerId: [83, 92],
    responseCode: [103, 104], approvalCode: [119, 124], countryCode: [125, 127], secondaryCurrencyCode: [164, 166], tertiaryCurrencyCode: [200, 202],
    localAmount: [129, 140], localIndicator: [141, 141],
    settlementAmount: [176, 187], settlementIndicator: [188, 188], trailingAmount: [220, 231]
  },
  STRL: { debitAmount: [27, 40], debitCount: [41, 48], currencyCode: [147, 149] }
};

function patch(line, start, end, value, align = 'left') {
  const width = end - start + 1;
  const text = String(value ?? '');
  if (text.length > width) throw new Error(`MDS field positions ${start}-${end} allow ${width} characters; received ${text.length}.`);
  const padded = align === 'right' ? text.padStart(width, ' ') : text.padEnd(width, ' ');
  return line.slice(0, start - 1) + padded + line.slice(end);
}
function patchZero(line, start, end, value) {
  const width = end - start + 1;
  const text = String(value ?? '');
  if (text.length > width) throw new Error(`MDS field positions ${start}-${end} allow ${width} characters; received ${text.length}.`);
  return patch(line, start, end, text.padStart(width, '0'));
}
function parseDateTime(value) {
  const parts = parseIsoLocalDateTime(value);
  return { date: parts.mmddyy, time: parts.hhmmss };
}

function amountToMinorUnits(raw) {
  const text = String(raw ?? '').trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(text)) throw new Error('Amount must be a non-negative number with up to two decimal places.');
  const [whole, fraction = ''] = text.split('.');
  const digits = `${whole}${fraction.padEnd(2, '0')}`.replace(/^0+(?=\d)/, '') || '0';
  if (digits.length > 12) throw new Error('Amount exceeds the 12-digit MDS detail amount field.');
  return digits;
}
function fixedAmount(raw, width = 12) { return amountToMinorUnits(raw).padStart(width, '0'); }
function validateTransaction(t) {
  const errors = {};
  const check = (key, condition, message) => { if (!condition) errors[key] = message; };
  check('pan', /^\d{12,19}$/.test(String(t.pan || '')), 'Card number must contain 12–19 digits.');
  try { parseDateTime(t.tranTime); } catch (e) { errors.tranTime = e.message; }
  check('rrn', /^\d{12}$/.test(String(t.rrn || '')), 'RRN must contain exactly 12 digits.');
  check('stan', /^\d{1,6}$/.test(String(t.stan || '')), 'STAN must contain 1–6 digits.');
  check('networkReference', /^\d{9}$/.test(String(t.networkReference || '')), 'Network reference number (DE63.3) must contain exactly 9 digits.');
  check('amount', /^\d+(?:\.\d{1,2})?$/.test(String(t.amount || '')), 'Amount must be a non-negative number with up to two decimal places.');
  if (t.amount) { try { amountToMinorUnits(t.amount); } catch (e) { errors.amount = e.message; } }
  if (t.merchantType && !/^\d{4}$/.test(String(t.merchantType))) errors.merchantType = 'Merchant Category Code must contain exactly 4 digits when provided.';
  if (t.acquirerId && !/^\d{1,10}$/.test(String(t.acquirerId))) errors.acquirerId = 'Acquirer ID must contain 1–10 digits when provided.';
  check('approvalCode', /^[a-zA-Z0-9]{1,6}$/.test(String(t.approvalCode || '')), 'Approval code (DE38) is required for every MDS transaction and must contain 1–6 letters or digits.');
  if (t.processingCode && !/^\d{1,6}$/.test(String(t.processingCode))) errors.processingCode = 'Processing code (DE3) must contain up to 6 digits.';
  if (t.posEntryMode && !/^\d{3}$/.test(String(t.posEntryMode))) errors.posEntryMode = 'POS entry mode (DE22) must contain exactly 3 digits.';
  if (t.currencyCode && !/^\d{3}$/.test(String(t.currencyCode))) errors.currencyCode = 'Currency code must contain exactly 3 digits.';
  if (t.messageType === '0420') {
    check('originalTransactionId', Boolean(t.originalTransactionId), 'Select the original transaction for a 0420 reversal.');
    check('originalMessageType', ['0100','0200','0220'].includes(t.originalMessageType), 'Select a valid original message type.');
    check('originalSTAN', /^\d{1,6}$/.test(String(t.originalSTAN || '')), 'Original STAN must contain 1–6 digits.');
    try { parseDateTime(t.originalTranTime); } catch { errors.originalTranTime = 'Enter the original transaction date and time.'; }
    check('originalAcquirerId', /^\d{1,10}$/.test(String(t.originalAcquirerId || '')), 'Original acquirer ID must contain 1–10 digits.');
  }
  return errors;
}

function createDetail(transaction, countryCode = '840') {
  const { date, time } = parseDateTime(transaction.tranTime);
  const pan = String(transaction.pan).trim();
  const amount = fixedAmount(transaction.amount);
  const isReversal = transaction.messageType === '0420';
  let line = sampleRecords.FREC;
  line = patch(line, ...positions.FREC.switchSerial, transaction.networkReference);
  line = patch(line, ...positions.FREC.transactionDate, date);
  line = patch(line, ...positions.FREC.transactionTime, time);
  line = patchZero(line, ...positions.FREC.panLength, pan.length);
  line = patch(line, ...positions.FREC.pan, pan);
  line = patchZero(line, ...positions.FREC.stan, transaction.stan);
  line = patch(line, ...positions.FREC.mcc, transaction.merchantType);
  line = patch(line, ...positions.FREC.posEntryMode, transaction.posEntryMode || '902');
  line = patch(line, ...positions.FREC.rrn, transaction.rrn);
  line = patch(line, ...positions.FREC.acquirerId, transaction.acquirerId, 'right');
  line = patch(line, ...positions.FREC.responseCode, '00');
  line = patch(line, ...positions.FREC.approvalCode, String(transaction.approvalCode || '').slice(0, 6));
  const currency = String(transaction.currencyCode || countryCode || '840');
  line = patch(line, ...positions.FREC.countryCode, currency);
  // The baseline FREC template repeats the currency in additional mapped currency slots.
  line = patch(line, ...positions.FREC.secondaryCurrencyCode, currency);
  line = patch(line, ...positions.FREC.tertiaryCurrencyCode, currency);
  line = patch(line, ...positions.FREC.localAmount, amount);
  line = patch(line, ...positions.FREC.localIndicator, isReversal ? 'C' : 'D');
  line = patch(line, ...positions.FREC.settlementAmount, amount);
  line = patch(line, ...positions.FREC.settlementIndicator, isReversal ? 'C' : 'D');
  // Keep the additional FREC amount field synchronized with the transaction amount.
  line = patch(line, ...positions.FREC.trailingAmount, amount);
  // Mastercard reversal MTI 0420 is represented as EREC; retain the existing detail-field mapping.
  if (isReversal) line = patch(line, 1, 4, 'EREC');
  if (line.length !== RECORD_LENGTH) throw new Error(`Generated MDS ${isReversal ? 'EREC' : 'FREC'} is ${line.length} characters; expected ${RECORD_LENGTH}.`);
  return line;
}

export function generateMdsRecon(transactions, options = {}) {
  if (!Array.isArray(transactions) || !transactions.length) throw new Error('Add at least one transaction before generating the MDS file.');
  const errors = transactions.map((t) => ({ id: t.id, errors: validateTransaction(t) }));
  const firstInvalid = errors.find((x) => Object.keys(x.errors).length);
  if (firstInvalid) throw new Error(`Transaction ${transactions.find(t => t.id === firstInvalid.id)?.number || ''} has invalid fields: ${Object.values(firstInvalid.errors).join(' ')}`);
  const countryCode = String(options.countryCode || '840');
  if (!/^[0-9]{3}$/.test(countryCode)) throw new Error('Currency code must be exactly 3 digits.');
  const batchCurrencies = new Set(transactions.map(t => String(t.currencyCode || countryCode)));
  if (batchCurrencies.size > 1) throw new Error('All transactions in one MDS file must use the same currency because SHDR contains a single currency value.');
  const dates = transactions.map(t => parseDateTime(t.tranTime));
  const now = new Date();
  const headerDate = `${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}${String(now.getFullYear()).slice(-2)}`;
  let fhdr = patch(sampleRecords.FHDR, ...positions.FHDR.settlementDate, headerDate);
  const headerCurrency = transactions[0].currencyCode || countryCode;
  let shdr = patch(sampleRecords.SHDR, ...positions.SHDR.countryCode, headerCurrency);
  const details = transactions.map(t => createDetail(t, countryCode));
  const debitTransactions = transactions.filter(t => t.messageType !== '0420');
  const debitMinorUnits = debitTransactions.reduce((sum, t) => sum + BigInt(amountToMinorUnits(t.amount)), 0n).toString();
  if (debitMinorUnits.length > 14) throw new Error('Total debit amount exceeds the 14-digit MDS trailer field.');
  let strl = sampleRecords.STRL;
  // Replace the template's sample amount wherever the baseline uses the transaction/debit total field.
  strl = patchZero(strl, ...positions.STRL.debitAmount, debitMinorUnits);
  strl = patchZero(strl, ...positions.STRL.debitCount, debitTransactions.length);
  // Currency is configurable (default 840), but preserve the baseline sample segment at STRL positions 164–177.
  strl = patch(strl, ...positions.STRL.currencyCode, String(transactions[0].currencyCode || countryCode || '840'));
  // Enforce 250 characters on every MDS record type, including header/trailer and unmapped fields.
  const records = [fhdr, shdr, ...details, strl, sampleRecords.FTRL].map(record => String(record).slice(0, RECORD_LENGTH).padEnd(RECORD_LENGTH, ' '));
  for (const detail of details) {
    const selectedCurrency = String(transactions[details.indexOf(detail)].currencyCode || countryCode);
    if (detail.slice(124, 127) !== selectedCurrency || detail.slice(163, 166) !== selectedCurrency || detail.slice(199, 202) !== selectedCurrency) {
      throw new Error(`MDS ${detail.slice(0, 4)} currency fields do not consistently match the selected currency.`);
    }
  }
  for (const record of records) if (record.length !== RECORD_LENGTH) throw new Error(`MDS record ${record.slice(0,4)} has ${record.length} characters; expected ${RECORD_LENGTH}.`);
  const output = records.join('\r\n');
  return { output, report: { transactionCount: transactions.length, detailRecordCount: details.length, totalAmount: transactions.reduce((sum, t) => sum + Number(t.amount || 0), 0), debitCount: debitTransactions.length, debitAmount: Number(debitMinorUnits) / 100, recordLengths: records.map(r => ({ type: r.slice(0,4), length: r.length })) } };
}
export { validateTransaction as validateMdsTransaction, parseDateTime as parseMdsDateTime, amountToMinorUnits };
