<script setup lang="ts">
import { browserExport } from '../utils/publicEvidence.mjs'
const props=defineProps<{result:unknown}>()
const pending=ref(false)
const error=ref('')
async function save(kind:'csv'|'zip'){
 if(pending.value)return
 const selected=props.result;pending.value=true;error.value=''
 try{await browserExport(selected,kind)}catch{error.value='Could not create public report. Try again.'}finally{pending.value=false}
}
watch(()=>props.result,()=>{error.value=''})
</script>
<template>
 <div class="public-export">
  <button type="button" :disabled="pending" @click="save('csv')">Download public CSV</button>
  <button type="button" :disabled="pending" @click="save('zip')">Download evidence ZIP</button>
  <p v-if="pending" role="status">Preparing local export…</p>
  <p v-if="error" role="alert">{{error}}</p>
 </div>
</template>
<style scoped>
.public-export {display:flex;flex-wrap:wrap;gap:.5rem;margin-top:1rem}
button {border:1px solid currentColor;border-radius:10px;padding:.65rem;background:var(--bg);color:var(--fg);font:inherit;cursor:pointer}
button:focus-visible {outline:3px solid var(--primary);outline-offset:3px}
</style>
