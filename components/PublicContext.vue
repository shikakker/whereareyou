<script setup lang="ts">
import type { ContextResult } from '../server/utils/publicContext.mjs'
const cards = [
  {id:'quakes',label:'Global earthquake updates'},
  {id:'fx',label:'EUR / USD reference rate'},
  {id:'population',label:'Finland population'},
  {id:'train',label:'Bern departure board'},
  {id:'alerts',label:'New York weather notices'},
  {id:'postcode',label:'UK Parliament postal area'},
  {id:'wiki',label:'Paris place reference'},
  {id:'tides',label:'San Francisco tide predictions'},
  {id:'museums',label:'Paris museum sample'},
  {id:'elevation',label:'Public terrain elevation example'}
]
const result=ref<ContextResult|null>(null)
const busy=ref(false)
const error=ref('')
let request:AbortController|null=null
async function load(id:string) {
  if(busy.value)return
  const next = new AbortController();request=next;busy.value=true;result.value=null;error.value=''
  try {
    const data=await $fetch<ContextResult>('/api/public-context',{query:{source:id},signal:next.signal,cache:'no-store'})
    if(request===next)result.value=data
  } catch {if(request===next)error.value='Public data unavailable. Try later.'}
  finally {if(request===next){busy.value=false;request=null}}
}
function clear(){const old=request;request=null;old?.abort();busy.value=false;result.value=null;error.value=''}
onBeforeUnmount(clear)
</script>
<template>
  <section class="public-context" aria-labelledby="public-context-title">
    <h2 id="public-context-title">Public context</h2>
    <p>Ten fixed public examples, unrelated to your network metadata. No GPS, IP, address or cookies are sent upstream.</p>
    <div class="context-actions">
      <button v-for="card in cards" :key="card.id" type="button" :disabled="busy" @click="load(card.id)">{{card.label}}</button>
      <button v-if="busy || result || error" type="button" @click="clear">Clear / cancel</button>
    </div>
    <p v-if="busy" role="status">Loading public source…</p>
    <p v-if="error" role="alert">{{error}}</p>
    <div v-if="result" aria-live="polite">
      <h3>{{result.title}}</h3>
      <p v-if="!result.rows.length">No matching records in this response. For urgent weather notices, use the official NWS source.</p>
      <ul><li v-for="(row,index) in result.rows" :key="index">{{row.label}} — {{row.value}} · {{row.date}}</li></ul>
      <p>Source: <a :href="result.docs" rel="noopener noreferrer" target="_blank">{{result.source}}</a> · Retrieved {{result.retrievedAt}}</p>
      <p v-if="result.asOf">Data as of {{result.asOf}}</p>
      <p v-if="result.attribution" class="attribution">{{result.attribution}}</p>
      <PublicEvidenceExport :result="result" />
    </div>
  </section>
</template>
<style scoped>
.public-context {max-width:620px;width:100%;margin:1rem auto;padding:1rem;box-sizing:border-box;background:var(--bg);color:var(--fg);border:1px solid #8886;border-radius:16px;position:relative;line-height:1.55}
.context-actions {display:flex;flex-wrap:wrap;gap:.5rem}
button {border:1px solid currentColor;border-radius:10px;padding:.65rem;background:var(--bg);color:var(--fg);font:inherit;cursor:pointer}
button:focus-visible,a:focus-visible {outline:3px solid var(--primary);outline-offset:3px}
button:disabled {opacity:.55;cursor:wait}
li {overflow-wrap:anywhere}
</style>

