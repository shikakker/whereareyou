# WhereAreYou — privacy-first public context utility

Nuxt 3 + Nitro, built for Vercel Edge. Inspect approximate hosting-proxy request metadata only after pressing Show. The device's GPS is never requested. IP-derived city/address is not identity or precise location. Clear removes the visible result; server hosting logs and platform policies are outside this app's control.

## Current development branch

`research/whereareyou-privacy-ci` is an isolated GitHub Actions branch. Its automatic Vercel deployment is disabled in branch-specific vercel.json. Main and the production domain are not updated by this branch. An earlier protected Vercel Preview for commit 1a2ba278 exists; it is not a newer public landing page and does not contain the latest integration work.

## Features
- Explicit self-request metadata display, safe syntax classification via vendored MIT ipaddr.js 2.2.0. No external IP lookup, no GPS, no tracking.
- Ten fixed public REST cards: USGS earthquake summary, Frankfurter reference FX, World Bank population, Swiss public departures, NWS notices, Postcodes.io public postcode area, Wikimedia public place reference, NOAA CO-OPS public tides, Overpass public museum sample, Open-Elevation fixed public example. No visitor location/headers sent to providers.
- Seven read-only MCP tool features across four documented public endpoints: Swiss transport route, station reference and arrival board; Frankfurter historical reference conversion and provider coverage; OsmO fixed example mobile data estimate; Sway public Brussels venue sample. Actual JSON-RPC lifecycle and strict output parser; not seven different MCP servers. The rest of the 10-MCP target remains research.
- Download only the selected public result as CSV (PapaParse 5.5.3 MIT, spreadsheet formula protection) or evidence ZIP (JSZip 3.10.1 MIT option with JSON/CSV/source note). No request metadata, credentials or user files are included. Three vendored OSS libraries in this branch; not ten.
- Explicit user action only; bounded fixed URLs/arguments, timeout, response size caps, per-process cache and cooldown. No arbitrary user-supplied URLs, no third-party account, no auto refreshing.
- Shared provider fair-use quotas apply. Per-process caches are not a global usage cap. Review terms and account-wide usage before any public release. No claim that every external source is free/unlimited or currently available. Fixtures simulate sources, while previously confirmed neutral Wikipedia public response schema is separately recorded.

## Native desktop companion (research)

See [desktop/README.md](desktop/README.md) for a separate offline, native Windows/macOS address-review tool and guarded CI. It is not the full web application in a webview. No native downloadable release is claimed before successful builds and an independently approved free artifact-storage entitlement.

## Setup and checks

Use Node compatible with the Nuxt 3.2.2 lockfile; the isolated public CI uses standard Ubuntu:
```sh
npm exec --yes --package=pnpm@7.33.7 -- pnpm install --frozen-lockfile --ignore-scripts
node --test tests/*.test.mjs
npm run build
npm run dev
```
OsmO estimate and Sway venue schemas have been confirmed by neutral public gateway calls. Direct browser-to-Nuxt-to-remote flow has not been live-tested. No service credentials are required for these fixed public lookup features. Do not run external requests or disclose network metadata in an unauthorised context. Current Actions run must be checked before release; passing fixtures and build do not prove live provider/browser operation.

## Sources and licenses
See each result's source link and attribution. Third-party library distributions and licenses remain in server/vendor and public/vendor. PapaParse MIT, JSZip dual MIT/GPLv3 (MIT selected), ipaddr.js MIT. Public source rights remain separate. No original project license inferred; confirm before redistribution.
