import {listen,engines} from './audio.mjs'
const $=id=>document.getElementById(id)
export function outside(root,brand,done){
 let display,mic,rec,stopping,closed=false
 root.innerHTML='<div class="studio"><header class="frame top">'+brand+'<a href="#meet" class="secondary">Rapat Taskly</a></header><main class="frame external"><div class="box"><small>RAPAT EKSTERNAL</small><h2>Catat dari aplikasi lain</h2><p>Buka rapat di tab terpisah. Pilih tab itu saat berbagi dan centang <b>Bagikan audio tab</b>. Biarkan tab Taskly tetap terbuka.</p><label>Tautan Google Meet, Zoom, atau Teams<input id="extUrl" type="url" placeholder="https://meet.google.com/…"></label><label>Kode akses Zoom atau Teams jika tautan belum memuatnya<input id="zoomPw" type="password" autocomplete="off"></label><button class="secondary" id="openLink">Buka rapat ↗</button>'+engines+'<label class="inline"><input type="checkbox" id="includeMic" checked> Sertakan mikrofon saya</label><label class="inline"><input type="checkbox" id="consent"> Semua peserta setuju untuk ditranskripsikan.</label><button class="primary" id="capture">Pilih tab & mulai transkrip</button><small id="audioState" role="status">Gunakan Chrome atau Edge di komputer. Untuk aplikasi desktop, pilih audio sistem jika tersedia.</small><details><summary>Layanan bot cloud</summary><p id="botState">Memeriksa layanan…</p><div id="botOpts" hidden><label>Kode operator Taskly<input type="password" id="operator" autocomplete="off"></label><button class="secondary" id="dispatch">Undang ke rapat</button><label>ID bot<input id="job"></label><button class="secondary" id="pollBot">Ambil transkrip</button></div></details></div><div class="box"><h3>Transkrip langsung</h3><textarea id="outsideText" placeholder="Hasil dikte akan muncul di sini. Anda bisa menyunting teks sebelum ditinjau."></textarea><button class="primary" id="finishExt">Tinjau di Catatan rapat →</button></div></main></div>'
 const status=$('audioState'),text=$('outsideText')
 function link(){
  const u=new URL($('extUrl').value)
  if(u.protocol!=='https:'||u.username||u.password||!/(^|\.)(meet\.google\.com|teams\.microsoft\.com|teams\.live\.com|zoom\.us|zoom\.com)$/.test(u.hostname))throw Error()
  if(/\.?(zoom\.us|zoom\.com)$/.test(u.hostname)&&!u.searchParams.has('pwd')&&$('zoomPw').value)u.searchParams.set('pwd',$('zoomPw').value)
  return u.href
 }
 $('openLink').onclick=()=>{try{window.open(link(),'_blank','noopener,noreferrer')}catch{status.textContent='Periksa tautan rapat Anda.'}}
 const release=()=>[display,mic].forEach(s=>s?.getTracks().forEach(t=>t.stop()))
 async function stop(){
  if(stopping)return stopping
  if(rec){
   const button=$('capture');button.disabled=true
   status.textContent='Menyelesaikan transkrip…'
   stopping=rec.stop();release();await stopping;rec=null;stopping=null;button.disabled=false
  }else release()
  if(!closed){$('capture').textContent='Pilih tab & mulai transkrip';if(status.textContent.startsWith('Menyelesaikan'))status.textContent='Perekaman selesai.'}
 }
 $('capture').onclick=async()=>{
  if(rec)return stop()
  if(!$('consent').checked){status.textContent='Minta persetujuan semua peserta dahulu.';return}
  const btn=$('capture');btn.disabled=true
  try{
   display=await navigator.mediaDevices.getDisplayMedia({video:true,audio:true,selfBrowserSurface:'exclude'})
   if(!display.getAudioTracks().length)throw Error('Audio tidak dibagikan. Pilih tab dan centang audio.')
   if(!closed&&$('includeMic').checked)mic=await navigator.mediaDevices.getUserMedia({audio:true}).catch(()=>null)
   if(closed){release();return}
   rec=await listen(new MediaStream([...display.getAudioTracks(),...(mic?mic.getAudioTracks():[])]),s=>{text.value+=s+'\n';text.scrollTop=text.scrollHeight},status)
   if(closed){rec.abort();release();return}
   if($('includeMic').checked&&!mic){$('includeMic').checked=false;status.textContent='Mikrofon tidak tersedia. Hanya audio tab yang dikirim.'}
   display.getVideoTracks()[0].onended=stop;btn.textContent='Hentikan transkrip'
  }catch(e){release();status.textContent=e.name==='NotAllowedError'?'Berbagi dibatalkan atau izin tidak diberikan.':e.message}
  finally{btn.disabled=false}
 }
 $('finishExt').onclick=async()=>{await stop();if(!text.value.trim()){status.textContent='Belum ada teks.';return}done(text.value.trim(),false)}
 let provider=''
 const state=$('botState')
 fetch('/api/assistant').then(r=>r.json()).then(d=>{
  if(closed)return
  $('botOpts').hidden=!d.enabled
  provider=d.provider
  if(d.enabled)$('job').value=sessionStorage.getItem('last-bot-'+provider)||''
  state.textContent=d.enabled?'Bot '+provider+' hadir sebagai peserta dan merekam rapat. Host perlu menerima bot. Simpan ID untuk mengambil transkrip setelah rapat.':'Bot belum aktif. Gunakan berbagi audio tab untuk transkripsi dengan Gemini.'
 }).catch(()=>state.textContent='Bot tidak tersedia.')
 async function request(create){
  if(create&&!$('consent').checked){state.textContent='Minta persetujuan peserta dan centang kotak persetujuan dahulu.';return}
  if(create&&!confirm('Kirim tautan dan kode rapat ke '+provider+' agar bot merekam dan menyalin audio? Layanan memakai kredit dan biaya dapat berlaku.'))return
  if(!create&&!$('job').value.trim()){state.textContent='Masukkan ID bot dari undangan.';return}
  const btn=$(create?'dispatch':'pollBot');btn.disabled=true
  try{
   const body={code:$('operator').value,...(create?{url:link()}:{id:$('job').value.trim()})}
   const data=await (await fetch('/api/assistant',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})).json()
   if(closed)return
   if(data.id){$('job').value=data.id;sessionStorage.setItem('last-bot-'+provider,data.id)}
   if(data.text&&!text.value.includes(data.text))text.value+=data.text+'\n'
   state.textContent=data.error||data.status||(data.id?'Bot diundang. Simpan ID di bawah.':'Transkrip diterima.')
  }catch{state.textContent='Periksa tautan dan jaringan.'}finally{btn.disabled=false}
 }
 $('dispatch').onclick=()=>request(true);$('pollBot').onclick=()=>request(false)
 function leave(){closed=true;rec?.abort();release()}
 window.addEventListener('pagehide',leave,{once:true})
 return ()=>{window.removeEventListener('pagehide',leave);leave()}
}