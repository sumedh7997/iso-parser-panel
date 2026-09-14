// ============================================
// VISA RECON UI VALIDATION
// ============================================
//
// IMPORTANT:
//
// This file handles UI-level validation only.
//
// It does NOT replace:
//
// - app.js validation
// - VISA mapping logic
// - CTF generation
// - Amount encoding
// - TranTime parsing
// - Record patching
//
// Existing parser business logic remains unchanged.
// ============================================


// ============================================
// VALIDATION CONSTANTS
// ============================================

export const VISA_RECON_RULES = {

  PAN: {
    minLength: 12,
    maxLength: 19,
    digitsOnly: true
  },

  TRACE_ID: {
    length: 15,
    digitsOnly: true
  },

  RRN: {
    length: 12,
    digitsOnly: true
  },

  STAN: {
    minLength: 1,
    maxLength: 6,
    digitsOnly: true
  },

  AMOUNT: {
    maxDecimals: 2,
    allowNegative: false
  },

  MERCHANT_TYPE: {
    length: 4,
    digitsOnly: true,
    optional: true
  },

  ACQUIRER_ID: {
    digitsOnly: true,
    optional: true
  }

};


// ============================================
// COMMON HELPERS
// ============================================

export function digitsOnly(value) {

  return value.replace(/\D/g, '');

}


export function containsInvalidDigits(value) {

  return /\D/.test(value);

}


// ============================================
// PAN VALIDATION
// ============================================

export function validatePan(value) {

  const originalValue = value;

  const sanitizedValue =
    digitsOnly(value)
      .slice(
        0,
        VISA_RECON_RULES.PAN.maxLength
      );


  if (
    originalValue !== sanitizedValue
  ) {

    return {
      value: sanitizedValue,
      error:
        'Card number accepts digits only.'
    };

  }


  if (
    sanitizedValue.length === 0
  ) {

    return {
      value: sanitizedValue,
      error: ''
    };

  }


  if (
    sanitizedValue.length <
    VISA_RECON_RULES.PAN.minLength
  ) {

    return {
      value: sanitizedValue,

      error:
        `Card number must contain ${VISA_RECON_RULES.PAN.minLength}–${VISA_RECON_RULES.PAN.maxLength} digits.`
    };

  }


  return {
    value: sanitizedValue,
    error: ''
  };

}


// ============================================
// TRACE ID VALIDATION
// ============================================

export function validateTraceId(value) {

  const sanitizedValue =
    digitsOnly(value)
      .slice(
        0,
        VISA_RECON_RULES.TRACE_ID.length
      );


  if (
    value !== sanitizedValue
  ) {

    return {
      value: sanitizedValue,
      error:
        'Trace ID accepts digits only.'
    };

  }


  if (
    sanitizedValue.length === 0
  ) {

    return {
      value: sanitizedValue,
      error: ''
    };

  }


  if (
    sanitizedValue.length !==
    VISA_RECON_RULES.TRACE_ID.length
  ) {

    return {
      value: sanitizedValue,

      error:
        `Trace ID must contain exactly ${VISA_RECON_RULES.TRACE_ID.length} digits.`
    };

  }


  return {
    value: sanitizedValue,
    error: ''
  };

}


// ============================================
// RRN VALIDATION
// ============================================

export function validateRRN(value) {

  const sanitizedValue =
    digitsOnly(value)
      .slice(
        0,
        VISA_RECON_RULES.RRN.length
      );


  if (
    value !== sanitizedValue
  ) {

    return {
      value: sanitizedValue,
      error:
        'RRN accepts digits only.'
    };

  }


  if (
    sanitizedValue.length === 0
  ) {

    return {
      value: sanitizedValue,
      error: ''
    };

  }


  if (
    sanitizedValue.length !==
    VISA_RECON_RULES.RRN.length
  ) {

    return {
      value: sanitizedValue,

      error:
        `RRN must contain exactly ${VISA_RECON_RULES.RRN.length} digits.`
    };

  }


  return {
    value: sanitizedValue,
    error: ''
  };

}


// ============================================
// STAN VALIDATION
// ============================================

export function validateSTAN(value) {

  const sanitizedValue =
    digitsOnly(value)
      .slice(
        0,
        VISA_RECON_RULES.STAN.maxLength
      );


  if (
    value !== sanitizedValue
  ) {

    return {
      value: sanitizedValue,
      error:
        'STAN accepts digits only.'
    };

  }


  if (
    sanitizedValue.length === 0
  ) {

    return {
      value: sanitizedValue,
      error: ''
    };

  }


  return {
    value: sanitizedValue,
    error: ''
  };

}


// ============================================
// TRANSACTION AMOUNT VALIDATION
// ============================================

export function validateAmount(value) {

  let sanitizedValue =
    value.replace(
      /[^0-9.]/g,
      ''
    );


  const parts =
    sanitizedValue.split('.');


  if (
    parts.length > 2
  ) {

    sanitizedValue =
      parts[0] +
      '.' +
      parts.slice(1).join('');

  }


  if (
    sanitizedValue.includes('.')
  ) {

    const [
      whole,
      decimal
    ] =
      sanitizedValue.split('.');


    sanitizedValue =
      `${whole}.${decimal.slice(
        0,
        VISA_RECON_RULES.AMOUNT.maxDecimals
      )}`;

  }


  if (
    value !== sanitizedValue
  ) {

    return {
      value: sanitizedValue,

      error:
        'Amount must be a non-negative number with a maximum of two decimal places.'
    };

  }


  if (
    sanitizedValue.length === 0
  ) {

    return {
      value: sanitizedValue,
      error: ''
    };

  }


  if (
    !/^\d+(?:\.\d{0,2})?$/.test(
      sanitizedValue
    )
  ) {

    return {
      value: sanitizedValue,

      error:
        'Enter a valid transaction amount.'
    };

  }


  return {
    value: sanitizedValue,
    error: ''
  };

}


// ============================================
// MERCHANT TYPE VALIDATION
// ============================================

export function validateMerchantType(value) {

  const sanitizedValue =
    digitsOnly(value)
      .slice(
        0,
        VISA_RECON_RULES.MERCHANT_TYPE.length
      );


  if (
    value !== sanitizedValue
  ) {

    return {
      value: sanitizedValue,

      error:
        'Merchant Type accepts digits only.'
    };

  }


  if (
    sanitizedValue.length === 0
  ) {

    return {
      value: sanitizedValue,
      error: ''
    };

  }


  if (
    sanitizedValue.length !==
    VISA_RECON_RULES.MERCHANT_TYPE.length
  ) {

    return {
      value: sanitizedValue,

      error:
        `Merchant Type must contain exactly ${VISA_RECON_RULES.MERCHANT_TYPE.length} digits.`
    };

  }


  return {
    value: sanitizedValue,
    error: ''
  };

}


// ============================================
// ACQUIRER ID VALIDATION
// ============================================

export function validateAcquirerId(value) {

  const sanitizedValue =
    digitsOnly(value);


  if (
    value !== sanitizedValue
  ) {

    return {
      value: sanitizedValue,

      error:
        'Acquiring Institution ID accepts digits only.'
    };

  }


  return {
    value: sanitizedValue,
    error: ''
  };

}


// ============================================
// TRANSACTION DATE/TIME VALIDATION
// ============================================

export function validateTranTime(value) {

  // ------------------------------------------
  // ALLOWED CHARACTERS
  //
  // Digits
  // Hyphen -
  // Colon :
  // Space
  // ------------------------------------------

  const sanitizedValue =
    value.replace(
      /[^0-9\-: ]/g,
      ''
    );


  // ------------------------------------------
  // INVALID CHARACTER ATTEMPT
  // ------------------------------------------

  if (
    value !== sanitizedValue
  ) {

    return {

      value: sanitizedValue,

      error:
        'Transaction date and time accepts only digits, hyphens, colons, and spaces.'

    };

  }


  // ------------------------------------------
  // EMPTY FIELD
  // ------------------------------------------

  if (
    sanitizedValue.length === 0
  ) {

    return {
      value: sanitizedValue,
      error: ''
    };

  }


  // ------------------------------------------
  // EXPECTED FORMAT
  //
  // YYYY-MM-DD HH:MM:SS
  // ------------------------------------------

  const match =
    sanitizedValue.match(

      /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/

    );


  if (
    !match
  ) {

    return {

      value: sanitizedValue,

      error:
        'Expected format: YYYY-MM-DD HH:MM:SS'

    };

  }


  const [

    ,

    year,
    month,
    day,
    hour,
    minute,
    second

  ] = match;


  // ------------------------------------------
  // CALENDAR VALIDATION
  // ------------------------------------------

  const date =
    new Date(

      Number(year),

      Number(month) - 1,

      Number(day),

      Number(hour),

      Number(minute),

      Number(second)

    );


  const validDate =

    date.getFullYear() === Number(year)

    &&

    date.getMonth() + 1 === Number(month)

    &&

    date.getDate() === Number(day)

    &&

    date.getHours() === Number(hour)

    &&

    date.getMinutes() === Number(minute)

    &&

    date.getSeconds() === Number(second);


  if (
    !validDate
  ) {

    return {

      value: sanitizedValue,

      error:
        'Transaction date or time contains an invalid value.'

    };

  }


  // ------------------------------------------
  // VALID
  // ------------------------------------------

  return {

    value: sanitizedValue,

    error: ''

  };

}