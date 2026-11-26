import assert from 'node:assert/strict';
import { generateLegacy0200 } from '../src/services/visa/legacyEngine.js';
import { generateBatch } from '../src/services/visa/batchEngine.js';

const base = {
  id: 'visa-length-check', number: 1, tranTime: '2026-10-23 15:15:15',
  amount: '154.25', stan: '777777', traceId: '252555555555555',
  rrn: '666666666666', pan: '5555555555555555', acquirerId: '3333333333',
  merchantType: '5411', validationErrors: {}
};
const assertEveryRecordIs130 = (output, label) => {
  const records = output.split(/\r?\n/).filter(Boolean);
  assert.ok(records.length > 0, `${label} should produce records`);
  records.forEach((record, index) => assert.equal(record.length, 130, `${label} record ${index + 1} (${record.slice(0, 6)})`));
};

assertEveryRecordIs130(generateLegacy0200(base).output, 'legacy 0200');
for (const messageType of ['0100', '0200', '0220', '0400', '0420']) {
  const tx = { ...base, id: `visa-${messageType}`, messageType };
  if (messageType === '0420') {
    tx.originalMessageType = '0200'; tx.originalSTAN = '777777';
    tx.originalTranTime = base.tranTime; tx.originalAcquirerId = base.acquirerId;
  }
  assertEveryRecordIs130(generateBatch([tx]).output, `batch ${messageType}`);
}
console.log('VISA record-length checks passed: every generated non-empty record is exactly 130 characters for legacy and all supported message types.');
