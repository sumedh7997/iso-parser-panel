import { useMemo, useState } from 'react';
import { emptyTransaction, messageTypes } from '../../fixtures/transaction.js';
import { generateMdsRecon, validateMdsTransaction } from '../../services/mastercard/mdsEngine.js';

const fields = [
  { id: 'pan', label: 'Card Number', required: true, maxLength: 19, inputMode: 'numeric', placeholder: 'Enter card number', meta: 'MDS FREC positions 31–51 · PAN length and PAN' },
  { id: 'tranTime', label: 'Transaction Date and Time', required: true, maxLength: 19, placeholder: 'YYYY-MM-DD HH:MM:SS', meta: 'CoreAuth: localTransactionDateTime / TimeLocalTransaction · ISO: DE13 (date) and DE12 (time) · MDS FREC positions 19–30 · MMDDYY and HHMMSS' },
  { id: 'networkReference', label: 'Network Reference Number (DE63.3)', required: true, maxLength: 9, inputMode: 'numeric', placeholder: '9-digit network reference number', meta: 'CoreAuth: NetworkReferenceNumber · ISO: DE63.3 · MDS FREC positions 5–13 · OriginalSwitchserialNo / SwitchSerialNumber' },
  { id: 'rrn', label: 'RRN', required: true, maxLength: 12, inputMode: 'numeric', placeholder: '12-digit Retrieval Reference Number', meta: 'CoreAuth: RetrievalReferenceNumber · ISO: DE37 · MDS FREC positions 71–82 · ReferenceNumber' },
  { id: 'stan', label: 'STAN', required: true, maxLength: 6, inputMode: 'numeric', placeholder: 'Up to 6 digits', meta: 'CoreAuth: SystemTraceAuditNumber · ISO: DE11 · MDS FREC positions 58–63 · TraceNumber' },
  { id: 'amount', label: 'Transaction Amount', required: true, inputMode: 'decimal', placeholder: 'e.g. 17.50', meta: 'CoreAuth: TransactionAmount · ISO: DE4 (and DE5/DE6 where applicable) · MDS FREC positions 129–140 (transaction) and 176–187 (settlement), minor units zero-padded' },
  { id: 'merchantType', label: 'Merchant Category Code (MCC)', required: false, maxLength: 4, inputMode: 'numeric', placeholder: '4-digit MCC', meta: 'CoreAuth: MerchantType · ISO: DE18 · MDS FREC positions 64–67 · MerchantType' },
  { id: 'acquirerId', label: 'Acquiring Institution ID', required: false, maxLength: 10, inputMode: 'numeric', placeholder: 'Up to 10 digits', meta: 'CoreAuth: AcquiringInsitutionIDCode · ISO: DE32 · MDS FREC positions 83–92 · AcquirerInstId; right-justified with leading spaces' },
  { id: 'approvalCode', label: 'Approval Code / DE38', required: true, maxLength: 6, placeholder: 'Required for every MDS transaction', meta: 'CoreAuth: ApprovalCode · ISO: DE38 response · MDS FREC positions 119–124 · AuthorizationId' },
  { id: 'processingCode', label: 'Processing Code (DE3)', required: false, maxLength: 6, inputMode: 'numeric', placeholder: 'Optional; defaults to 000000', meta: 'ISO: DE3 · CoreAuth: ProcCode (confirm exact source semantics) · MDS FREC positions 52–57 · ProcessingCode' },
  { id: 'posEntryMode', label: 'POS Entry Mode (DE22)', required: false, maxLength: 3, inputMode: 'numeric', placeholder: 'Optional; defaults to 902', meta: 'ISO: DE22 · CoreAuth POS entry mapping to be confirmed · MDS FREC positions 68–70 · POSEntry' },
  { id: 'currencyCode', label: 'Currency Code', required: false, maxLength: 3, inputMode: 'numeric', placeholder: 'Optional; defaults to 840', meta: 'ISO: DE49 · CoreAuth: CurrencyCodeTransaction · MDS FREC positions 125–127 and SHDR positions 12–14' },
];


function sanitizeMdsInput(key, value) {
  const raw = String(value ?? '');
  if (key === 'pan') return raw.replace(/\D/g, '').slice(0, 19);
  if (key === 'networkReference') return raw.replace(/\D/g, '').slice(0, 9);
  if (key === 'processingCode') return raw.replace(/\D/g, '').slice(0, 6);
  if (key === 'posEntryMode') return raw.replace(/\D/g, '').slice(0, 3);
  if (key === 'currencyCode') return raw.replace(/\D/g, '').slice(0, 3);
  if (key === 'rrn') return raw.replace(/\D/g, '').slice(0, 12);
  if (key === 'stan') return raw.replace(/\D/g, '').slice(0, 6);
  if (key === 'merchantType') return raw.replace(/\D/g, '').slice(0, 4);
  if (key === 'acquirerId') return raw.replace(/\D/g, '').slice(0, 10);
  if (key === 'approvalCode') return raw.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6);
  if (key === 'tranTime') return raw.replace(/[^0-9\-: T]/g, '').slice(0, 19);
  // Keep a minus sign visible so negative input is rejected rather than silently
  // becoming a positive amount (e.g. -12.50 -> 12.50).
  if (key === 'amount') return raw.includes('-') ? raw.slice(0, 20) : raw.replace(/[^0-9.]/g, '').slice(0, 20);
  return raw;
}

function invalidCharacterMessage(key, raw, sanitized) {
  if (String(raw ?? '') === String(sanitized ?? '')) return '';
  const labels = {
    pan: 'Card number accepts digits only.', networkReference: 'Network reference number accepts digits only.', processingCode: 'Processing code accepts digits only.', posEntryMode: 'POS entry mode accepts digits only.', currencyCode: 'Currency code accepts digits only.',
    rrn: 'RRN accepts digits only.', stan: 'STAN accepts digits only.',
    merchantType: 'Merchant Category Code accepts digits only.',
    acquirerId: 'Acquiring Institution ID accepts digits only.',
    approvalCode: 'Approval code accepts letters and digits only.',
    tranTime: 'Date/time accepts only digits, hyphens, colons, and spaces.',
    amount: 'Amount must be a non-negative number with up to two decimal places.'
  };
  return labels[key] || '';
}

function allowedOriginals(type, transaction, transactions) {
  const allowed = type === '0220' ? ['0100'] : type === '0420' ? ['0100', '0200', '0220'] : [];
  return transactions.filter(t => t.id !== transaction.id && allowed.includes(t.messageType));
}

export default function MdsWorkspace() {
  const [initialTransaction] = useState(() => emptyTransaction(1));
  const [transactions, setTransactions] = useState([initialTransaction]);
  const [expanded, setExpanded] = useState(initialTransaction.id);
  const [errorsById, setErrorsById] = useState({});
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const total = useMemo(() => transactions.reduce((sum, t) => sum + Number(t.amount || 0), 0), [transactions]);

  const change = (id, key, value) => {
    setTransactions(prev => prev.map(t => {
      if (t.id !== id) return t;
      if (key === 'messageType') return { ...t, messageType: value, originalTransactionId: '', originalMessageType: '', originalSTAN: '', originalTranTime: '', originalAcquirerId: '' };
      if (key === 'originalTransactionId') {
        const original = prev.find(x => x.id === value);
        if (!original) {
          const cleared = { ...t, originalTransactionId: '' };
          if (t.messageType === '0420') {
            cleared.originalMessageType = '';
            cleared.originalSTAN = '';
            cleared.originalTranTime = '';
            cleared.originalAcquirerId = '';
          }
          return cleared;
        }
        const next = { ...t, originalTransactionId: value };
        if (t.messageType === '0220' && original.messageType === '0100') {
          // Match the working Visa workflow: copy the original transaction's
          // shared transaction fields into the completion form. These values
          // remain editable; the user can change the completion STAN/date-time
          // after selection if the network requires distinct values.
          next.pan = original.pan || t.pan;
          next.tranTime = original.tranTime || t.tranTime;
          next.networkReference = original.networkReference || t.networkReference;
          next.rrn = original.rrn || t.rrn;
          next.stan = original.stan || t.stan;
          next.merchantType = original.merchantType || t.merchantType;
          next.acquirerId = original.acquirerId || t.acquirerId;
          next.approvalCode = original.approvalCode || t.approvalCode;
        }
        if (t.messageType === '0420') {
          // Match Visa's reversal workflow: copy shared identifiers, while
          // retaining the reversal's own STAN, transaction time and amount.
          next.pan = original.pan || t.pan;
          next.rrn = original.rrn || t.rrn;
          next.networkReference = original.networkReference || t.networkReference;
          next.merchantType = original.merchantType || t.merchantType;
          next.acquirerId = original.acquirerId || t.acquirerId;
          next.originalMessageType = original.messageType || '';
          next.originalSTAN = original.stan || '';
          next.originalTranTime = original.tranTime || '';
          next.originalAcquirerId = original.acquirerId || '';
        }
        return next;
      }
      return { ...t, [key]: sanitizeMdsInput(key, value) };
    }));
    if (key !== 'messageType' && key !== 'originalTransactionId') {
      const current = transactions.find(t => t.id === id);
      if (current) {
        const sanitized = sanitizeMdsInput(key, value);
        const candidate = { ...current, [key]: sanitized };
        const validation = validateMdsTransaction(candidate);
        const characterError = invalidCharacterMessage(key, value, sanitized);
        setErrorsById(prev => {
          const next = { ...prev };
          const fieldErrors = { ...(next[id] || {}) };
          if (characterError) fieldErrors[key] = characterError;
          else if (validation[key]) fieldErrors[key] = validation[key]; else delete fieldErrors[key];
          next[id] = fieldErrors;
          return next;
        });
      }
    } else if (key === 'originalTransactionId') {
      const current = transactions.find(t => t.id === id);
      const original = transactions.find(t => t.id === value);
      let candidate = current ? { ...current, originalTransactionId: value } : null;
      if (candidate && original && candidate.messageType === '0220' && original.messageType === '0100') {
        for (const field of ['pan', 'tranTime', 'networkReference', 'rrn', 'stan', 'merchantType', 'acquirerId', 'approvalCode', 'processingCode', 'posEntryMode', 'currencyCode']) {
          candidate[field] = original[field] || candidate[field];
        }
      } else if (candidate && original && candidate.messageType === '0420') {
        for (const field of ['pan', 'rrn', 'networkReference', 'merchantType', 'acquirerId']) candidate[field] = original[field] || candidate[field];
        candidate.originalMessageType = original.messageType || '';
        candidate.originalSTAN = original.stan || '';
        candidate.originalTranTime = original.tranTime || '';
        candidate.originalAcquirerId = original.acquirerId || '';
      }
      setErrorsById(prev => {
        const next = { ...prev };
        const fieldErrors = { ...(next[id] || {}) };
        if (candidate) {
          const validation = validateMdsTransaction(candidate);
          for (const field of ['pan', 'tranTime', 'networkReference', 'rrn', 'stan', 'merchantType', 'acquirerId', 'approvalCode', 'processingCode', 'posEntryMode', 'currencyCode', 'originalMessageType', 'originalSTAN', 'originalTranTime', 'originalAcquirerId']) {
            if (validation[field]) fieldErrors[field] = validation[field]; else delete fieldErrors[field];
          }
        }
        next[id] = fieldErrors;
        return next;
      });
    }
    setResult(null); setError('');
  };

  const add = () => { const next = emptyTransaction(transactions.length + 1); setTransactions(prev => [...prev, next]); setExpanded(next.id); setResult(null); };
  const remove = id => { const remaining = transactions.filter(t => t.id !== id).map((t, i) => ({ ...t, number: i + 1 })); setTransactions(remaining); setExpanded(current => current === id ? (remaining[0]?.id || null) : current); setErrorsById(prev => { const next = { ...prev }; delete next[id]; return next; }); setResult(null); };

  const generate = () => {
    const errors = Object.fromEntries(transactions.map(t => [t.id, validateMdsTransaction(t)]));
    setErrorsById(errors); setResult(null); setError('');
    const invalid = transactions.find(t => Object.keys(errors[t.id] || {}).length);
    if (invalid) { setExpanded(invalid.id); setError(`Generation blocked. Correct the highlighted fields in Transaction ${invalid.number}.`); return; }
    try { setResult(generateMdsRecon(transactions)); }
    catch (e) { setError(e.message || 'MDS file generation failed.'); }
  };

  const download = () => {
    if (!result) return;
    const blob = new Blob([result.output], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a');
    a.href = url; a.download = 'mastercard-mds-recon.txt'; a.click(); URL.revokeObjectURL(url);
  };

  return <div className="workspace">
    <div className="workspace-top"><div><span className="eyebrow">MASTERCARD · MDS RECONSTRUCTION WORKSPACE</span><h1>Mastercard MDS Recon Generator</h1><p>Build a fixed-width MDS text file from one or more transactions.</p></div><span className="ready-pill">● MDS Generator Ready</span></div>
    {error && <div className="global-error"><strong>{error}</strong><button onClick={() => setError('')}>×</button></div>}
    <div className="batch-summary"><span><b>{transactions.length}</b> transaction{transactions.length !== 1 ? 's' : ''}</span><span>Estimated amount <b>{total.toFixed(2)}</b></span></div>
    <div className="transactions">{transactions.map(t => {
      const errors = errorsById[t.id] || {};
      const originals = allowedOriginals(t.messageType, t, transactions);
      return <section className="tx-wrapper" key={t.id}>
        <div className="tx-wrapper-head"><button className="mds-tx-toggle" onClick={() => setExpanded(expanded === t.id ? null : t.id)}><span><strong>Transaction {t.number}</strong><small>{t.messageType} · {Object.keys(errors).length ? `${Object.keys(errors).length} validation issue(s)` : 'Ready for input'}</small></span><span className="chevron">{expanded === t.id ? '−' : '+'}</span></button>{transactions.length > 1 && <button className="remove-tx" onClick={() => remove(t.id)}>Remove</button>}</div>
        {expanded === t.id && <div className="tx-wrapper-body"><section className="static-section"><header><div><span>TRANSACTION SOURCE</span><h3>Transaction Details</h3></div><b className="step">STEP {String(t.number).padStart(2, '0')}</b></header><div className="static-section-body">
          <div className="message-type-row"><div><label>Message Type <span className="required">*</span></label><span className="field-meta">Select the ISO request message type.</span></div><select value={t.messageType} onChange={e => change(t.id, 'messageType', e.target.value)}>{messageTypes.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}</select></div>
          {(t.messageType === '0220' || t.messageType === '0420') && <div className="original-row"><div><label>{t.messageType === '0220' ? 'Original Preauthorization' : 'Original Transaction'}</label><span className="field-meta">Select an existing transaction to prefill related identifiers.</span></div><select value={t.originalTransactionId || ''} onChange={e => change(t.id, 'originalTransactionId', e.target.value)}><option value="">Select original transaction</option>{originals.map(o => <option key={o.id} value={o.id}>Transaction {o.number} — {o.messageType}</option>)}</select></div>}
          <div className="recon-fields">{fields.map(f => <div className="recon-field" key={f.id}><label htmlFor={`${t.id}-${f.id}`}>{f.label}{f.required && <span className="required">*</span>}</label><span className="field-meta">{f.meta}</span><input id={`${t.id}-${f.id}`} type="text" inputMode={f.inputMode} maxLength={f.maxLength} placeholder={f.placeholder} value={t[f.id] || ''} onChange={e => change(t.id, f.id, e.target.value)} className={errors[f.id] ? 'input-error' : ''}/>{errors[f.id] && <span className="field-error">{errors[f.id]}</span>}</div>)}</div>
          {t.messageType === '0420' && <div className="original-data-section"><header><div><span>ORIGINAL TRANSACTION REFERENCE</span><h3>Original transaction details</h3></div></header><div className="recon-fields original-data-grid">
            <div className="recon-field"><label>Original Message Type</label><span className="field-meta">Copied from the selected transaction.</span><input readOnly value={t.originalMessageType || ''}/>{errors.originalMessageType && <span className="field-error">{errors.originalMessageType}</span>}</div>
            <div className="recon-field"><label>Original STAN</label><input readOnly value={t.originalSTAN || ''}/>{errors.originalSTAN && <span className="field-error">{errors.originalSTAN}</span>}</div>
            <div className="recon-field"><label>Original Transaction Date and Time</label><input readOnly value={t.originalTranTime || ''}/>{errors.originalTranTime && <span className="field-error">{errors.originalTranTime}</span>}</div>
            <div className="recon-field"><label>Original Acquiring Institution ID</label><input readOnly value={t.originalAcquirerId || ''}/>{errors.originalAcquirerId && <span className="field-error">{errors.originalAcquirerId}</span>}</div>
          </div></div>}
          <div className="mds-note-stack">
            <p className="mds-note">DE22 / FREC positions 68–70: This generator uses a default value <strong>902</strong> for the POS condition/entry field. If your transaction has a different value, enter it above or modify the value at FREC positions 68–70.</p>
            <p className="mds-note">Settlement amount / FREC positions 176–187: By default, the generator uses the transaction amount you provided for both transaction and settlement amounts. If the settlement amount differs, modify FREC positions 176–187 in the generated file.</p>
            <p className="mds-note">Currency defaults to <strong>840</strong> (USD) when omitted. The currency value is written to FREC positions 125–127 and SHDR positions 12–14.</p>
            <p className="mds-note">The FHDR settlement date is generated automatically from the current local date in <strong>MMDDYY</strong> format at positions 5–10. It is not taken from the transaction date.</p>
          </div>
        </div></section></div>}
      </section>;
    })}</div>
    <div className="batch-actions"><button className="secondary" onClick={add}>+ Add New Transaction</button><button className="primary" onClick={generate}>Validate and Generate MDS TXT <span>→</span></button></div>
    {result && <section className="output-card"><header><div><span>GENERATION RESULT</span><h2>Mastercard MDS TXT</h2></div><span className="success-pill">Generated</span></header><div className="result-stats"><span>{result.report.transactionCount} transactions</span><span>{result.report.detailRecordCount} FREC records</span><span>{result.report.debitCount} debit records</span><span>Debit total {result.report.debitAmount.toFixed(2)}</span></div><div className="result-stats">{result.report.recordLengths.map((r, i) => <span key={`${r.type}-${i}`}>{r.type}: {r.length} chars</span>)}</div><textarea readOnly value={result.output}/><div className="batch-actions"><button className="secondary" onClick={() => navigator.clipboard.writeText(result.output)}>Copy Output</button><button className="primary" onClick={download}>Download TXT</button></div></section>}
  </div>;
}
