import { generateUUID } from '../utils/uuid';

export const messageTypes=[
 {value:'0100',label:'0100 — Preauthorization'},
 {value:'0200',label:'0200 — General Transaction'},
 {value:'0220',label:'0220 — Preauthorization Completion'},
 {value:'0420',label:'0420 — Reversal'}
];

export const emptyTransaction=(number)=>({
 id:generateUUID(),
 number,
 messageType:'0200',
 pan:'',
 tranTime:'',
 networkReference:'',
 processingCode:'',
 posEntryMode:'',
 currencyCode:'840',
 rrn:'',
 stan:'',
 approvalCode:'',
 amount:'',
 merchantType:'',
 acquirerId:'',
 originalTransactionId:'',
 originalMessageType:'',
 originalSTAN:'',
 originalTranTime:'',
 originalAcquirerId:'',
 patchV22260:true,
 validationErrors:{}
});
