import assert from 'node:assert/strict';
import fs from 'node:fs';
import { generateBatch } from '../src/services/visa/batchEngine.js';

const supplied = fs.readFileSync('/mnt/data/recon_update/VR_Sumedh_1709_01a.ctf', 'utf8').split(/\r?\n/).filter(Boolean);
assert.equal(supplied.length, 10, 'Supplied proven CTF should contain header + 8 detail + trailer');
assert.ok(supplied.every(line => line.length === 130), 'Every supplied CTF line must be 130 chars');

const original = {
  id:'preauth-1', number:1, messageType:'0100',
  pan:'4066846120078166', tranTime:'2026-09-15 10:43:01',
  traceId:'316258076210974', rrn:'700000096756', stan:'500851',
  approvalCode:'733801', amount:'25.00', merchantType:'5411', acquirerId:'12345678901',
  validationErrors:{}
};

const completion = {
  id:'completion-1', number:2, messageType:'0220',
  pan:original.pan, tranTime:original.tranTime,
  traceId:original.traceId, rrn:original.rrn, stan:original.stan,
  approvalCode:original.approvalCode, amount:original.amount,
  merchantType:original.merchantType, acquirerId:original.acquirerId,
  originalTransactionId:original.id, validationErrors:{}
};

const generated = generateBatch([original, completion]).output.split(/\r?\n/).filter(Boolean);
// The supplied matched file has a trailer count of 9 although it contains 8
// detail records. The current workflow's trailer-count consistency check is
// commented out, while the VSS mapping states that this field equals detail
// record count. We therefore validate the generated records against the
// proven detail blocks and retain the standards-based count of 8.
assert.deepEqual(generated.slice(1, 9), supplied.slice(1, 9), 'Generated 0100/0220 detail records must exactly match the proven matched CTF');
assert.equal(generated[9].slice(26,37), '00000000008', 'Generated trailer must contain the VSS detail-record count');
console.log('0100/0220 matched CTF verification passed.');


// Standalone 0220: no original 0100 is present and no approval code is supplied.
const standalone = {
  id:'completion-standalone', number:1, messageType:'0220',
  pan:'4066846120078166', tranTime:'2026-09-17 15:10:11',
  traceId:'316258076210975', rrn:'700000096757', stan:'500852',
  approvalCode:'', amount:'30.00', merchantType:'5411', acquirerId:'12345678901',
  originalTransactionId:'', validationErrors:{}
};
const standaloneLines = generateBatch([standalone]).output.split(/\r?\n/).filter(Boolean);
assert.equal(standaloneLines.length, 6, 'Standalone 0220 should generate header + 4 detail + trailer');
assert.equal(standaloneLines[1].slice(84,88), '0220', 'Standalone V22200 should retain 0220 request MTI');
assert.equal(standaloneLines[2].slice(57,63), '      ', 'Standalone 0220 should leave DE38 blank when approval code is omitted');
assert.equal(standaloneLines[2].slice(6,10), '0917', 'Standalone 0220 should use its own transaction date');
assert.equal(standaloneLines[2].slice(10,16), '151011', 'Standalone 0220 should use its own transaction time');

// Optional source selection: copied values are starting values, but manual
// amount/time/approval overrides must remain authoritative for generation.
const linkedOverride = {
  ...completion,
  id:'completion-override', number:2, messageType:'0220',
  tranTime:'2026-09-16 12:34:56', amount:'31.25', approvalCode:'654321',
  originalTransactionId:original.id, validationErrors:{}
};
const overrideLines = generateBatch([original, linkedOverride]).output.split(/\r?\n/).filter(Boolean);
assert.equal(overrideLines[5].slice(84,88), '0220', 'Linked override should remain a 0220');
assert.equal(overrideLines[6].slice(6,10), '0916', 'Manual 0220 date must override selected 0100 date');
assert.equal(overrideLines[6].slice(10,16), '123456', 'Manual 0220 time must override selected 0100 time');
assert.equal(overrideLines[6].slice(57,63), '654321', 'Manual 0220 approval code must be written to DE38');
console.log('Standalone and editable-linked 0220 verification passed.');
