export function normalizeEvidence(result:unknown):{title:string,source:string,docs:string,retrievedAt:string,asOf:string|null,attribution:string|null,rows:Array<{label:string,value:string,date:string}>};
export function csvEvidence(result:unknown,Papa:unknown):string;
export function zipEvidence(result:unknown,Papa:unknown,JSZip:unknown,type?:string):Promise<unknown>;
export function browserExport(result:unknown,kind:'csv'|'zip'):Promise<void>;
