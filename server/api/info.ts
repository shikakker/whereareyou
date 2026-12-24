import { safeCity, safeForwardedIP } from '../utils/requestMetadata.mjs'
import { classifyAddress } from '../utils/addressClassification.mjs'

export default defineEventHandler(event => {
  setHeader(event, 'Cache-Control', 'private, no-store, max-age=0')
  setHeader(event, 'CDN-Cache-Control', 'no-store')
  setHeader(event, 'Vercel-CDN-Cache-Control', 'no-store')
  const ip = safeForwardedIP(getHeader(event, 'x-forwarded-for'))
  return {
    city: safeCity(getHeader(event, 'x-vercel-ip-city')),
    ip,
    ...classifyAddress(ip)
  }
})

