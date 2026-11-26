import assert from 'node:assert/strict';
import { generateMdsRecon } from '../src/services/mastercard/mdsEngine.js';

const base = {
  id: 'tx-1', number: 1, messageType: '0200', pan: '5434648604294141',
  tranTime: '2026-08-07 12:30:30', networkReference: '940750001', processingCode: '', posEntryMode: '', currencyCode: '840',
  rrn: '100079199701', stan: '140303', approvalCode: '694705',
  amount: '17.50', merchantType: '5541', acquirerId: '999999999',
};

for (const countryCode of ['840', '702']) {
  const result = generateMdsRecon([{ ...base, currencyCode: countryCode }], { countryCode });
  const lines = result.output.split('\r\n');
  assert.equal(lines.length, 5);
  assert.deepEqual(lines.map(line => line.length), [250, 250, 250, 250, 250]);
  assert.match(lines[0].slice(4, 10), /^\d{6}$/);
  assert.equal(lines[1].slice(11, 14), countryCode);
  assert.equal(lines[2].slice(4, 13), '940750001');
  assert.equal(lines[2].slice(51, 57), '000000');
  assert.equal(lines[2].slice(67, 70), '902');
  assert.equal(lines[2].slice(124, 127), countryCode);
  assert.equal(lines[2].slice(163, 166), countryCode);
  assert.equal(lines[2].slice(199, 202), countryCode);
  assert.equal(lines[2].slice(128, 140), '000000001750');
  assert.equal(lines[2][140], 'D');
  assert.equal(lines[2][187], 'D');
  assert.equal(lines[3].slice(26, 40), '00000000001750');
  assert.equal(lines[3].slice(40, 48), '00000001');
  assert.equal(lines[3].slice(146, 149), countryCode);
  assert.equal(lines[3].slice(163, 177), '00000000001750');
  assert.equal(lines[3].slice(146, 149), countryCode);
}

const reversal = {
  ...base, id: 'tx-2', number: 2, messageType: '0420',
  originalTransactionId: base.id, originalMessageType: base.messageType,
  originalSTAN: base.stan, originalTranTime: base.tranTime,
  originalAcquirerId: base.acquirerId,
};
const batch = generateMdsRecon([base, reversal]);
const batchLines = batch.output.split('\r\n');
assert.equal(batchLines.length, 6);
assert.ok(batchLines.every(line => line.length === 250));
assert.equal(batchLines[2].slice(0, 4), 'FREC');
assert.equal(batchLines[3].slice(0, 4), 'EREC');
assert.equal(batchLines[3][140], 'C');
assert.equal(batchLines[3][187], 'C');
assert.equal(batch.report.debitCount, 1);
assert.equal(batch.report.debitAmount, 17.5);

assert.throws(() => generateMdsRecon([{ ...base, rrn: '12345' }]), /RRN must contain exactly 12 digits/);
assert.throws(() => generateMdsRecon([{ ...base, networkReference: '' }]), /Network reference number \(DE63\.3\) must contain exactly 9 digits/);
assert.throws(() => generateMdsRecon([{ ...base, approvalCode: '' }]), /Approval code \(DE38\) is required for every MDS transaction/);
assert.throws(() => generateMdsRecon([{ ...base, amount: '-17.50' }]), /Amount must be a non-negative number/);
assert.throws(() => generateMdsRecon([{ ...base, amount: '' }]), /Amount must be a non-negative number/);
assert.doesNotThrow(() => generateMdsRecon([{ ...base, merchantType: '', acquirerId: '' }]));
assert.throws(() => generateMdsRecon([base], { countryCode: '84' }), /Currency code must be exactly 3 digits/);
const defaultCurrencyResult = generateMdsRecon([{ ...base, currencyCode: '', amount: '15.10' }]);
const defaultCurrencyLines = defaultCurrencyResult.output.split('\r\n');
assert.equal(defaultCurrencyLines[1].slice(11, 14), '840');
assert.equal(defaultCurrencyLines[2].slice(124, 127), '840');
assert.equal(defaultCurrencyLines[2].slice(163, 166), '840');
assert.equal(defaultCurrencyLines[2].slice(199, 202), '840');
assert.equal(defaultCurrencyLines[2].slice(128, 140), '000000001510');
assert.equal(defaultCurrencyLines[2].slice(175, 187), '000000001510');
assert.equal(defaultCurrencyLines[3].slice(26, 40), '00000000001510');
assert.equal(defaultCurrencyLines[3].slice(146, 149), '840');
assert.equal(defaultCurrencyLines[3].slice(163, 177), '00000000001750');
console.log('MDS engine checks passed: fixed-width records, FREC/EREC selection, field mapping, country codes, debit/reversal indicators, trailer totals, and validation.');
