const bounded=(x,n)=>typeof x==='string'&&x.length>0&&x.length<=n;
const scripts=new Map();
export function normalizeEvidence(result){
 if(!bounded(result?.title,240)||!bounded(result?.source,240)||!bounded(result?.retrievedAt,64)||!Number.isFinite(Date.parse(result.retrievedAt))||!bounded(result?.docs,500)||!Array.isArray(result?.rows)||result.rows.length>10)throw Error('Unsupported public report');
 let url;try{url=new URL(result.docs)}catch{throw Error('Unsupported source link')}
 if(url.protocol!=='https:'||url.username||url.password)throw Error('Unsupported source link');
 const rows=result.rows.map(r=>{
  if(!bounded(r?.label,240)||!bounded(r?.value,500)||!bounded(r?.date,100))throw Error('Unsupported public report row');
  return {label:r.label,value:r.value,date:r.date};
 });
 return {title:result.title,source:result.source,docs:result.docs,retrievedAt:result.retrievedAt,asOf:bounded(result.asOf,100)?result.asOf:null,attribution:bounded(result.attribution,512)?result.attribution:null,rows};
}
export function csvEvidence(result,Papa){
 const report=normalizeEvidence(result);
 const fields=['label','value','date','source','retrievedAt','sourceUrl'];
 const data=report.rows.map(r=>[r.label,r.value,r.date,report.source,report.retrievedAt,report.docs]);
 if(!Papa||typeof Papa.unparse!=='function')throw Error('CSV library unavailable');
 return Papa.unparse({fields,data},{escapeFormulae:true,newline:'\r\n'});
}
export async function zipEvidence(result,Papa,JSZip,type='blob'){
 const report=normalizeEvidence(result);
 if(typeof JSZip!=='function')throw Error('ZIP library unavailable');
 const zip=new JSZip();
 zip.file('public-context.json',JSON.stringify(report,null,2));
 zip.file('public-context.csv',csvEvidence(report,Papa));
 zip.file('SOURCE.txt',[report.title,report.source,report.docs,'Retrieved: '+report.retrievedAt,'Data as of: '+(report.asOf||'not supplied'),report.attribution||'','Public source sample; not an official safety warning or executable quote. No visitor request metadata in this export.'].join('\n'));
 return zip.generateAsync({type,compression:'DEFLATE'});
}
function loadScript(path,check){
 if(check())return Promise.resolve();
 if(scripts.has(path))return scripts.get(path);
 const task=new Promise((resolve,reject)=>{
  const el=document.createElement('script');let done=false;
  const finish=(ok)=>{if(done)return;done=true;clearTimeout(timer);el.onload=null;el.onerror=null;if(ok&&check())resolve();else{el.remove();reject(Error('Local export library unavailable'));}};
  const timer=setTimeout(()=>finish(false),10000);
  el.src=path;el.async=true;el.onload=()=>finish(true);el.onerror=()=>finish(false);document.head.appendChild(el);
 });
 scripts.set(path,task);
 task.catch(()=>scripts.delete(path));
 return task;
}
export async function browserExport(result,kind){
 // Only explicit click calls this function. Same-origin pinned static libraries, no data upload.
 if(typeof window==='undefined'||typeof document==='undefined')throw Error('Browser required');
 await loadScript('/vendor/papaparse-5.5.3.min.js',()=>typeof window.Papa?.unparse==='function');
 let blob,name;
 if(kind==='csv'){blob=new Blob([csvEvidence(result,window.Papa)],{type:'text/csv;charset=utf-8'});name='public-context.csv';}
 else if(kind==='zip'){
   await loadScript('/vendor/jszip-3.10.1.min.js',()=>typeof window.JSZip==='function');
   blob=await zipEvidence(result,window.Papa,window.JSZip);name='public-context.zip';
 }else throw Error('Unsupported export');
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);try{a.click();}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);}
}
