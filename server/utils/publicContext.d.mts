export type ContextResult={title:string,rows:Array<{label:string,value:string,date:string}>,asOf:string|null,source:string,docs:string,retrievedAt:string};
export function parseContext(id:string,payload:unknown):Omit<ContextResult,'source'|'docs'|'retrievedAt'>;
export function createPublicContext(options?:{fetchImpl?:typeof fetch,now?:()=>number}):(id:unknown)=>Promise<ContextResult>;
