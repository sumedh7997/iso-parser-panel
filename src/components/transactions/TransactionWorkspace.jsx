import {useEffect,useMemo,useRef,useState} from 'react';
import TransactionCard from './TransactionCard.jsx';
import {emptyTransaction} from '../../fixtures/transaction.js';
import {validateTransaction} from '../../validation/visaReconValidation.js';
import {generateLegacy0200} from '../../services/visa/legacyEngine.js';
import {generateBatch} from '../../services/visa/batchEngine.js';

export default function TransactionWorkspace(){
 const [transactions,setTransactions]=useState([emptyTransaction(1)]);
 const [expanded,setExpanded]=useState(transactions[0].id);
 const [batchResult,setBatchResult]=useState(null);
 const [globalError,setGlobalError]=useState('');
 const errorRef=useRef(null);

 const update=(id,key,value)=>setTransactions(prev=>prev.map(t=>{
   if(t.id!==id)return t;
   if(key.startsWith('__error_')) return {...t,validationErrors:{...t.validationErrors,[key.slice(8)]:value}};
   if(key.startsWith('__dismiss_')) return {...t,validationErrors:{...t.validationErrors,[key.slice(9)]:''}};
   return {...t,[key]:value};
 }));

 const updateTransaction=(id,key,value)=>{
   if(key==='messageType'){
     setTransactions(prev=>prev.map(t=>{
       if(t.id!==id)return t;
       if(value==='0420'){
         // Start the reversal form cleanly. The original transaction is
         // selected separately and only its proven source fields are copied.
         return {
           ...t,
           messageType:value,
           pan:'',
           tranTime:'',
           traceId:'',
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
           validationErrors:{}
         };
       }
       return {...t,messageType:value,originalTransactionId:''};
     }));
     return;
   }

   if(key==='originalTransactionId'){
     setTransactions(prev=>{
       const selected=prev.find(t=>t.id===value);
       return prev.map(t=>{
         if(t.id!==id)return t;

         if(t.messageType==='0220'){
           const next={...t,originalTransactionId:value};
           if(selected?.messageType==='0100'){
             // Optional source transaction: copy its relevant request-side
             // values as starting values, but keep every field editable.
             // Approval code is deliberately not sourced from 0100 because
             // DE38 arrives in the 0110 response/database flow.
             next.pan=selected.pan||'';
             next.tranTime=selected.tranTime||'';
             next.traceId=selected.traceId||'';
             next.rrn=selected.rrn||'';
             next.stan=selected.stan||'';
             next.approvalCode='';
             next.amount=selected.amount||'';
             next.merchantType=selected.merchantType||'';
             next.acquirerId=selected.acquirerId||'';
           }
           return next;
         }

         if(t.messageType==='0420'){
           // Only copy fields whose ISO/CTF source is the selected original.
           // Reversal-specific values remain blank/manual.
           const next={
             ...t,
             originalTransactionId:value,
             pan:selected?.pan||'',
             traceId:selected?.traceId||'',
             rrn:selected?.rrn||'',
             merchantType:selected?.merchantType||'',
             acquirerId:selected?.acquirerId||'',
             approvalCode:selected?.approvalCode||'',
             originalMessageType:selected?.messageType||'',
             originalSTAN:selected?.stan||'',
             originalTranTime:selected?.tranTime||'',
             originalAcquirerId:selected?.acquirerId||''
           };
           if(!selected){
             next.pan=''; next.traceId=''; next.rrn=''; next.merchantType='';
             next.acquirerId=''; next.approvalCode='';
           }
           // Deliberately do NOT populate: reversal STAN, reversal TranTime,
           // reversal amount. These belong to the new 0420 request.
           next.stan='';
           next.tranTime='';
           next.amount='';
           return next;
         }

         return {...t,originalTransactionId:value};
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
   // 0220 approval code is optional. If supplied, it is written to DE38;
   // if omitted, generation still proceeds for standalone or linked 0220 use.
   generateWith(next);
 };

 useEffect(()=>{if(globalError&&!transactions.some(t=>Object.values(t.validationErrors||{}).some(Boolean))){const timer=setTimeout(()=>setGlobalError(''),5000);return()=>clearTimeout(timer)}},[globalError,transactions]);
 const total=useMemo(()=>transactions.reduce((s,t)=>s+Number(t.amount||0),0),[transactions]);
 return <div className="workspace"><div className="workspace-top"><div><span className="eyebrow">VISA / RECONSTRUCTION WORKSPACE</span><h1>VISA Recon Parser</h1><p>Build one validated CTF from one or more transactions.</p></div><span className="ready-pill">● Parser Ready</span></div>{globalError&&<div ref={errorRef} className="global-error"><strong>{globalError}</strong><button onClick={()=>setGlobalError('')}>×</button></div>}<div className="batch-summary"><span><b>{transactions.length}</b> transaction{transactions.length!==1?'s':''}</span><span>Estimated amount <b>USD {total.toFixed(2)}</b></span></div><div className="transactions">{transactions.map(t=><TransactionCard key={t.id} transaction={t} transactions={transactions} expanded={expanded===t.id} onToggle={()=>setExpanded(expanded===t.id?null:t.id)} onRemove={()=>remove(t.id)} onChange={(k,v)=>updateTransaction(t.id,k,v)} errors={t.validationErrors||{}}/>)}</div><div className="batch-actions"><button className="secondary" onClick={add}>+ Add New Transaction</button><button className="primary" onClick={handleGenerate}>Validate and Generate Final CTF <span>→</span></button></div>{batchResult&&<section className="output-card"><header><div><span>GENERATION RESULT</span><h2>Final CTF</h2></div><span className="success-pill">Generated</span></header><div className="result-stats"><span>{batchResult.report.transactionCount} transactions</span><span>{batchResult.report.detailRecordCount} detail records</span><span>USD {batchResult.report.totalAmount.toFixed(2)}</span></div><textarea readOnly value={batchResult.output}/><div className="batch-actions"><button className="secondary" onClick={()=>navigator.clipboard.writeText(batchResult.output)}>Copy Output</button><button className="secondary" onClick={()=>{const blob=new Blob([batchResult.output],{type:'text/plain'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='visa-recon-output.ctf';a.click();}}>Download CTF</button></div></section>}

 </div>
}
