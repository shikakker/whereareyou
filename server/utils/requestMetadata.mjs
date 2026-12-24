// Request metadata is approximate and untrusted; no external lookup.
const missing = '-';
/** @param {unknown} header */
export function safeCity(header) {
  if (typeof header !== 'string' || !header || header.length > 512) return missing;
  try {
    const value = decodeURIComponent(header).trim();
    if (!value || value.length > 128 || /[\p{Cc}\p{Cf}]/u.test(value)) return missing;
    return value;
  } catch { return missing; }
}
/** @param {string} value */
function isIPv4(value) {
  const fields=value.split('.');
  return fields.length===4 && fields.every(part=>/^(0|[1-9]\d{0,2})$/.test(part)&&Number(part)<=255);
}
/** @param {string} value */
function isIPv6(value) {
  if (!value.includes(':') || !/^[0-9a-fA-F:.]+$/.test(value)) return false;
  let v=value;
  if(v.includes('.')) {
    const i=v.lastIndexOf(':');
    if(i<0 || !isIPv4(v.slice(i+1))) return false;
    v=v.slice(0,i+1)+'0:0';
  }
  const halves=v.split('::');
  if(halves.length>2)return false;
  const groups=halves.flatMap(part=>part===''?[]:part.split(':'));
  return groups.every(part=>/^[0-9a-fA-F]{1,4}$/.test(part)) &&
    (halves.length===2 ? groups.length<8 : groups.length===8);
}
/** @param {unknown} header */
export function safeForwardedIP(header) {
  if(typeof header!=='string'||header.length>2048)return missing;
  const first=header.split(',')[0].trim();
  return isIPv4(first)||isIPv6(first)?first:missing;
}

