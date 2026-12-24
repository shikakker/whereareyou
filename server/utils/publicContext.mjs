const providers = Object.freeze({
  quakes: { url:'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson', ttl:60000, source:'USGS', docs:'https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php' },
  fx: { url:'https://api.frankfurter.dev/v2/rate/EUR/USD', ttl:600000, source:'Frankfurter', docs:'https://frankfurter.dev/' },
  population: { url:'https://api.worldbank.org/v2/country/FIN/indicator/SP.POP.TOTL?format=json&mrv=5', ttl:600000, source:'World Bank', docs:'https://datahelpdesk.worldbank.org/knowledgebase/articles/898581' },
  train: { url:'https://transport.opendata.ch/v1/stationboard?station=Bern&limit=5', ttl:60000, source:'Swiss Transport API', docs:'https://transport.opendata.ch/docs.html' },
});
const text=(s,n=120)=>typeof s==='string'&&s.length>0&&s.length<=n?s:null;
const finite=(x)=>typeof x==='number'&&Number.isFinite(x);
const isoDate=(s)=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)?s:null;
export function parseContext(id, payload) {
  if(id==='quakes') {
    if(payload?.type!=='FeatureCollection'||!Array.isArray(payload.features)||payload.features.length>2000||!finite(payload.metadata?.generated))throw Error('Schema');
    const rows=payload.features.map(f=>f?.properties).filter(x=>finite(x?.mag)&&finite(x?.time)&&text(x?.place)).sort((a,b)=>b.time-a.time).slice(0,5).map(x=>({label:x.place,value:'M'+x.mag.toFixed(1),date:new Date(x.time).toISOString()}));
    return {title:'Global M4.5+ earthquakes, last day',rows,asOf:new Date(payload.metadata.generated).toISOString()};
  }
  if(id==='fx') {
    if(payload?.base!=='EUR'||payload?.quote!=='USD'||!finite(payload.rate)||payload.rate<=0||!isoDate(payload.date))throw Error('Schema');
    return {title:'EUR/USD reference rate (not execution quote)',rows:[{label:'1 EUR',value:payload.rate.toFixed(4)+' USD',date:payload.date}],asOf:payload.date};
  }
  if(id==='population') {
    if(!Array.isArray(payload)||!Array.isArray(payload[1]))throw Error('Schema');
    const x=payload[1].filter(r=>r?.countryiso3code==='FIN'&&r?.indicator?.id==='SP.POP.TOTL'&&finite(r.value)&&r.value>=0&&/^\d{4}$/.test(r.date)).sort((a,b)=>b.date.localeCompare(a.date))[0];
    if(!x)throw Error('No data');
    return {title:'Finland — public population indicator',rows:[{label:'Population',value:String(x.value),date:x.date}],asOf:x.date};
  }
  if(id==='train') {
    if(!Array.isArray(payload?.stationboard))throw Error('Schema');
    const rows=payload.stationboard.slice(0,5).filter(x=>text(x?.to)&&text(x?.stop?.departure)&&text(x?.category,24)).map(x=>({label:x.to,value:x.category+' '+(text(x.number,24)||''),date:x.stop.departure}));
    return {title:'Bern — public departure board',rows,asOf:null};
  }
  throw Error('Unsupported source');
}
async function boundedJSON(response) {
  if(!response.ok||!response.body)throw Error('Unavailable');
  const ct=response.headers.get('content-type')||'';
  if(!ct.includes('json'))throw Error('Schema');
  const limit=512*1024;
  if(Number(response.headers.get('content-length'))>limit)throw Error('Too large');
  const reader=response.body.getReader(), decoder=new TextDecoder();
  let length=0, data='';
  try {
    for(;;) { const result=await reader.read(); if(result.done)break;
      length+=result.value.byteLength;if(length>limit)throw Error('Too large');
      data+=decoder.decode(result.value,{stream:true});
    }
    data+=decoder.decode();return JSON.parse(data);
  } finally { await reader.cancel().catch(()=>{});reader.releaseLock(); }
}
export function createPublicContext({fetchImpl=globalThis.fetch,now=Date.now}={}) {
  const cache=new Map(), busy=new Map();
  return async function getContext(id) {
    if(typeof id!=='string'||!Object.hasOwn(providers,id))throw Error('Unsupported source');
    const provider=providers[id], hit=cache.get(id);if(hit&&hit.expires>now())return hit.value;
    if(busy.has(id))return busy.get(id);
    const task=(async()=>{
      const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),8000);
      try {
        const response=await fetchImpl(provider.url,{headers:{Accept:'application/json'},redirect:'error',signal:controller.signal,credentials:'omit'});
        const data=parseContext(id,await boundedJSON(response));
        const value={...data,source:provider.source,docs:provider.docs,retrievedAt:new Date(now()).toISOString()};
        cache.set(id,{value,expires:now()+provider.ttl});return value;
      } finally {clearTimeout(timer);}
    })();
    busy.set(id,task);
    try{return await task;}finally{busy.delete(id);}
  };
}

