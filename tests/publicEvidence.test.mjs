import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { normalizeEvidence,csvEvidence,zipEvidence } from '../utils/publicEvidence.mjs';
const require=createRequire(import.meta.url);
const Papa=require('../public/vendor/papaparse-5.5.3.min.js');
const JSZip=require('../public/vendor/jszip-3.10.1.min.js');
const sample={title:'Public example',source:'Public source',docs:'https://example.com/public',retrievedAt:'2026-01-01T10:00:00.000Z',rows:[{label:'=CMD()',value:'+123',date:'2026-01-01',ip:'private ignored'}],ip:'private ignored',city:'private ignored'};
test('exports allowlisted public report properties only; CSV injection escaped',()=>{
 const x=normalizeEvidence(sample);assert.equal('ip' in x,false);assert.equal('city' in x,false);assert.equal('ip' in x.rows[0],false);
 const csv=csvEvidence(sample,Papa);assert.equal(csv.includes('private ignored'),false);assert.equal(csv.includes("'=CMD()"),true);assert.equal(csv.includes("'+123"),true);
 assert.throws(()=>normalizeEvidence({city:'private',ip:'private'}));assert.throws(()=>normalizeEvidence({...sample,docs:'javascript:alert(1)'}));
});
test('actual ZIP contains only named public evidence with formula-safe CSV',async()=>{
 const bytes=await zipEvidence(sample,Papa,JSZip,'uint8array');
 const zip=await JSZip.loadAsync(bytes);
 assert.deepEqual(Object.keys(zip.files).sort(),['SOURCE.txt','public-context.csv','public-context.json']);
 const json=JSON.parse(await zip.file('public-context.json').async('string'));assert.equal('ip' in json,false);
 assert.equal((await zip.file('public-context.csv').async('string')).includes("'=CMD()"),true);
 assert.equal((await zip.file('SOURCE.txt').async('string')).includes('https://example.com/public'),true);
});
