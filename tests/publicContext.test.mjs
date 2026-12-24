import test from 'node:test';
import assert from 'node:assert/strict';
import { parseContext,createPublicContext } from '../server/utils/publicContext.mjs';
test('four public schemas',()=>{
 const q=parseContext('quakes',{type:'FeatureCollection',metadata:{generated:1},features:[{properties:{mag:4.7,time:1,place:'Example'}}]});assert.equal(q.rows[0].value,'M4.7');
 assert.equal(parseContext('fx',{base:'EUR',quote:'USD',rate:1.12345,date:'2026-01-01'}).rows[0].value,'1.1235 USD');
 assert.equal(parseContext('population',[{},[{countryiso3code:'FIN',indicator:{id:'SP.POP.TOTL'},value:10,date:'2025'}]]).rows[0].value,'10');
 assert.equal(parseContext('train',{stationboard:[{to:'Example',category:'IC',number:'1',stop:{departure:'2026-01-01T10:00:00+0100'}}]}).rows[0].label,'Example');
});
test('malformed and unrecognized payload rejected',()=>{
 for(const id of ['quakes','fx','population','train','__proto__']) assert.throws(()=>parseContext(id,{}));
});
test('fixed source, isolated headers and cache; no network',async()=>{
 let calls=0;
 const get=createPublicContext({fetchImpl:async(url,options)=>{
  calls++;assert.equal(url,'https://api.frankfurter.dev/v2/rate/EUR/USD');assert.deepEqual(options.headers,{Accept:'application/json'});assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error');
  return new Response(JSON.stringify({base:'EUR',quote:'USD',rate:1.1,date:'2026-01-01'}),{headers:{'Content-Type':'application/json'}});
 },now:()=>1});
 await assert.rejects(get('https://invalid.example'));const [a,b]=await Promise.all([get('fx'),get('fx')]);assert.equal(a,b);await get('fx');assert.equal(calls,1);
});


test('three new public source parsers; no arbitrary location fields',()=>{
 const alerts=parseContext('alerts',{type:'FeatureCollection',features:[{properties:{event:'Example storm notice',severity:'Moderate',effective:'2026-01-01T10:00:00Z',description:'Not displayed',sender:'Not displayed'}}]});
 assert.equal(alerts.rows[0].value,'Moderate');
 assert.equal(alerts.rows[0].label,'Example storm notice');
 const postal=parseContext('postcode',{status:200,result:{postcode:'SW1A 0AA',country:'England',region:'London',admin_district:'Westminster',latitude:51,longitude:0}});
 assert.equal(postal.rows.length,3);assert.equal(postal.rows[2].value,'Westminster');
 assert.equal(JSON.stringify(postal).includes('latitude'),false);
 const wiki=parseContext('wiki',{pages:[{title:'Paris (other)',key:'Paris_(other)',description:'wrong'},{title:'Paris',key:'Paris',description:'Capital city of France'}]});
 assert.equal(wiki.rows[0].value,'Capital city of France');
 assert.throws(()=>parseContext('postcode',{status:200,result:{postcode:'OTHER'}}));
 assert.throws(()=>parseContext('wiki',{pages:[{title:'Other',key:'Other',description:'wrong'}]}));
 assert.throws(()=>parseContext('alerts',{type:'FeatureCollection',features:[{properties:{event:'x',severity:'x',effective:'invalid'}}]}));
});
test('new sources fixed endpoints & only static request headers; failures cool down',async()=>{
 let time=1000;const actual=[];let fail=false;
 const get=createPublicContext({now:()=>time,fetchImpl:async(url,options)=>{
   actual.push([url,options]);assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error');
   if(fail)return new Response('limit',{status:429});
   const content=url.includes('weather.gov')?{type:'FeatureCollection',features:[]}:url.includes('postcodes.io')?{status:200,result:{postcode:'SW1A 0AA',country:'England',region:'London',admin_district:'Westminster'}}:{pages:[{title:'Paris',key:'Paris',description:'Capital city of France'}]};
   return new Response(JSON.stringify(content),{headers:{'Content-Type':'application/json'}});
 }});
 await get('alerts');await get('postcode');await get('wiki');
 assert.deepEqual(actual.map(x=>x[0]),['https://api.weather.gov/alerts/active?area=NY','https://api.postcodes.io/postcodes/SW1A0AA','https://en.wikipedia.org/w/rest.php/v1/search/title?q=Paris&limit=5']);
 assert.deepEqual(Object.keys(actual[0][1].headers).sort(),['Accept','User-Agent']);
 assert.deepEqual(Object.keys(actual[1][1].headers),['Accept']);
 assert.equal(actual[2][1].headers['User-Agent'].includes('github.com/shikakker/whereareyou'),true);
 time+=120001;fail=true;await assert.rejects(get('alerts'));await assert.rejects(get('alerts'));assert.equal(actual.length,4);
});

test('three new public source parsers: tide predictions, museum tags, elevation',()=>{
 const tide=parseContext('tides',{predictions:[{t:'2026-01-01 10:00',v:'1.2',type:'H'}]});assert.equal(tide.rows[0].value,'1.2 m above MLLW');
 const museums=parseContext('museums',{osm3s:{timestamp_osm_base:'2026-01-01T10:00:00Z'},elements:[{type:'node',tags:{tourism:'museum',name:'Example Museum',phone:'redacted'}},{type:'node',tags:{tourism:'museum',name:'Example Museum'}}]});assert.equal(museums.rows.length,1);assert.equal(JSON.stringify(museums).includes('phone'),false);
 const elevation=parseContext('elevation',{results:[{latitude:41.16,longitude:-8.63,elevation:123}]});assert.equal(elevation.rows[0].value,'123 m');
 assert.throws(()=>parseContext('elevation',{results:[{latitude:1,longitude:1,elevation:123}]}));
 assert.throws(()=>parseContext('tides',{predictions:[{t:'invalid',v:'NaN',type:'X'}]}));
 assert.throws(()=>parseContext('museums',{elements:new Array(6),osm3s:{timestamp_osm_base:'2026'}}));
});
test('new provider endpoints fixed, no arbitrary location, response cache',async()=>{
 const actual=[];const get=createPublicContext({now:()=>1,fetchImpl:async(url,options)=>{
 actual.push(url);assert.equal(options.credentials,'omit');
 const x=url.includes('tidesandcurrents')?{predictions:[{t:'2026-01-01 10:00',v:'1.2',type:'H'}]}:url.includes('overpass')?{osm3s:{timestamp_osm_base:'2026-01-01T10:00:00Z'},elements:[]}:{results:[{latitude:41.16,longitude:-8.63,elevation:123}]};
 return new Response(JSON.stringify(x),{headers:{'Content-Type':'application/json'}});
 }});
 await get('tides');await get('museums');await get('elevation');await get('elevation');assert.equal(actual.length,3);
 assert.equal(actual[0].includes('station=9414290'),true);assert.equal(decodeURIComponent(actual[1]).includes('out tags 5;'),true);assert.equal(actual[2],'https://api.open-elevation.com/api/v1/lookup?locations=41.16,-8.63');
});
