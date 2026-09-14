const mapping = {
  records: {
    V22000: [
      { key: 'onlineSettlementDate', start: 7, end: 12, confidence: 'Verified PDF position' },
      { key: 'vssProcessingDate', start: 42, end: 47, confidence: 'Verified PDF position' }
    ],
    V22200: [
      { key: 'settlementDate', start: 38, end: 43, confidence: 'Confirmed' },
      { key: 'traceId', start: 44, end: 58, confidence: 'Confirmed' },
      { key: 'rrn', start: 63, end: 74, confidence: 'Confirmed' },
      { key: 'stan', start: 75, end: 80, confidence: 'Confirmed' },
      { key: 'pan', start: 97, end: 115, confidence: 'Confirmed' },
      { key: 'amount', start: 116, end: 127, confidence: 'Verified PDF and identifier rule' }
    ],
    V22210: [
      { key: 'localDate', start: 7, end: 10, confidence: 'Confirmed' },
      { key: 'localTime', start: 11, end: 16, confidence: 'Confirmed' },
      { key: 'acquirerId', start: 19, end: 29, confidence: 'Confirmed', optional: true },
      { key: 'transmissionDate', start: 82, end: 85, confidence: 'Operational rule' },
      { key: 'transmissionTime', start: 86, end: 91, confidence: 'Operational rule' }
    ],
    V22220: [
      { key: 'merchantType', start: 15, end: 18, confidence: 'Confirmed', optional: true }
    ],
    V22260: [
      { key: 'amount', start: 11, end: 22, confidence: 'Verified PDF position' },
      { key: 'amount', start: 26, end: 37, confidence: 'Verified PDF position' },
      { key: 'amount', start: 41, end: 52, confidence: 'Verified PDF position' }
    ]
  }
};

window.reconMapping = mapping;
