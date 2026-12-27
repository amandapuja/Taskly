const $=id=>document.getElementById(id)
export async function local(action,data={},code=sessionStorage.getItem('taskly.code')){
 if(!code)throw Error('Hubungkan laptop terlebih dahulu.')
 let r
 try{r=await fetch('http://127.0.0.1:17846/'+action,{method:'POST',headers:{'Content-Type':'application/json','X-Taskly-Token':code},body:JSON.stringify(data),signal:AbortSignal.timeout(190000)})}
 catch{throw Error('Periksa penghubung Taskly dan izin jaringan lokal browser.')}
 if(r.status===403)throw Error('Kode laptop tidak sesuai.')
 const result=await r.json()
 if(!r.ok)throw Error(result.error)
 return result
}
export const panel='<details><summary>Bot di laptop · Vexa & Ollama</summary><p>Jalankan <a href="https://github.com/amandapuja/Taskly/tree/main/local" target="_blank" rel="noopener">penghubung Taskly ↗</a> di laptop ini. Host mungkin perlu menerima bot. Bot tetap di rapat jika tab ditutup.</p><label>Kode laptop<input id="pair" type="password" autocomplete="off"></label><button class="secondary" id="checkLocal">Hubungkan</button><button class="primary" id="inviteLocal">Undang Vexa</button><button class="secondary" id="stopLocal">Keluarkan bot</button><small role="status" id="localState"></small><textarea id="previewLocal" readonly placeholder="Transkrip Vexa"></textarea><button class="secondary" id="importLocal">Tambahkan ke catatan</button></details>'
export function bindLocal(){
 let job=JSON.parse(sessionStorage.getItem('taskly.job')||'null'),timer,closed=false
 const msg=$('localState'),preview=$('previewLocal'),join=$('inviteLocal'),stop=$('stopLocal')
 $('pair').value=sessionStorage.getItem('taskly.code')||''
 function buttons(){join.disabled=!!job;stop.disabled=!job}
 buttons()
 async function poll(){
  const active=job
  if(closed||!active)return
  try{
   const result=await local('read',active)
   if(active!==job||closed)return
   if(result.text)preview.value=result.text
   msg.textContent='Vexa · '+result.status
   if(['completed','failed','ended'].includes(result.status)){clear();return}
  }catch(e){msg.textContent=e.message}
  if(!closed&&active===job)timer=setTimeout(poll,8000)
 }
 function clear(){job=null;clearTimeout(timer);sessionStorage.removeItem('taskly.job');buttons()}
 if(job){msg.closest('details').open=true;poll()}
 $('checkLocal').onclick=async()=>{
  const code=$('pair').value.trim()
  try{
   const r=await local('status',{},code)
   sessionStorage.setItem('taskly.code',code)
   msg.textContent='Laptop terhubung · Vexa '+(r.bot?'siap':'belum aktif')+' · Ollama '+(r.ai?'siap':'belum aktif')
  }catch(e){msg.textContent=e.message}
 }
 join.onclick=async()=>{
  if(!$('consent').checked){msg.textContent='Minta persetujuan semua peserta dahulu.';return}
  join.disabled=true
  try{
   job=await local('join',{url:$('extUrl').value.trim(),passcode:$('zoomPw').value,consent:true})
   sessionStorage.setItem('taskly.job',JSON.stringify(job))
   preview.value='';msg.textContent='Undangan dikirim. Tunggu persetujuan host.';poll()
  }catch(e){msg.textContent=e.message}finally{buttons()}
 }
 stop.onclick=async()=>{
  stop.disabled=true
  try{
   const active=job
   await local('stop',active);clear()
   msg.textContent='Bot dihentikan.'
   const result=await local('read',active).catch(()=>null)
   if(!job&&result?.text)preview.value=result.text
  }catch(e){msg.textContent=e.message}finally{buttons()}
 }
 $('importLocal').onclick=()=>{
  const target=$('outsideText')
  if(preview.value&&!target.value.includes(preview.value))target.value=[target.value,preview.value].filter(Boolean).join('\n')
 }
 return ()=>{closed=true;clearTimeout(timer)}
}
