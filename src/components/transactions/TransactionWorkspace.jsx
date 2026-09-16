import {useEffect,useMemo,useRef,useState} from 'react';
import TransactionCard from './TransactionCard.jsx';
import {emptyTransaction} from '../../fixtures/transaction.js';
import {validateTransaction} from '../../validation/visaReconValidation.js';
import {generateLegacy0200} from '../../services/visa/legacyEngine.js';
import {generateBatch} from '../../services/visa/batchEngine.js';

function randomApprovalCode(){return String(Math.floor(100000+Math.random()*900000));}

export default function TransactionWorkspace(){
 const [transactions,setTransactions]=useState([emptyTransaction(1)]);
 const [expanded,setExpanded]=useState(transactions[0].id);
 const [batchResult,setBatchResult]=useState(null);
 const [globalError,setGlobalError]=useState('');
 const [approvalWarning,setApprovalWarning]=useState(null);
 const errorRef=useRef(null);
 const approvalRef=useRef(null);

 const update=(id,key,value)=>setTransactions(prev=>prev.map(t=>{
   if(t.id!==id)return t;
   if(key.startsWith('__error_')) return {...t,validationErrors:{...t.validationErrors,[key.slice(8)]:value}};
   if(key.startsWith('__dismiss_')) return {...t,validationErrors:{...t.validationErrors,[key.slice(9)]:''}};
   return {...t,[key]:value};
 }));

 const updateTransaction=(id,key,value)=>{
   if(key==='originalTransactionId'){
     setTransactions(prev=>{
       const selected=prev.find(t=>t.id===value);
       return prev.map(t=>{
         if(t.id!==id)return t;
         const next={...t,originalTransactionId:value};
         if(t.messageType==='0220' && selected?.messageType==='0100'){
           next.pan=selected.pan||t.pan;
           next.tranTime=selected.tranTime||t.tranTime;
           next.traceId=selected.traceId||t.traceId;
           next.rrn=selected.rrn||t.rrn;
           next.stan=selected.stan||t.stan;
           next.merchantType=selected.merchantType||t.merchantType;
           next.acquirerId=selected.acquirerId||t.acquirerId;
         }
         if(t.messageType==='0420' && selected){
           // 0420 reversal: copy the original transaction identifiers/data that
           // are used to associate the reversal with the selected transaction.
           // Keep the reversal's STAN, transaction date/time, and amount manual.
           next.pan=selected.pan||t.pan;
           next.rrn=selected.rrn||t.rrn;
           next.traceId=selected.traceId||t.traceId;
           next.merchantType=selected.merchantType||t.merchantType;
           next.acquirerId=selected.acquirerId||t.acquirerId;

           // Populate the DE90 source fields from the selected original.
           next.originalMessageType=selected.messageType||'';
           next.originalSTAN=selected.stan||'';
           next.originalTranTime=selected.tranTime||'';
           next.originalAcquirerId=selected.acquirerId||'';
         }
         if(!value && t.messageType==='0420'){
           next.originalMessageType='';
           next.originalSTAN='';
           next.originalTranTime='';
           next.originalAcquirerId='';
         }
         return next;
       });
     });
     return;
   }
   update(id,key,value);
 };

 const add=()=>{const t=emptyTransaction(transactions.length+1);setTransactions(prev=>[...prev,t]);setExpanded(t.id);};
 const remove=(id)=>{setTransactions(prev=>{const next=prev.filter(t=>t.id!==id).map((t,i)=>({...t,number:i+1}));if(expanded===id)setExpanded(next[0]?.id||null);return next;});};
 const validateAll=()=>{let first=null;let next=transactions.map(t=>{const errors=validateTransaction(t,t.messageType);if(!first&&Object.keys(errors).length)first={t,field:Object.keys(errors)[0]};return {...t,validationErrors:errors};});setTransactions(next);return {next,first};};

 const generateWith=next=>{
   try{
     if(next.length===1&&next[0].messageType==='0200'){
       const r=generateLegacy0200(next[0],next[0].patchV22260);
       setBatchResult({output:r.output,report:{transactionCount:1,detailRecordCount:r.output.split(/\r?\n/).filter(Boolean).length-2,totalAmount:Number(next[0].amount||0),legacy:true}});
     }else{
       const r=generateBatch(next,next.every(t=>t.patchV22260));
       setBatchResult(r);
     }
   }catch(e){setGlobalError(e.message);errorRef.current?.scrollIntoView({behavior:'smooth',block:'center'});}
 };

 const handleGenerate=()=>{
   setBatchResult(null);setGlobalError('');
   const {next,first}=validateAll();
   if(first){
     setExpanded(first.t.id);
     setTimeout(()=>{const el=document.getElementById(`${first.t.id}-${first.field}`)||document.getElementById(`${first.field}-field`);if(el){el.scrollIntoView({behavior:'smooth',block:'center'});el.focus();}},50);
     setGlobalError('Generation blocked. Correct the highlighted fields.');
     return;
   }
   const missingApproval=next.find(t=>t.messageType==='0220'&&!String(t.approvalCode||'').trim());
   if(missingApproval){
     setExpanded(missingApproval.id);
     setApprovalWarning({transactionId:missingApproval.id,transactionNumber:missingApproval.number});
     return;
   }
   generateWith(next);
 };

 const addApprovalCode=()=>{
   const id=approvalWarning.transactionId;
   setApprovalWarning(null);
   setExpanded(id);
   setTimeout(()=>{const el=document.getElementById(`${id}-approvalCode`);if(el){el.scrollIntoView({behavior:'smooth',block:'center'});el.focus();}},50);
 };
 const continueWithoutApproval=()=>{
   const id=approvalWarning.transactionId;
   const code=randomApprovalCode();
   setTransactions(prev=>prev.map(t=>t.id===id?{...t,approvalCode:code}:t));
   setApprovalWarning(null);
   const next=transactions.map(t=>t.id===id?{...t,approvalCode:code}:t);
   generateWith(next);
 };

 useEffect(()=>{if(globalError&&!transactions.some(t=>Object.values(t.validationErrors||{}).some(Boolean))){const timer=setTimeout(()=>setGlobalError(''),5000);return()=>clearTimeout(timer)}},[globalError,transactions]);
 const total=useMemo(()=>transactions.reduce((s,t)=>s+Number(t.amount||0),0),[transactions]);
 return <div className="workspace"><div className="workspace-top"><div><span className="eyebrow">VISA / RECONSTRUCTION WORKSPACE</span><h1>VISA Recon Parser</h1><p>Build one validated CTF from one or more transactions.</p></div><span className="ready-pill">● Parser Ready</span></div>{globalError&&<div ref={errorRef} className="global-error"><strong>{globalError}</strong><button onClick={()=>setGlobalError('')}>×</button></div>}<div className="batch-summary"><span><b>{transactions.length}</b> transaction{transactions.length!==1?'s':''}</span><span>Estimated amount <b>USD {total.toFixed(2)}</b></span></div><div className="transactions">{transactions.map(t=><TransactionCard key={t.id} transaction={t} transactions={transactions} expanded={expanded===t.id} onToggle={()=>setExpanded(expanded===t.id?null:t.id)} onRemove={()=>remove(t.id)} onChange={(k,v)=>updateTransaction(t.id,k,v)} errors={t.validationErrors||{}}/>)}</div><div className="batch-actions"><button className="secondary" onClick={add}>+ Add New Transaction</button><button className="primary" onClick={handleGenerate}>Validate and Generate Final CTF <span>→</span></button></div>{batchResult&&<section className="output-card"><header><div><span>GENERATION RESULT</span><h2>Final CTF</h2></div><span className="success-pill">Generated</span></header><div className="result-stats"><span>{batchResult.report.transactionCount} transactions</span><span>{batchResult.report.detailRecordCount} detail records</span><span>USD {batchResult.report.totalAmount.toFixed(2)}</span></div><textarea readOnly value={batchResult.output}/><div className="batch-actions"><button className="secondary" onClick={()=>navigator.clipboard.writeText(batchResult.output)}>Copy Output</button><button className="secondary" onClick={()=>{const blob=new Blob([batchResult.output],{type:'text/plain'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='visa-recon-output.ctf';a.click();}}>Download CTF</button></div></section>}
 {approvalWarning&&<div className="modal-backdrop"><div className="warning-modal" ref={approvalRef} role="dialog" aria-modal="true"><span className="eyebrow">0220 APPROVAL CODE</span><h2>Approval Code is missing</h2><p>Transaction {approvalWarning.transactionNumber} does not have DE38. The approval code is important for matching the 0220 completion to the original preauthorization.</p><p className="warning-note">You can add the approval code manually, or continue anyway. Continuing will generate a synthetic 6-digit approval code, so the transaction is expected not to match the original preauthorization.</p><div className="modal-actions"><button className="secondary" onClick={addApprovalCode}>Add Approval Code</button><button className="primary" onClick={continueWithoutApproval}>Continue Anyway</button></div></div></div>}
 </div>
}
