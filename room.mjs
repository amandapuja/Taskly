import {collaboration} from './collab.mjs'
const $=id=>document.getElementById(id)
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('')
function library(){
 if(window.Peer)return Promise.resolve()
 return new Promise((ok,no)=>{
  const s=document.createElement('script')
  s.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js'
  s.integrity='sha384-x0YgkOr/3UOZP2CRDxGW9e0Q+2Qjyr3uJrm4xU32Y7ZCNAo7Cc7bjhrZMi/dwczu'
  s.crossOrigin='anonymous';s.onload=ok;s.onerror=()=>no(Error('Gagal memuat layanan rapat. Periksa jaringan.'))
  document.head.append(s)
 })
}
export function room(root,brand,toast,project,save,finish){
 const code=location.hash.split('/')[1],host=!code,id=code||crypto.randomUUID()
 const link=location.origin+location.pathname+'#meet/'+id
 let teamPanel,peer,stream,rec,timer,dead=false,active=false,typing=false,lines=[],people={},secret,me,server,attempt=0
 const guests=new Map(),calls=new Map(),videos=new Map()
 root.innerHTML='<div class="studio"><header class="frame top">'+brand+'<a class="secondary" href="#note">Catatan rapat</a></header><main class="frame"><form id="lobby" class="box"><small>TASKLY MEET</small><h2>'+(host?'Buat ruang rapat':'Gabung ke rapat')+'</h2><p>'+(host?'Bagikan tautan dan kata sandi secara terpisah setelah masuk. Tetap di ruangan selama rapat.':'Gunakan kata sandi dari penyelenggara.')+'</p><label>Nama Anda<input id="myname" required maxlength="45" autocomplete="name"></label><label>Kata sandi ruang<input type="password" id="pass" required minlength="8" maxlength="80" placeholder="Minimal 8 karakter" autocomplete="off"></label><label class="inline"><input type="checkbox" id="cam"> Aktifkan kamera</label><small>Mikrofon diperlukan dan awalnya dibisukan. Audio dan video terhubung langsung antarperangkat melalui WebRTC. PeerJS membantu koneksi. Maksimal 6 peserta. Transkrip dan pesan bisa disimpan peserta lain.</small><button class="primary" id="enter">'+(host?'Buka ruang':'Gabung')+' →</button><p id="warn" role="alert"></p></form><div id="live" hidden><header><h2>Ruang rapat</h2><b id="count"></b></header><div class="session"><section><div id="grid"></div><div class="actions controls"><button id="mic" class="primary">Nyalakan mikrofon</button><button id="camera" class="secondary">Matikan kamera</button><button id="copy" class="secondary">Salin tautan</button><button id="exit" class="bare">Keluar</button></div><p id="status" role="status"></p><input id="invite" aria-label="Tautan rapat" readonly hidden></section><section class="box transcript"><h3>Transkrip bersama</h3><small>Aktifkan di setiap perangkat dengan izin peserta. Pengenalan suara browser dapat memproses audio di server penyedia.</small><button class="bare" id="speech">Aktifkan transkrip saya</button><small id="hint"></small><div id="log" aria-live="polite"></div><form class="actions" id="chat"><input id="message" placeholder="Tulis catatan bersama…" maxlength="600" required><button class="primary">Kirim</button></form><button class="secondary" id="download">Unduh transkrip</button><label class="inline"><input id="ai" type="checkbox"> Kirim transkrip ke Gemini saat selesai untuk rangkuman dan usulan tugas</label><button class="primary" id="wrap">Selesai & tinjau catatan →</button></section></div></div></main></div>'
 function clean(){
  teamPanel?.end();attempt++;clearTimeout(timer);typing=false;rec?.abort();rec=null
  stream?.getTracks().forEach(t=>t.stop());peer?.destroy();active=false
  calls.clear();videos.clear();guests.clear()
 }
 function leave(){dead=true;clean()}
 function stop(event){
  const text=lines.join('\n')
  if(host&&guests.size&&!confirm('Akhiri rapat untuk semua peserta?'))return
  const ai=event.currentTarget.id==='wrap'&&$('ai').checked
  leave();finish(text,ai)
 }
 function fail(msg){
  if(dead)return
  if(active){$('status').textContent=msg;return}
  clean();$('warn').textContent=msg;$('enter').disabled=false
 }
 function display(pid,name,media){
  let v=videos.get(pid)
  if(!v){
   const card=document.createElement('figure')
   v=document.createElement('video');v.autoplay=true;v.playsInline=true;v.muted=pid===peer.id
   const caption=document.createElement('figcaption');caption.textContent=name+(v.muted?' · Anda':'')
   card.append(v,caption);$('grid').append(card);videos.set(pid,v)
  }
  if(media){v.srcObject=media;v.play().catch(()=>{v.controls=true})}
 }
 function media(call){
  const pid=call.peer
  calls.set(pid,call)
  call.on('stream',s=>{if(people[pid])display(pid,people[pid],s);else call.pendingMedia=s})
  call.on('error',()=>fail('Koneksi media gagal. Coba jaringan lain.'))
  call.on('close',()=>calls.delete(pid))
 }
 function list(members){
  people=members
  $('count').textContent=Object.keys(people).length+' peserta'
  for(const [pid,v] of videos)if(!people[pid]){v.parentElement.remove();videos.delete(pid);calls.get(pid)?.close()}
  for(const [pid,name] of Object.entries(people)){
   display(pid,name,pid===peer.id?stream:calls.get(pid)?.pendingMedia)
   if(pid<peer.id&&!calls.has(pid))media(peer.call(pid,stream,{metadata:{secret}}))
  }
 }
 function broadcast(obj){for(const c of guests.values())if(c.open)c.send(obj)}
 function roster(){broadcast({members:people});list(people)}
 function append(line){
  lines.push(line)
  const p=document.createElement('p');p.textContent=line
  $('log').append(p);$('log').scrollTop=$('log').scrollHeight
 }
 function record(pid,s){
  if(typeof s!=='string'||!s.trim()||!people[pid])return
  const line=people[pid]+' — '+s.trim().slice(0,600).replace(/[\r\n]/g,' ')
  append(line);broadcast({line})
 }
 function send(s){if(host)record(peer.id,s);else if(server.open)server.send(s);else toast('Ruang telah ditutup.')}
 function ready(){
  teamPanel=collaboration({host,project,save,toast,broadcast,send,lines});clearTimeout(timer);active=true;$('lobby').hidden=true;$('live').hidden=false
  $('camera').hidden=!stream.getVideoTracks().length
  $('status').textContent=host?'Ruang aktif. Salin tautan dan berikan kata sandi kepada tim.':'Terhubung ke ruang rapat.'
 }
 $('lobby').onsubmit=async e=>{
  e.preventDefault()
  const token=++attempt
  me=$('myname').value.trim()
  if(!me)return fail('Masukkan nama.')
  $('enter').disabled=true;$('warn').textContent='Menghubungkan…'
  try{
   await library()
   const key=await crypto.subtle.importKey('raw',new TextEncoder().encode($('pass').value),'PBKDF2',false,['deriveBits'])
   const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode(id),iterations:300000,hash:'SHA-256'},key,256)
   secret=await hash(Array.from(new Uint8Array(bits)).join(','))
   const address='taskly-'+await hash(secret)
   if(dead)return
   const input=await navigator.mediaDevices.getUserMedia({audio:true,video:$('cam').checked?{width:480,height:360}:false})
   if(dead){input.getTracks().forEach(t=>t.stop());return}
   stream=input;stream.getAudioTracks()[0].enabled=false
   peer=new Peer(host?address:crypto.randomUUID())
   timer=setTimeout(()=>fail('Tidak terhubung. Periksa kata sandi, jaringan, dan status ruang.'),18000)
   peer.on('error',err=>{if(token===attempt)fail(err.type==='peer-unavailable'?'Ruang tidak aktif atau kata sandi salah.':'Koneksi gagal. Coba muat ulang atau ganti jaringan.')})
   peer.on('call',c=>{
    if(c.metadata?.secret!==secret||calls.has(c.peer))return c.close()
    media(c);c.answer(stream)
   })
   peer.on('connection',c=>{
    if(!host||c.metadata?.secret!==secret||typeof c.metadata.name!=='string'||guests.size>=5)return c.close()
    c.on('open',()=>{
     if(guests.size>=5){c.close();return}
     guests.set(c.peer,c);people[c.peer]=c.metadata.name.slice(0,45)
     c.send({history:lines.slice(-150),...teamPanel.state(),members:people});roster()
    })
    c.on('data',s=>{
     if(guests.get(c.peer)!==c)return
     if(s?.move)teamPanel.accept(s.move,people[c.peer],c)
     else record(c.peer,s)
    })
    c.on('close',()=>{if(!dead&&guests.get(c.peer)===c&&guests.delete(c.peer)){delete people[c.peer];roster()}})
   })
   peer.on('open',pid=>{
    if(host){people={[pid]:me};ready();roster();return}
    server=peer.connect(address,{reliable:true,metadata:{secret,name:me}})
    server.on('data',data=>{
     if(dead||token!==attempt)return
     if(data.members){if(!active)ready();list(data.members)}
     teamPanel?.receive(data)
     if(data.history)data.history.forEach(append)
     if(data.line)append(data.line)
    })
    server.on('close',()=>{
     if(dead||token!==attempt)return
     if(!active)return fail('Ruang penuh atau sudah ditutup.')
     clean();$('status').textContent='Rapat berakhir. Anda dapat mengunduh atau meninjau transkrip.'
     for(const k of ['mic','camera','copy','speech','message'])$(k).disabled=true
     $('grid').replaceChildren();$('count').textContent='Selesai'
    })
   })
  }catch(err){fail(err.name==='NotAllowedError'?'Izinkan akses mikrofon dan kamera di browser.':err.message)}
 }
 $('invite').value=link
 $('copy').onclick=async()=>{try{await navigator.clipboard.writeText(link);toast('Tautan disalin. Bagikan kata sandi secara terpisah.')}catch{$('invite').hidden=false;$('invite').select()}}
 $('exit').onclick=$('wrap').onclick=stop
 $('chat').onsubmit=e=>{e.preventDefault();send($('message').value);$('message').value=''}
 $('download').onclick=()=>{
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain'}));a.download='taskly-transkrip.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 }
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition
 function speechOff(){typing=false;rec?.abort();$('speech').textContent='Aktifkan transkrip saya'}
 if(!Speech){$('speech').disabled=true;$('hint').textContent='Gunakan Chrome untuk dikte, atau ketik catatan.'}
 $('mic').onclick=()=>{
  const t=stream.getAudioTracks()[0];t.enabled=!t.enabled
  $('mic').textContent=t.enabled?'Bisukan':'Nyalakan mikrofon'
  if(!t.enabled)speechOff()
 }
 $('camera').onclick=()=>{
  const t=stream.getVideoTracks()[0];t.enabled=!t.enabled
  $('camera').textContent=t.enabled?'Matikan kamera':'Nyalakan kamera'
 }
 $('speech').onclick=()=>{
  if(typing)return speechOff()
  if(!stream.getAudioTracks()[0].enabled)return toast('Nyalakan mikrofon terlebih dahulu.')
  const r=rec=new Speech();r.lang='id-ID';r.continuous=true
  r.onresult=e=>{if(typing&&r===rec)for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)send(e.results[i][0].transcript)}
  r.onerror=e=>{if(!dead&&r===rec&&typing&&e.error!=='no-speech'){speechOff();$('hint').textContent='Dikte tidak tersedia. Ketik catatan bersama.'}}
  r.onend=()=>{if(typing&&r===rec&&!dead)try{r.start()}catch{speechOff()}}
  typing=true;$('hint').textContent='';$('speech').textContent='Hentikan transkrip saya'
  try{r.start()}catch{speechOff();toast('Dikte tidak tersedia.')}
 }
 window.addEventListener('pagehide',leave,{once:true})
 return ()=>{window.removeEventListener('pagehide',leave);leave()}
}
