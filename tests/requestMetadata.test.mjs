import test from 'node:test';
import assert from 'node:assert/strict';
import { safeCity, safeForwardedIP } from '../server/utils/requestMetadata.mjs';

test('city is decoded safely or marked unknown',()=>{
 assert.equal(safeCity('New%20York'),'New York');
 assert.equal(safeCity('%E2%98%83'),'☃');
 for(const v of [undefined,'','%','%zz','%E0%A4%A','%00x','%E2%80%AEhidden','a'.repeat(513)]) assert.equal(safeCity(v),'-');
});
test('address is only a bounded single unverified IP header value',()=>{
 for(const [v,out] of [['192.0.2.1, 198.51.100.10','192.0.2.1'],['2001:db8::1','2001:db8::1'],['::ffff:192.0.2.1','::ffff:192.0.2.1'],['::','::'],['2001:0db8:0000:0000:0000:0000:0000:0001','2001:0db8:0000:0000:0000:0000:0000:0001']]) assert.equal(safeForwardedIP(v),out);
 for(const v of [undefined,'unknown','12345','256.0.0.1','001.1.1.1','a::b::c','a:',':::','1:2:3:4:5:6:7:8::','fe80::1%eth0','x'.repeat(2049),'192.0.2.1\nabc']) assert.equal(safeForwardedIP(v),'-');
});

