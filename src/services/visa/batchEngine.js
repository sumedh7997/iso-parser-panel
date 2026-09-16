import { seniorReferenceBlocks } from '../../fixtures/templates.js';
import { encodeAmount, parseTranTime, patch } from './legacyEngine.js';

const RESPONSE={ '0100':'0110','0200':'0210','0220':'0230','0400':'0410','0420':'0430' };
const REVERSAL_ORIGINS=new Set(['0100','0200','0220']);

function cloneBlock(type){
  const source=seniorReferenceBlocks[type] || seniorReferenceBlocks['0200'];
  if(!source) throw new Error(`No reference CTF block available for ${type}.`);
  return source.map(x=>x);
}

function patchCommon(block, values, type, original){
  const dates=parseTranTime(values.tranTime); const amount=encodeAmount(values.amount);
  let out=block.map(x=>x);
  const map={
    V22200:[['settlementDate',38,43,dates.settlementDate],['traceId',44,58,values.traceId],['rrn',63,74,values.rrn],['stan',75,80,String(values.stan).padStart(6,'0')],['requestMTI',85,88,type],['responseCode',89,90,'00'],['pan',97,115,values.pan],['amount',116,127,amount]],
    V22210:[['localDate',7,10,dates.localDate],['localTime',11,16,dates.localTime],['acquirerId',19,29,values.acquirerId||''],['transmissionDate',82,85,dates.transmissionDate],['transmissionTime',86,91,dates.transmissionTime],['responseMTI',107,110,RESPONSE[type]||'0210']],
    V22220:[['merchantType',15,18,values.merchantType||'']]
  };
  out=out.map(line=>{
    const rec=line.slice(0,6); let current=line;
    for(const [,s,e,v] of (map[rec]||[])){ if(v!=='' && v!==undefined) current=patch(current,s,e,v); }
    if(rec==='V22210' && type==='0220' && values.approvalCode){
      current=patch(current,58,63,values.approvalCode);
    }
    if(rec==='V22225' && type==='0420' && original){
      const od=parseTranTime(original.tranTime);
      current=patch(current,7,10,original.messageType);
      current=patch(current,11,16,String(original.stan).padStart(6,'0'));
      current=patch(current,17,20,od.transmissionDate);
      current=patch(current,21,26,od.transmissionTime);
      if(original.acquirerId) current=patch(current,27,37,original.acquirerId);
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
    const e=t.validationErrors||{}; if(Object.keys(e).length) errors.push(`Transaction ${t.number}: ${Object.values(e).join(' ')}`);

    if(t.messageType==='0220' && t.originalTransactionId){
      const o=byId.get(t.originalTransactionId);
      if(!o) errors.push(`Transaction ${t.number}: selected original preauthorization was not found.`);
      else if(o.messageType!=='0100') errors.push(`Transaction ${t.number}: 0220 original preauthorization must be 0100.`);
    }

    if(t.messageType==='0420' && t.originalTransactionId){
      const o=byId.get(t.originalTransactionId);
      if(!o) errors.push(`Transaction ${t.number}: selected original transaction was not found.`);
      else if(!REVERSAL_ORIGINS.has(o.messageType)) errors.push(`Transaction ${t.number}: 0420 original transaction must be 0100, 0200, or 0220.`);
    }
  }
  if(errors.length) throw new Error(errors.join('\n'));
  const first=parseTranTime(transactions[0].tranTime);
  let headerLine='V22000'+first.onlineSettlementDate+'9999990002          VSS      '+first.vssProcessingDate+' '.repeat(83);
  headerLine=headerLine.slice(0,130);
  const detail=[];
  for(const t of transactions){
    const selectedOriginal=t.originalTransactionId?byId.get(t.originalTransactionId):null;
    const original=t.messageType==='0420'
      ? (selectedOriginal || {
          messageType:t.originalMessageType,
          stan:t.originalSTAN,
          tranTime:t.originalTranTime,
          acquirerId:t.originalAcquirerId
        })
      : null;
    const blockType=t.messageType==='0420'?'0400':t.messageType;
    let block=cloneBlock(blockType);
    if(t.messageType==='0220') block=block.filter(line=>line.slice(0,6)!=='V22225');
    detail.push(...patchCommon(block,t,t.messageType,original));
    if(patchV22260){
      // Senior sample uses V22261; preserve its structure. Existing 0200 V22260 behavior remains in legacy single mode.
    }
  }
  const trailerBase='V22900'+'9999990002'.padEnd(20,' ');
  const trailer=trailerBase+String(detail.length).padStart(11,'0')+' '.repeat(93);
  const allRecords=[headerLine,...detail,trailer];
  const invalidRecord=allRecords.findIndex(record=>record.length!==130);
  if(invalidRecord!==-1) throw new Error(`CTF record ${invalidRecord+1} must be exactly 130 characters; found ${allRecords[invalidRecord].length}.`);
  return {output:allRecords.join('\r\n'),report:{transactionCount:transactions.length,detailRecordCount:detail.length,totalAmount:transactions.reduce((sum,t)=>sum+Number(t.amount||0),0)}};
}
