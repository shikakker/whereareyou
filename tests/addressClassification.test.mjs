import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyAddress } from '../server/utils/addressClassification.mjs';
test('local library classification of synthetic address syntax only',()=>{
 assert.deepEqual(classifyAddress('127.0.0.1'),{family:'IPv4',range:'Loopback'});
 assert.deepEqual(classifyAddress('10.0.0.1'),{family:'IPv4',range:'Private address class'});
 assert.deepEqual(classifyAddress('100.64.0.1'),{family:'IPv4',range:'Carrier-grade NAT range'});
 assert.deepEqual(classifyAddress('::1'),{family:'IPv6',range:'Loopback'});
 assert.deepEqual(classifyAddress('fd00::1'),{family:'IPv6',range:'Unique local IPv6'});
 assert.deepEqual(classifyAddress('::ffff:192.0.2.1'),{family:'IPv6',range:'IPv4-mapped IPv6'});
 for(const v of ['001.1.1.1','fe80::1%eth0','not an ip',null])assert.deepEqual(classifyAddress(v),{family:'Unknown',range:'Unknown'});
});
