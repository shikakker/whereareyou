import { createPublicMcp } from '../utils/publicMcp.mjs'
const getMcp=createPublicMcp()
export default defineEventHandler(async event=>{
 setHeader(event,'Cache-Control','private, no-store')
 const query=getQuery(event)
 if(Object.keys(query).length!==1||typeof query.feature!=='string'||!['swiss-route','historic-fx','basel-station','basel-arrivals','ecb-provider','trip-data','brussels-venues'].includes(query.feature))throw createError({statusCode:400,statusMessage:'Unsupported MCP feature'})
 try{return await getMcp(query.feature)}catch{throw createError({statusCode:502,statusMessage:'Public MCP unavailable'})}
})
