export type McpResult={title:string,rows:Array<{label:string,value:string,date:string}>,asOf:string|null,source:string,docs:string,retrievedAt:string};
export function normalizeMcpResult(id:string,result:unknown):Omit<McpResult,'source'|'docs'|'retrievedAt'>;
export function createPublicMcp(options?:{fetchImpl?:typeof fetch,now?:()=>number}):(id:unknown)=>Promise<McpResult>;
