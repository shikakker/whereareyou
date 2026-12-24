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

