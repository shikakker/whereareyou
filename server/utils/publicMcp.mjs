const providers=Object.freeze({
  'swiss-route':{url:'https://transport.opendata.ch/mcp',server:'transport.opendata.ch',tool:'connections',args:Object.freeze({origin:'Bern',destination:'Zürich HB',limit:3}),types:{origin:'string',destination:'string',limit:'integer'},ttl:120000,cooldown:300000,source:'Opendata.ch national public timetable',docs:'https://transport.opendata.ch/mcp'},
  'historic-fx':{url:'https://mcp.frankfurter.dev/',server:'frankfurter',tool:'convert',args:Object.freeze({amount:100,from:'EUR',to:'CHF',date:'2025-01-02',provider:'ECB',details:true}),types:{amount:'number',from:'string',to:'string',date:'string',provider:'string',details:'boolean'},ttl:86400000,cooldown:300000,source:'Frankfurter / ECB reference rate',docs:'https://frankfurter.dev/mcp/'},
  'basel-station':{url:'https://transport.opendata.ch/mcp',server:'transport.opendata.ch',tool:'find_stations',args:Object.freeze({query:'Basel SBB'}),types:{query:'string'},ttl:86400000,cooldown:300000,source:'Opendata.ch public station directory',docs:'https://transport.opendata.ch/mcp'},
  'basel-arrivals':{url:'https://transport.opendata.ch/mcp',server:'transport.opendata.ch',tool:'departures',args:Object.freeze({station:'Basel SBB',arrivals:true,limit:5}),types:{station:'string',arrivals:'boolean',limit:'integer'},ttl:120000,cooldown:300000,source:'Opendata.ch national public timetable',docs:'https://transport.opendata.ch/mcp'},
  'ecb-provider':{url:'https://mcp.frankfurter.dev/',server:'frankfurter',tool:'list_providers',args:Object.freeze({query:'ECB'}),types:{query:'string'},ttl:86400000,cooldown:300000,source:'Frankfurter provider directory',docs:'https://frankfurter.dev/mcp/'},
});
const protocolVersions=new Set(['2025-03-26','2025-06-18','2025-11-25']);
const own=(x,k)=>x&&Object.hasOwn(x,k);
const finite=x=>typeof x==='number'&&Number.isFinite(x);
const safeDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const safeTime=s=>/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s);
function textResult(result){
  if(result?.isError===true||!Array.isArray(result?.content)||result.content.length!==1)throw Error('MCP tool unavailable');
  const item=result.content[0];
  if(item?.type!=='text'||typeof item.text!=='string'||item.text.length>16000)throw Error('Unsupported result shape');
  return item.text;
}
export function normalizeMcpResult(id,result){
  const body=textResult(result);
  if(id==='historic-fx'){
    const x=JSON.parse(body);
    if(!finite(x?.amount)||!finite(x?.rate)||x.rate<=0||x.rate>100||x.amount<0||x.amount>10000||Math.abs(x.amount-100*x.rate)>0.011||x.currency!=='CHF'||x.provider!=='ECB'||x.date!=='2025-01-02'||!safeDate(x.date))throw Error('Unexpected FX result');
    return {title:'Historical EUR → CHF reference conversion (not an execution quote)',rows:[{label:'100 EUR',value:x.amount.toFixed(2)+' CHF',date:x.date},{label:'ECB rate',value:String(x.rate),date:x.date}],asOf:x.date};
  }
  if(id==='swiss-route'){
    const lines=body.trim().split('\n');
    if(lines.length>100)throw Error('Unexpected route result');
    if(lines.length===1&&lines[0]==="No connection found from 'Bern' to 'Zürich HB'.")return {title:'Bern → Zürich HB public route',rows:[],asOf:null};
    if(lines[0]!=='Connections Bern → Zürich HB (times Swiss local, delays as +min):')throw Error('Unexpected route heading');
    const stationSuffix='(?:, platform [A-Za-z0-9 /-]{1,14})?(?:, \\+\\d{1,3} min)?';
    const pattern=new RegExp('^([1-3])\\. (?:Mon|Tue|Wed|Thu|Fri|Sat|Sun) (\\d{4}-\\d{2}-\\d{2}) (\\d{2}:\\d{2}) Bern'+stationSuffix+' → (\\d{2}:\\d{2}) Zürich HB'+stationSuffix+' · (\\d{1,2} h \\d{2} min|\\d{1,3} min) · (direct|\\d{1,2} changes?)$');
    const heads=lines.slice(1).filter(x=>/^\d+\./.test(x));
    if(!heads.length||heads.length>3)throw Error('Unexpected route count');
    const rows=heads.map((line,i)=>{
      const m=pattern.exec(line);
      if(!m||Number(m[1])!==i+1||!safeDate(m[2])||!safeTime(m[3])||!safeTime(m[4]))throw Error('Unexpected route row');
      return {label:'Route '+(i+1),value:m[3]+' → '+m[4]+' · '+m[5]+' · '+m[6],date:m[2]+' Swiss local time (departure date)'};
    });
    return {title:'Bern → Zürich HB scheduled times (platforms/delays omitted; verify provider before travel)',rows,asOf:null};
  }
  if(id==='basel-station'){
    const lines=body.trim().split('\n');
    if(lines.length>15)throw Error('Unexpected station count');
    const exact=lines.map(line=>/^- Basel SBB \(id (\d{5,12})(?:, [A-Za-z0-9_-]{1,24})?\)$/.exec(line)).filter(Boolean);
    if(exact.length!==1)throw Error('Expected Basel SBB station absent or ambiguous');
    return {title:'Basel SBB public station reference',rows:[{label:'Public station ID',value:exact[0][1],date:'Directory entry — revision date not supplied'}],asOf:null};
  }
  if(id==='basel-arrivals'){
    const lines=body.trim().split('\n');
    if(lines.length===1&&lines[0]==="No arrivals found for 'Basel SBB'.")return {title:'Basel SBB public arrival board',rows:[],asOf:null};
    const heading=/^Arrivals at Basel SBB, (?:Mon|Tue|Wed|Thu|Fri|Sat|Sun) (\d{4}-\d{2}-\d{2}):$/.exec(lines.shift()||'');
    if(!heading||!safeDate(heading[1])||!lines.length||lines.length>5)throw Error('Unexpected arrival board');
    const rows=lines.map(line=>{
      const parts=line.split(' · ');
      const head=/^- (\d{2}:\d{2}) ([A-Za-z0-9]{1,8})(?: ([A-Za-z0-9]{1,10}))?(?:[ \t][^\r\n]{1,130})?$/.exec(parts.shift()||'');
      if(!head||!safeTime(head[1]))throw Error('Unexpected arrival');
      const status=parts.map(p=>{
        if(p==='CANCELLED, does not run here')return 'Cancelled';
        if(/^platform [A-Za-z0-9 /-]{1,14}$/.test(p)||/^\+\d{1,3} min$/.test(p))return p;
        throw Error('Unexpected arrival metadata');
      });
      return {label:head[2]+(head[3]?' '+head[3]:''),value:head[1]+(status.length?' · '+status.join(' · '):''),date:heading[1]+' Swiss local time'};
    });
    return {title:'Basel SBB arrivals — public scheduled board (verify with provider)',rows,asOf:null};
  }
  if(id==='ecb-provider'){
    const rows=JSON.parse(body);
    if(!Array.isArray(rows)||rows.length!==1)throw Error('Unexpected provider directory');
    const x=rows[0];
    if(x?.key!=='ECB'||x.pivot_currency!=='EUR'||!Number.isSafeInteger(x.currencies)||x.currencies<1||x.currencies>1000||!['daily','weekly','monthly','quarterly','annual','yearly'].includes(x.frequency)||!(x.start_date===null||safeDate(x.start_date))||!(x.end_date===null||safeDate(x.end_date))||(x.start_date&&x.end_date&&x.start_date>x.end_date))throw Error('Unexpected ECB metadata');
    return {title:'ECB reference-rate provider coverage',rows:[{label:'Provider base',value:'EUR',date:'Directory metadata'},{label:'Published frequency',value:x.frequency,date:'Directory metadata'},{label:'Currency count',value:String(x.currencies),date:'Directory metadata'},{label:'Coverage',value:(x.start_date||'Not supplied')+' → '+(x.end_date||'Not supplied'),date:'Directory metadata'}],asOf:null};
  }
  throw Error('Unsupported MCP feature');
}
async function boundedJSON(response){
  if(!response.ok||response.headers.get('mcp-session-id'))throw Error('MCP connection unavailable');
  if((response.headers.get('content-type')||'').split(';')[0].trim().toLowerCase()!=='application/json'||!response.body)throw Error('Only documented JSON transport supported');
  const max=128*1024;if(Number(response.headers.get('content-length'))>max)throw Error('MCP response too large');
  const reader=response.body.getReader(),decoder=new TextDecoder();let bytes=0,raw='';
  try{
    for(;;){const r=await reader.read();if(r.done)break;bytes+=r.value.byteLength;if(bytes>max)throw Error('MCP response too large');raw+=decoder.decode(r.value,{stream:true});}
    return JSON.parse(raw+decoder.decode());
  }finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
}
function verifyTool(list,provider){
  if(!Array.isArray(list?.tools)||list.tools.length>100)throw Error('MCP tool directory unavailable');
  const matches=list.tools.filter(x=>x?.name===provider.tool);
  if(matches.length!==1)throw Error('Expected tool absent');
  const t=matches[0];
  if(t.annotations?.readOnlyHint!==true||t.annotations?.destructiveHint===true||t.inputSchema?.type!=='object')throw Error('Tool is not confirmed read-only');
  const props=t.inputSchema.properties;
  if(!props||typeof props!=='object'||!Object.entries(provider.types).every(([k,type])=>own(props,k)&&props[k]?.type===type))throw Error('Unexpected tool schema');
  if(t.inputSchema.required!==undefined&&(!Array.isArray(t.inputSchema.required)||!t.inputSchema.required.every(k=>own(provider.args,k))))throw Error('Unexpected required inputs');
}
export function createPublicMcp({fetchImpl=globalThis.fetch,now=Date.now}={}){
  const cache=new Map(),busy=new Map(),retry=new Map();
  return async function getMcp(id){
    if(typeof id!=='string'||!own(providers,id))throw Error('Unsupported MCP feature');
    const p=providers[id],hit=cache.get(id);if(hit&&hit.expires>now())return hit.value;
    if(busy.has(id))return busy.get(id);
    if((retry.get(id)||0)>now())throw Error('Retry later');
    const task=(async()=>{
      const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
      let version=null,seq=0;
      const send=async(method,params,notification=false)=>{
        const id=++seq;
        const headers={Accept:'application/json, text/event-stream','Content-Type':'application/json','User-Agent':'WhereAreYou-public-mcp/1.0 (https://github.com/shikakker/whereareyou)'};
        if(version)headers['MCP-Protocol-Version']=version;
        const response=await fetchImpl(p.url,{method:'POST',headers,body:JSON.stringify({jsonrpc:'2.0',method,...(!notification?{id}:{}),...(params?{params}:{})}),credentials:'omit',redirect:'error',signal:controller.signal});
        if(notification){if(response.status!==202||response.headers.get('mcp-session-id'))throw Error('MCP notification rejected');await response.body?.cancel();return;}
        const envelope=await boundedJSON(response);
        if(envelope?.jsonrpc!=='2.0'||envelope.id!==id||own(envelope,'error')||!own(envelope,'result'))throw Error('Unexpected MCP envelope');
        return envelope.result;
      };
      try{
        const init=await send('initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'whereareyou-public-context',version:'1.0.0'}});
        if(!protocolVersions.has(init?.protocolVersion)||init?.serverInfo?.name!==p.server||!own(init?.capabilities,'tools'))throw Error('Unexpected MCP server capabilities');
        version=init.protocolVersion;
        await send('notifications/initialized',undefined,true);
        const tools=await send('tools/list');
        verifyTool(tools,p);
        const result=await send('tools/call',{name:p.tool,arguments:p.args});
        const normalized=normalizeMcpResult(id,result);
        const value={...normalized,source:p.source,docs:p.docs,retrievedAt:new Date(now()).toISOString()};
        cache.set(id,{value,expires:now()+p.ttl});return value;
      }catch(error){retry.set(id,now()+p.cooldown);throw error;}finally{clearTimeout(timer);}
    })();
    busy.set(id,task);
    try{return await task;}finally{busy.delete(id);}
  };
}
