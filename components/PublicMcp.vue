<script setup lang="ts">
import type { McpResult } from '../server/utils/publicMcp.mjs'
const cards=[{id:'swiss-route',label:'Bern → Zürich HB connections'},{id:'historic-fx',label:'Historical 100 EUR → CHF (ECB)'},{id:'basel-station',label:'Basel SBB station reference'},{id:'basel-arrivals',label:'Basel SBB arrivals'},{id:'ecb-provider',label:'ECB provider coverage'},{id:'trip-data',label:'Example 7-day mobile data estimate'},{id:'brussels-venues',label:'Brussels public venue sample'}]
const result=ref<McpResult|null>(null)
const busy=ref(false)
const error=ref('')
let current:AbortController|null=null
async function requestFeature(id:string){
 if(busy.value)return
 const prev=new AbortController();current=prev;busy.value=true;result.value=null;error.value=''
 try{const data=await $fetch<McpResult>('/api/public-mcp',{query:{feature:id},signal:prev.signal,cache:'no-store'});if(current===prev)result.value=data}
 catch{if(current===prev)error.value='Public MCP unavailable or unexpected provider response. Try later.'}
 finally{if(current===prev){current=null;busy.value=false}}
}
function clear(){const old=current;current=null;old?.abort();busy.value=false;result.value=null;error.value=''}
onBeforeUnmount(clear)
</script>
<template>
 <section class="mcp-context" aria-labelledby="public-mcp-title">
  <h2 id="public-mcp-title">Public MCP context</h2>
  <p>Seven read-only MCP feature calls across four documented MCP providers with fixed public inputs. No location, network address, credentials or other visitor data is sent upstream.</p>
  <div class="mcp-actions">
   <button v-for="card in cards" :key="card.id" type="button" :disabled="busy" @click="requestFeature(card.id)">{{card.label}}</button>
   <button v-if="busy||error||result" type="button" @click="clear">Clear / cancel</button>
  </div>
  <p v-if="busy" role="status">Reading public MCP…</p>
  <p v-if="error" role="alert">{{error}}</p>
  <div v-if="result" aria-live="polite">
   <h3>{{result.title}}</h3>
   <p v-if="!result.rows.length">No matching entries returned. See provider for the current timetable.</p>
   <ul><li v-for="(row,i) in result.rows" :key="i">{{row.label}} — {{row.value}} · {{row.date}}</li></ul>
   <p>Source: <a :href="result.docs" rel="noopener noreferrer" target="_blank">{{result.source}}</a> · Retrieved {{result.retrievedAt}}</p>
   <PublicEvidenceExport :result="result" />
  </div>
 </section>
</template>
<style scoped>
.mcp-context {max-width:620px;width:100%;margin:1rem auto;padding:1rem;box-sizing:border-box;background:var(--bg);color:var(--fg);border:1px solid #8886;border-radius:16px;position:relative;line-height:1.55}
.mcp-actions {display:flex;flex-wrap:wrap;gap:.5rem}
button {border:1px solid currentColor;border-radius:10px;padding:.65rem;background:var(--bg);color:var(--fg);font:inherit;cursor:pointer}
button:focus-visible,a:focus-visible {outline:3px solid var(--primary);outline-offset:3px}
button:disabled {opacity:.55;cursor:wait}
</style>
