import assert from 'node:assert/strict';
import fs from 'node:fs';
import { generateBatch } from '../src/services/visa/batchEngine.js';
import { recent0420ReferenceBlock } from '../src/fixtures/templates.js';

const original = {
  id:'original-0200',
  number:1,
  messageType:'0200',
  pan:'4066846120081004',
  tranTime:'2026-05-19 19:34:08',
  traceId:'316139088889092',
  rrn:'613919009091',
  stan:'009091',
  approvalCode:'352362',
  amount:'9.50',
  merchantType:'5541',
  acquirerId:'12345678901',
  validationErrors:{}
};

const reversal = {
  id:'reversal-0420',
  number:2,
  messageType:'0420',
  pan:'',
  tranTime:'2026-05-19 15:34:08',
  traceId:'',
  rrn:'',
  stan:'009091',
  approvalCode:'',
  amount:'9.50',
  merchantType:'',
  acquirerId:'',
  originalTransactionId:original.id,
  originalMessageType:'',
  originalSTAN:'',
  originalTranTime:'',
  originalAcquirerId:'',
  validationErrors:{}
};

// Simulate the final form-handler state after selecting the original.
Object.assign(reversal, {
  pan: original.pan,
  traceId: original.traceId,
  rrn: original.rrn,
  merchantType: original.merchantType,
  acquirerId: original.acquirerId,
  approvalCode: original.approvalCode,
  originalMessageType: original.messageType,
  originalSTAN: original.stan,
  originalTranTime: original.tranTime,
  originalAcquirerId: original.acquirerId
});

const generated = generateBatch([original, reversal]).output.split(/\r?\n/).filter(Boolean);
const generated0420 = generated.slice(5, 18);
assert.deepEqual(generated0420, recent0420ReferenceBlock, '0420 golden fixture mismatch');
assert.ok(generated.every(line => line.length === 130), 'Every CTF record must be exactly 130 characters');

const recentCtf = fs.readFileSync('/mnt/data/VISA_Settlement_2026-05-19T20-42-56.ctf', 'utf8').split(/\r?\n/).filter(Boolean);
assert.deepEqual(generated0420, recentCtf.slice(1, 14), 'Generated 0420 block differs from the supplied proven CTF');

console.log('0420 proof-of-concept verification passed.');
