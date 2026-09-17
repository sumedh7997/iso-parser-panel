export const VISA_RECON_RULES = {
  PAN: { minLength: 12, maxLength: 19, digitsOnly: true },
  TRACE_ID: { length: 15, digitsOnly: true },
  RRN: { length: 12, digitsOnly: true },
  STAN: { minLength: 1, maxLength: 6, digitsOnly: true },
  APPROVAL_CODE: { maxLength: 6, alphanumeric: true },
  AMOUNT: { maxDecimals: 2, allowNegative: false },
  MERCHANT_TYPE: { length: 4, digitsOnly: true, optional: true },
  ACQUIRER_ID: { length: 11, digitsOnly: true, optional: true },
};

export function digitsOnly(value = '') { return String(value).replace(/\D/g, ''); }

export function validatePan(value = '') {
  const original = String(value); const sanitized = digitsOnly(original).slice(0,19);
  if (original !== sanitized) return { value:sanitized,error:'Card number accepts digits only.' };
  if (!sanitized) return { value:sanitized,error:'' };
  if (sanitized.length < 12) return { value:sanitized,error:'Card number must contain 12–19 digits.' };
  return { value:sanitized,error:'' };
}
export function validateTraceId(value='') {
  const original=String(value); const sanitized=digitsOnly(original).slice(0,15);
  if(original!==sanitized) return {value:sanitized,error:'Trace ID accepts digits only.'};
  if(!sanitized) return {value:sanitized,error:''};
  if(sanitized.length!==15) return {value:sanitized,error:'Trace ID must contain exactly 15 digits.'};
  return {value:sanitized,error:''};
}
export function validateRRN(value='') {
  const original=String(value); const sanitized=digitsOnly(original).slice(0,12);
  if(original!==sanitized) return {value:sanitized,error:'RRN accepts digits only.'};
  if(!sanitized) return {value:sanitized,error:''};
  if(sanitized.length!==12) return {value:sanitized,error:'RRN must be exactly 12 digits.'};
  return {value:sanitized,error:''};
}
export function validateSTAN(value='') {
  const original=String(value); const sanitized=digitsOnly(original).slice(0,6);
  if(original!==sanitized) return {value:sanitized,error:'STAN accepts digits only.'};
  if(!sanitized) return {value:sanitized,error:''};
  return {value:sanitized,error:''};
}
export function validateApprovalCode(value='') {
  const original=String(value); const sanitized=original.replace(/[^a-zA-Z0-9]/g,'').slice(0,6);
  if(original!==sanitized) return {value:sanitized,error:'Approval Code accepts letters and digits only.'};
  if(!sanitized) return {value:sanitized,error:''};
  return {value:sanitized,error:''};
}
export function validateAmount(value='') {
  let original=String(value); let sanitized=original.replace(/[^0-9.]/g,'');
  const parts=sanitized.split('.');
  if(parts.length>2) sanitized=parts[0]+'.'+parts.slice(1).join('');
  if(sanitized.includes('.')) { const [whole,decimal]=sanitized.split('.'); sanitized=`${whole}.${decimal.slice(0,2)}`; }
  if(original!==sanitized) return {value:sanitized,error:'Amount must be a non-negative number with a maximum of two decimal places.'};
  if(!sanitized) return {value:sanitized,error:''};
  if(!/^\d+(?:\.\d{0,2})?$/.test(sanitized)) return {value:sanitized,error:'Enter a valid transaction amount.'};
  return {value:sanitized,error:''};
}
export function validateMerchantType(value='') {
  const original=String(value); const sanitized=digitsOnly(original).slice(0,4);
  if(original!==sanitized) return {value:sanitized,error:'Merchant Type accepts digits only.'};
  if(!sanitized) return {value:sanitized,error:''};
  if(sanitized.length!==4) return {value:sanitized,error:'Merchant Type must be exactly 4 digits.'};
  return {value:sanitized,error:''};
}
export function validateAcquirerId(value='') {
  const original=String(value); const sanitized=digitsOnly(original).slice(0,11);
  if(original!==sanitized) return {value:sanitized,error:'Acquiring Institution ID accepts digits only.'};
  if(!sanitized) return {value:sanitized,error:''};
  if(sanitized.length!==11) return {value:sanitized,error:'Acquiring Institution ID must be exactly 11 digits.'};
  return {value:sanitized,error:''};
}
export function validateTranTime(value='') {
  const original=String(value); const sanitized=original.replace(/[^0-9\-: ]/g,'');
  if(original!==sanitized) return {value:sanitized,error:'Transaction date and time accepts only digits, hyphens, colons, and spaces.'};
  if(!sanitized) return {value:sanitized,error:''};
  const m=sanitized.match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/);
  if(!m) return {value:sanitized,error:'Expected format: YYYY-MM-DD HH:MM:SS'};
  const [,y,mo,d,h,mi,se]=m; const date=new Date(+y,+mo-1,+d,+h,+mi,+se);
  if(date.getFullYear()!==+y||date.getMonth()+1!==+mo||date.getDate()!==+d||date.getHours()!==+h||date.getMinutes()!==+mi||date.getSeconds()!==+se) return {value:sanitized,error:'Transaction date or time contains an invalid value.'};
  return {value:sanitized,error:''};
}

function requiredOriginalError(value, message) {
  return value ? '' : message;
}

export function validateTransaction(values, type='0200') {
  const errors={};
  const checks=[['pan',validatePan],['tranTime',validateTranTime],['traceId',validateTraceId],['rrn',validateRRN],['stan',validateSTAN],['amount',validateAmount]];
  for(const [key,fn] of checks){ const r=fn(values[key]||''); if(r.error) errors[key]=r.error; }
  for(const [key,fn] of [['merchantType',validateMerchantType],['acquirerId',validateAcquirerId],['approvalCode',validateApprovalCode]]){ const r=fn(values[key]||''); if(r.error) errors[key]=r.error; }

  if(type==='0420'){
    if(!values.originalTransactionId) errors.originalTransactionId='Select the original transaction for 0420.';
    if(!values.originalMessageType) errors.originalMessageType='Original Message Type is required for 0420.';
    if(!values.originalSTAN) errors.originalSTAN='Original STAN is required for 0420.';
    if(!values.originalTranTime) errors.originalTranTime='Original transaction date and time is required for 0420.';
    if(!values.originalAcquirerId) errors.originalAcquirerId='Original Acquiring Institution ID is required for 0420.';

    if(values.originalMessageType && !['0100','0200','0220'].includes(values.originalMessageType))
      errors.originalMessageType='0420 can reference only 0100, 0200, or 0220.';
    if(values.originalSTAN){ const r=validateSTAN(values.originalSTAN); if(r.error) errors.originalSTAN=r.error; }
    if(values.originalTranTime){ const r=validateTranTime(values.originalTranTime); if(r.error) errors.originalTranTime=r.error; }
    if(values.originalAcquirerId){ const r=validateAcquirerId(values.originalAcquirerId); if(r.error) errors.originalAcquirerId=r.error; }
  }

  // 0220 approval code is intentionally a soft warning. The workspace asks
  // the user whether to add it or continue with a synthetic value.
  return errors;
}
