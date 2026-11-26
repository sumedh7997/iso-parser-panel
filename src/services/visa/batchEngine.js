import { recent0420ReferenceBlock, proven0100ReferenceBlock, proven0220ReferenceBlock, seniorReferenceBlocks } from '../../fixtures/templates.js';
import { encodeAmount, parseTranTime, patch } from './legacyEngine.js';

const RESPONSE={ '0100':'0110','0200':'0210','0220':'0230','0400':'0410','0420':'0430' };
const REVERSAL_ORIGINS=new Set(['0100','0200','0220']);

function normalizeVisaRecord(line){
  // The legacy templates contain trailing padding beyond the 130-character CTF width.
  // Preserve all defined field positions, trim only the excess tail, and pad short records.
  return String(line).slice(0,130).padEnd(130,' ');
}

function cloneBlock(type){
  if(type==='0100') return proven0100ReferenceBlock.map(x=>x);
  if(type==='0220') return proven0220ReferenceBlock.map(x=>x);
  if(type==='0420') return recent0420ReferenceBlock.map(x=>x);
  const source=seniorReferenceBlocks[type] || seniorReferenceBlocks['0200'];
  if(!source) throw new Error(`No reference CTF block available for ${type}.`);
  return source.map(normalizeVisaRecord);
}

function patchCommon(block, values, type, original){
  const dates=parseTranTime(values.tranTime);
  const amount=encodeAmount(values.amount);
  let out=block.map(x=>x);

  const map={
    V22200:[
      ['settlementDate',38,43,dates.settlementDate],
      ['traceId',44,58,values.traceId],
      ['rrn',63,74,values.rrn],
      ['stan',75,80,String(values.stan).padStart(6,'0')],
      ['requestMTI',85,88,type],
      ['responseCode',89,90,'00'],
      ['pan',97,115,values.pan],
      ['amount',116,127,amount]
    ],
    V22210:[
        // The selected 0100 is only a prepopulation source for 0220. The
      // current 0220 transaction's editable date/time remains authoritative.
      ['localDate',7,10,dates.localDate],
      ['localTime',11,16,dates.localTime],
      ['acquirerId',19,29,values.acquirerId||''],
      ['transmissionDate',82,85,type==='0420' && original ? parseTranTime(original.tranTime).transmissionDate : dates.transmissionDate],
      ['transmissionTime',86,91,type==='0420' && original ? parseTranTime(original.tranTime).transmissionTime : dates.transmissionTime],
      ['responseMTI',107,110,RESPONSE[type]||'0210']
    ],
    V22220:[
      ['merchantType',15,18,values.merchantType||'']
    ]
  };

  out=out.map(line=>{
    const rec=line.slice(0,6);
    let current=line;

    for(const [,s,e,v] of (map[rec]||[])){
      if(v!=='' && v!==undefined) current=patch(current,s,e,v);
    }

    if(rec==='V22210' && (type==='0220'||type==='0420')){
      // DE38 is optional for 0220/0420. Patch it even when blank so the
      // proven reference template does not leak its sample approval code.
      current=patch(current,58,63,values.approvalCode||'');
    }

    if(rec==='V22220' && type==='0220'){
      current=patch(current,7,8,'06');
      current=patch(current,9,11,'901');
      current=patch(current,12,13,'03');
      current=patch(current,14,14,'2');
    }

    if(rec==='V22225' && type==='0420' && original){
      const od=parseTranTime(original.tranTime);
      current=patch(current,7,10,original.messageType);
      current=patch(current,11,16,String(original.stan).padStart(6,'0'));
      current=patch(current,17,20,od.transmissionDate);
      current=patch(current,21,26,od.transmissionTime);
      if(original.acquirerId) current=patch(current,27,37,original.acquirerId);
    }

    if(rec==='V22260' && type==='0420'){
      current=patch(current,11,22,amount);
      current=patch(current,26,37,amount);
      current=patch(current,41,52,amount);
    }

    return current;
  });

  return out;
}

export function generateBatch(transactions, patchV22260=true){
  if(!transactions.length) throw new Error('Add at least one transaction.');
  const byId=new Map(transactions.map(t=>[t.id,t]));
  const errors=[];

  for(const t of transactions){
    const e=t.validationErrors||{};
    if(Object.keys(e).length) errors.push(`Transaction ${t.number}: ${Object.values(e).join(' ')}`);

    if(t.messageType==='0220' && t.originalTransactionId){
      const o=byId.get(t.originalTransactionId);
      if(!o) errors.push(`Transaction ${t.number}: selected original preauthorization was not found.`);
      else if(o.messageType!=='0100') errors.push(`Transaction ${t.number}: 0220 original preauthorization must be 0100.`);
    }

    if(t.messageType==='0420'){
      if(!t.originalTransactionId){
        errors.push(`Transaction ${t.number}: select an original transaction for 0420.`);
      }else{
        const o=byId.get(t.originalTransactionId);
        if(!o) errors.push(`Transaction ${t.number}: selected original transaction was not found.`);
        else if(!REVERSAL_ORIGINS.has(o.messageType))
          errors.push(`Transaction ${t.number}: 0420 original transaction must be 0100, 0200, or 0220.`);
      }
    }
  }

  if(errors.length) throw new Error(errors.join('\n'));

  const first=parseTranTime(transactions[0].tranTime);
<<<<<<< HEAD
  // VSS header carries the file run/processing date, which is independent of
  // the transaction's local date. The proven 2026 matched file was run on
  // 17-Sep while the transaction itself was dated 15-Sep.
  const now=new Date();
  const runDate=`${String(now.getFullYear()).slice(2)}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}`;
  let headerLine='V22000'+runDate+'9999990002          VSS      '+runDate+' '.repeat(83);
  headerLine=headerLine.slice(0,130);

=======
  let headerLine='V22000'+first.onlineSettlementDate+'9999990002          VSS      '+first.vssProcessingDate+' '.repeat(83);
  headerLine=normalizeVisaRecord(headerLine);
>>>>>>> 284efca (Implemented base MDS reconciliation template and form fields and initial file mapping &  generation)
  const detail=[];
  for(const t of transactions){
    const selectedOriginal=t.originalTransactionId?byId.get(t.originalTransactionId):null;
    const original=(t.messageType==='0220'||t.messageType==='0420') ? selectedOriginal : null;
    const blockType=t.messageType==='0420'?'0420':t.messageType;
    const block=cloneBlock(blockType);
    detail.push(...patchCommon(block,t,t.messageType,original));
  }

  const trailerBase='V22900'+'9999990002'.padEnd(20,' ');
<<<<<<< HEAD
  const trailer=trailerBase+String(detail.length).padStart(11,'0')+' '.repeat(93);
  const allRecords=[headerLine,...detail,trailer];

  const invalidRecord=allRecords.findIndex(record=>record.length!==130);
  if(invalidRecord!==-1)
    throw new Error(`CTF record ${invalidRecord+1} must be exactly 130 characters; found ${allRecords[invalidRecord].length}.`);

  return {
    output:allRecords.join('\r\n'),
    report:{
      transactionCount:transactions.length,
      detailRecordCount:detail.length,
      totalAmount:transactions.reduce((sum,t)=>sum+Number(t.amount||0),0)
    }
  };
=======
  const trailer=normalizeVisaRecord(trailerBase+String(detail.length).padStart(11,'0')+' '.repeat(93));
  // Enforce the CTF width on every record type, including records whose fields are not mapped.
  const allRecords=[headerLine,...detail,trailer].map(normalizeVisaRecord);
  const invalidRecord=allRecords.findIndex(record=>record.length!==130);
  if(invalidRecord!==-1) throw new Error(`CTF record ${invalidRecord+1} (${allRecords[invalidRecord].slice(0,6).trim()}) could not be normalized to 130 characters.`);
  return {output:allRecords.join('\r\n'),report:{transactionCount:transactions.length,detailRecordCount:detail.length,totalAmount:transactions.reduce((sum,t)=>sum+Number(t.amount||0),0)}};
>>>>>>> 284efca (Implemented base MDS reconciliation template and form fields and initial file mapping &  generation)
}
