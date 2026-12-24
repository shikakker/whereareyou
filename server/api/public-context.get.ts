import { createPublicContext } from '../utils/publicContext.mjs'
const getContext = createPublicContext()
export default defineEventHandler(async event => {
  setHeader(event,'Cache-Control','private, no-store')
  const query = getQuery(event)
  if (Object.keys(query).length !== 1 || typeof query.source !== 'string' || !['quakes','fx','population','train','alerts','postcode','wiki','tides','museums','elevation'].includes(query.source)) throw createError({statusCode:400,statusMessage:'Unsupported source'})
  try {return await getContext(query.source)} catch {throw createError({statusCode:502,statusMessage:'Public data unavailable'})}
})

