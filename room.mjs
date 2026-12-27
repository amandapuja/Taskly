import {listen,engines} from './audio.mjs'
import {backdrop} from './backdrop.mjs'
import {identity} from './profile.mjs'
import {collaboration} from './collab.mjs'
const $=id=>document.getElementById(id)
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('')
function library(){
 if(window.Peer)return Promise.resolve()
 return new Promise((ok,no)=>{
  const s=document.createElement('script')
  s.src='/peerjs.min.js'
  s.integrity='sha384-x0YgkOr/3UOZP2CRDxGW9e0Q+2Qjyr3uJrm4xU32Y7ZCNAo7Cc7bjhrZMi/dwczu'
  s.crossOrigin='anonymous';s.onload=ok;s.onerror=()=>no(Error('Gagal memuat layanan rapat. Periksa jaringan.'))
  document.head.append(s)
 })
}
export function room(root,brand,toast,project,save,finish){
 let code=location.hash.split('/')[1],host=!code,id=code||Array.from(crypto.getRandomValues(new Uint8Array(6)),x=>x.toString(16).padStart(2,'0')).join('')
 let link=location.origin+location.pathname+'#meet/'+id
 const permitted=new Set()
 let release,stopping=false,requesting=false
 let teamPanel,peer,stream,rec,timer,dead=false,active=false,typing=false,lines=[],people={},secret,me,server,attempt=0
 const guests=new Map(),calls=new Map(),videos=new Map()
 root.innerHTML='<div class="studio"><header class="frame top">'+brand+'<a class="secondary" href="#note">Catatan rapat</a></header><main class="frame"><div id="before"><div class="welcome"><span class="eyebrow">Taskly Meet</span><h1>Ruang untuk<br><em>ide besar.</em></h1><p>Suara, catatan, dan tugas tim dalam satu ruang.</p><div class="orb"><span>✦</span><b>◡</b><i>✧</i></div><a class="secondary" href="#external">Transkrip Meet, Zoom, atau Teams ↗</a></div><form id="lobby" class="box"><small>VIDEO CONFERENCE · 6 PESERTA</small><h2>'+(host?'Buat ruang rapat':'Gabung ke rapat')+'</h2><p>'+(host?'Bagikan tautan dan kata sandi secara terpisah setelah masuk. Tetap di ruangan selama rapat.':'Gunakan kata sandi dari penyelenggara.')+'</p>'+(host?'<label>Kode rapat · kosongkan untuk membuat ruang<input id="joinCode" placeholder="Kode atau tautan Taskly" autocomplete="off"></label>':'')+'<label>Nama Anda<input id="myname" required maxlength="45" autocomplete="name"></label><label>Kata sandi ruang<input type="password" id="pass" required minlength="8" maxlength="80" placeholder="Minimal 8 karakter" autocomplete="off"></label><label class="inline"><input type="checkbox" id="cam"> Aktifkan kamera</label><label id="effectRow" hidden>Latar virtual<select id="effect"><option value="off">Tanpa efek</option><option value="blur">Buram</option><option value="sky">Langit pastel</option><option value="night">Studio malam</option></select></label><small>Mikrofon diperlukan dan awalnya dibisukan. Audio dan video terhubung langsung antarperangkat melalui WebRTC. PeerJS membantu koneksi. Maksimal 6 peserta. Transkrip dan pesan bisa disimpan peserta lain.</small><button class="primary" id="enter">'+(host?'Buka ruang':'Gabung')+' →</button><p id="warn" role="alert"></p></form></div><div id="live" hidden><header><div><small>KODE RAPAT</small><h2 id="roomcode"></h2></div><b id="count"></b></header><div class="session"><section><div id="grid"></div><div class="actions controls"><button id="mic" class="primary">Nyalakan mikrofon</button><button id="camera" class="secondary">Matikan kamera</button><button id="copy" class="secondary">Salin tautan</button><button id="react" class="secondary" aria-label="Kirim tepuk tangan">👏</button><button id="exit" class="bare">Keluar</button></div><p id="status" role="status"></p><input id="invite" aria-label="Tautan rapat" readonly hidden></section><section class="box transcript"><h3>Transkrip bersama</h3><small>Host memulai transkripsi. Setiap peserta memilih apakah suaranya boleh disertakan. Teks dibagikan ke ruang ini.</small>'+engines+'<button class="bare" id="speech">Mulai transkrip rapat</button><small id="hint" role="status"></small><div id="log" aria-live="polite"></div><form class="actions" id="chat"><input id="message" placeholder="Tulis catatan bersama…" maxlength="600" required><button class="primary">Kirim</button></form><button class="secondary" id="download">Unduh transkrip</button><label class="inline"><input id="ai" type="checkbox"> Kirim transkrip ke Gemini saat selesai untuk rangkuman dan usulan tugas</label><button class="primary" id="wrap">Selesai & tinjau catatan →</button></section></div></div></main></div>'
 function clean(){
  release?.();release=null;teamPanel?.end();attempt++;clearTimeout(timer);typing=false;rec?.abort();rec=null
  stream?.getTracks().forEach(t=>t.stop());peer?.destroy();active=false
  calls.clear();videos.clear();guests.clear()
 }
 function leave(){dead=true;clean()}
 async function stop(event){
  if(stopping)return
  if(host&&guests.size&&!confirm('Akhiri rapat untuk semua peserta?'))return
  const ai=event.currentTarget.id==='wrap'&&$('ai').checked
  stopping=true
  if(rec){$('hint').textContent='Menyelesaikan audio…';const error=await rec.stop();if(error&&!dead)toast(error)}
  if(!dead){leave();finish(lines.join('\n'),ai)}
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
  if(media){if(permitted.has(pid))media.getAudioTracks().forEach(t=>rec?.attach(t));v.srcObject=media;v.play().catch(()=>{v.controls=true})}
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
 function allow(pid,enabled){
  if(enabled)permitted.add(pid);else permitted.delete(pid)
  videos.get(pid)?.srcObject?.getAudioTracks().forEach(t=>enabled?rec?.attach(t):rec?.detach(t))
  $('speech').textContent='Hentikan transkrip · '+(1+permitted.size)+' ikut'
 }
 function record(pid,s){
  if(typeof s!=='string'||!s.trim()||!people[pid])return
  const line=people[pid]+' — '+s.trim().slice(0,600).replace(/[\r\n]/g,' ')
  append(line);broadcast({line})
 }
 function transcript(s){
  for(const chunk of s.match(/[\s\S]{1,580}(?:\s|$)|[\s\S]{1,580}/g)){
   const line='Transkrip — '+chunk.trim()
   append(line);broadcast({line})
  }
 }
 function send(s){if(host)record(peer.id,s);else if(server.open)server.send(s);else toast('Ruang telah ditutup.')}
 function clap(){
  const node=document.createElement('span');node.className='clap';node.textContent='👏'
  node.style.left=(10+Math.random()*70)+'%';$('grid').append(node);setTimeout(()=>node.remove(),1900)
 }
 $('react').onclick=()=>{if(host){broadcast({clap:true});clap()}else send({clap:true})}
 $('roomcode').textContent=id.length===12?id.match(/.{4}/g).join('-'):id
 if(identity){$('myname').value=identity.name;$('myname').readOnly=true}
 $('cam').onchange=()=>{$('effectRow').hidden=!$('cam').checked}
 if(host)$('joinCode').oninput=()=>{
  const joining=!!$('joinCode').value.trim()
  $('enter').textContent=joining?'Gabung →':'Buka ruang →'
  $('lobby').querySelector('h2').textContent=joining?'Gabung ke rapat':'Buat ruang rapat'
 }
 function ready(){
  teamPanel=collaboration({host,project,save,toast,broadcast,send,lines});clearTimeout(timer);active=true;$('before').hidden=true;$('live').hidden=false
  $('speech').hidden=!host
  if(!host)$('hint').textContent='Menunggu host memulai transkripsi.'
  $('camera').hidden=!stream.getVideoTracks().length
  $('status').textContent=host?'Ruang aktif. Salin tautan dan berikan kata sandi kepada tim.':'Terhubung ke ruang rapat.'
 }
 $('lobby').onsubmit=async e=>{
  e.preventDefault()
  if(host&&$('joinCode').value.trim()){
   const roomCode=$('joinCode').value.toLowerCase().split('#meet/').pop().replace(/[-\s]/g,'')
   if(!/^[a-f0-9]{12}$/.test(roomCode))return fail('Periksa 12 karakter kode rapat.')
   history.replaceState(null,'','#meet/'+roomCode)
   id=roomCode;host=false;link=location.origin+location.pathname+location.hash;$('invite').value=link
   $('roomcode').textContent=id.match(/.{4}/g).join('-');$('joinCode').disabled=true
  }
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
   if(!navigator.mediaDevices?.getUserMedia)throw Error('Buka tautan Taskly di Chrome atau Edge melalui HTTPS.')
   let input
   try{input=await navigator.mediaDevices.getUserMedia({audio:true,video:$('cam').checked?{width:480,height:360}:false})}
   catch(err){
    if(dead||!$('cam').checked)throw err
    input=await navigator.mediaDevices.getUserMedia({audio:true})
    if(!dead){$('cam').checked=false;toast('Kamera tidak tersedia. Masuk dengan audio saja.')}
   }
   if(dead){input.getTracks().forEach(t=>t.stop());return}
   stream=input;stream.getAudioTracks()[0].enabled=false
   try{release=await backdrop(stream,$('effect').value)}
   catch{release=()=>{};toast('Efek latar gagal dimuat. Kamera memakai latar asli.')}
   if(dead){release();stream.getTracks().forEach(t=>t.stop());return}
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
     c.send({transcribing:typing,history:lines.slice(-150),...teamPanel.state(),members:people});roster()
    })
    c.on('data',s=>{
     if(guests.get(c.peer)!==c)return
     if(typeof s?.permission==='boolean'){if(typing)allow(c.peer,s.permission);return}
     if(s?.clap){broadcast({clap:true});clap()}
     else if(s?.move||s?.submission)teamPanel.accept(s.move||{...s.submission,kind:"submission"},people[c.peer],c)
     else record(c.peer,s)
    })
    c.on('close',()=>{if(!dead&&guests.get(c.peer)===c&&guests.delete(c.peer)){if(typing)allow(c.peer,false);delete people[c.peer];roster()}})
   })
   peer.on('open',pid=>{
    if(host){people={[pid]:me};ready();roster();return}
    server=peer.connect(address,{reliable:true,metadata:{secret,name:me}})
    server.on('data',data=>{
     if(dead||token!==attempt)return
     if(data.members){if(!active)ready();list(data.members)}
     if(typeof data.transcribing==='boolean'){
      requesting=false
      $('speech').hidden=!data.transcribing
      $('speech').textContent='Izinkan suara saya'
      $('hint').textContent=data.transcribing?'Host memulai transkripsi Gemini. Suara Anda belum disertakan.':'Transkripsi belum aktif.'
     }
     if(data.clap)clap()
     teamPanel?.receive(data)
     if(data.history)data.history.forEach(append)
     if(data.line)append(data.line)
    })
    server.on('close',()=>{
     if(dead||token!==attempt)return
     if(!active)return fail('Ruang penuh atau sudah ditutup.')
     clean();$('status').textContent='Rapat berakhir. Anda dapat mengunduh atau meninjau transkrip.'
     for(const k of ['mic','camera','copy','speech','message','react'])$(k).disabled=true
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
 async function speechOff(){
  const b=$('speech')
  if(!rec)return
  b.disabled=true;typing=false
  broadcast({transcribing:false});permitted.clear()
  const error=await rec.stop();rec=null
  if(!dead&&active){b.disabled=false;b.textContent='Mulai transkrip rapat';$('hint').textContent=error||'Transkrip dijeda.'}
 }
 $('mic').onclick=()=>{
  const t=stream.getAudioTracks()[0];t.enabled=!t.enabled
  $('mic').textContent=t.enabled?'Bisukan':'Nyalakan mikrofon'
  if(!t.enabled&&typing)$('hint').textContent='Mikrofon Anda bisu. Suara peserta yang setuju tetap disalin.'
 }
 $('camera').onclick=()=>{
  const t=stream.getVideoTracks()[0];t.enabled=!t.enabled
  $('camera').textContent=t.enabled?'Matikan kamera':'Nyalakan kamera'
 }
 $('speech').onclick=async()=>{
  if(!host){
   if(!requesting&&!confirm('Bagikan suara mikrofon Anda yang aktif ke Gemini melalui host untuk transkrip bersama?'))return
   requesting=!requesting
   send({permission:requesting})
   $('speech').textContent=requesting?'Tarik izin transkrip':'Izinkan suara saya'
   $('hint').textContent=requesting?'Izin diberikan. Nyalakan mikrofon saat berbicara.':'Suara Anda tidak disertakan.'
   return
  }
  if(typing)return speechOff()
  if(!confirm('Aktifkan mikrofon dan kirim audio ke Gemini? Teks dibagikan kepada peserta. Peserta lain perlu mengizinkan suara mereka masing-masing.'))return
  const mic=stream.getAudioTracks()[0],wasEnabled=mic.enabled
  const b=$('speech');b.disabled=true
  try{
   mic.enabled=true;$('mic').textContent='Bisukan'
   rec=await listen(stream,transcript,$('hint'))
   if(dead||!active||stopping){rec.abort();return}
   typing=true;b.textContent='Hentikan transkrip · 1 ikut'
   broadcast({transcribing:true})
  }catch(e){mic.enabled=wasEnabled;if(!dead){$('mic').textContent=wasEnabled?'Bisukan':'Nyalakan mikrofon';$('hint').textContent=e.message}}
  finally{b.disabled=false}
 }
 window.addEventListener('pagehide',leave,{once:true})
 return ()=>{window.removeEventListener('pagehide',leave);leave()}
}
