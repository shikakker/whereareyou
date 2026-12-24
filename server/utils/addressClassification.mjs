import ipaddr from '../vendor/ipaddr-v2.2.0.cjs';
import { safeForwardedIP } from './requestMetadata.mjs';
const ranges=Object.freeze({
 unicast:'Unicast address class',private:'Private address class',loopback:'Loopback',linkLocal:'Link-local',
 carrierGradeNat:'Carrier-grade NAT range',multicast:'Multicast',reserved:'Reserved range',
 unspecified:'Unspecified',broadcast:'Broadcast',ipv4Mapped:'IPv4-mapped IPv6',
 uniqueLocal:'Unique local IPv6',rfc6145:'IPv4-translatable IPv6',rfc6052:'IPv4-embedded IPv6',
 '6to4':'6to4 IPv6',teredo:'Teredo IPv6',benchmarking:'Benchmarking range',
 documentation:'Documentation range',discard:'Discard-only range',as112:'AS112 range',amt:'AMT range',
});
export function classifyAddress(raw) {
 const ip=safeForwardedIP(raw);
 if(ip==='-')return {family:'Unknown',range:'Unknown'};
 try {
  const x=ipaddr.parse(ip);
  const family=x.kind()==='ipv4'?'IPv4':'IPv6';
  const key=x.range();
  return {family,range:Object.hasOwn(ranges,key)?ranges[key]:'Special-use range'};
 } catch {return {family:'Unknown',range:'Unknown'};}
}
