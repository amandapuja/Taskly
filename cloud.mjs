import {database} from './supabase.mjs'
import {identity} from './profile.mjs'
const bucket='taskly-workspace-v1'
const accountKey=user=>'taskly.v1.'+user.id
const local=localStorage
let sdk,writing,timer,label='Cloud · cek sinkronisasi'
const service=identity?.provider==='supabase'?'Supabase':'Puter'
function load(){
 if(service==='Supabase')return database()
 if(window.puter)return Promise.resolve(window.puter)
 return sdk??=new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.src='https://js.puter.com/v2/'
  script.onload=()=>resolve(window.puter)
  script.onerror=()=>{sdk=null;reject(Error('Puter tidak tersedia. Periksa koneksi.'))}
  document.head.append(script)
 })
}
async function current(api){
 if(!api.auth.isSignedIn())throw Error('Masuk kembali ke Puter.')
 const u=await api.auth.getUser()
 if(!u?.uuid||!u.username)throw Error('Akun belum terverifikasi oleh Puter.')
 return {name:u.username,id:'cloud-'+u.uuid,cloud:true,provider:api.auth.login?'supabase':'puter'}
}
function show(message){
 label=message
 const b=document.getElementById('sync')
 if(b)b.textContent=message
}
export function syncLabel(){return label}
export async function pack(projects){
 const bytes=new Uint8Array(await new Response(new Blob([JSON.stringify(projects)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer())
 if(bytes.length>285000)throw Error('Ruang terlalu besar. Ekspor proyek sebagai JSON.')
 let str=''
 for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192))
 return btoa(str)
}
export async function unpack(payload){
 const data=Uint8Array.from(atob(payload),c=>c.charCodeAt(0))
 const list=await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
 if(!Array.isArray(list)||!list.length||!list.every(p=>p.team?.length&&p.tasks&&p.notes&&/^[a-z0-9-]+$/i.test(p.id)&&[...p.team,...p.tasks].every(o=>/^[a-z0-9-]+$/i.test(o.id))))throw Error('Data cloud tidak valid.')
 return list
}
async function refresh(api,user,allowed=()=>true){
 const key=accountKey(user)
 const remote=await api.kv.get(bucket)
 if(!remote)return false
 if(!remote.rev||!remote.data)throw Error('Format data cloud tidak dikenal.')
 if(remote.rev===local.getItem(key+'.rev')&&local.getItem(key))return false
 if(local.getItem(key+'.pending'))throw Error('Ada perubahan di dua perangkat. Ekspor salinan lokal sebelum memuat cloud.')
 const projects=await unpack(remote.data)
 if(local.getItem(key+'.pending')||!allowed())return false
 local.setItem(key,JSON.stringify(projects))
 local.setItem(key+'.rev',remote.rev)
 return true
}
async function openAccount(api,b,carry,active){
    const user=await current(api)
    if(!b.isConnected)return
    const key=accountKey(user)
    if(!local.getItem(key+'.pending'))await refresh(api,user)
    if(carry.checked&&active){
     const list=JSON.parse(local.getItem(key)||'[]')
     const copy={...active,id:crypto.randomUUID()}
     list.push(copy);await pack(list)
     local.setItem(key,JSON.stringify(list));local.setItem(key+'.active',copy.id)
     local.setItem(key+'.pending',crypto.randomUUID())
    }
    sessionStorage.setItem('taskly.profile',JSON.stringify(user))
    location.replace(location.pathname+'#overview');location.reload()
}
export function supabase(root,brand,active){
 root.innerHTML='<div class="studio"><header class="top frame">'+brand+'<a href="#connect">Puter</a></header><form class="box" id="lobby"><small>AKUN SUPABASE</small><h2>Ruang kerja pribadi</h2><label>Email<input required type="email" autocomplete="email" id="mail"></label><label>Kata sandi<input required type="password" minlength="8" autocomplete="current-password" id="pass"></label><label class="inline"><input type="checkbox" id="carry"> Salin proyek aktif ke akun ini</label><small>Salinan tetap tersimpan di browser. Gunakan perangkat pribadi.</small><button class="primary" disabled>Masuk</button><button class="secondary" disabled id="newAccount">Daftar</button><p role="status" id="warn"></p><a href="#login">Profil lokal</a></form></div>'
 const form=root.querySelector('form'),warn=form.querySelector('#warn')
 const disable=value=>form.querySelectorAll('button').forEach(b=>b.disabled=value)
 database().then(api=>{
  disable(false)
  form.onsubmit=async e=>{
   e.preventDefault()
   disable(true)
   try{
    await api.auth.login(form.querySelector('#mail').value.trim(),form.querySelector('#pass').value,e.submitter?.id==='newAccount')
    await openAccount(api,form,form.querySelector('#carry'),active)
   }catch(err){warn.textContent=err.message;disable(false)}
  }
 }).catch(err=>{warn.textContent=err.message})
}
export function connect(root,brand,active){
 root.innerHTML='<div class="studio"><header class="top frame">'+brand+'<a class="secondary" href="#overview">Kembali</a></header><section class="box frame" id="lobby"><small>AKUN CLOUD</small><h2>Satu akun, beberapa perangkat</h2><p>Masuk dengan akun Puter yang sama di perangkat lain untuk membuka tugas dan catatan Anda. Perubahan ruang kerja cloud tersimpan otomatis. Puter menyediakan kuota gratis terbatas.</p><label class="inline"><input type="checkbox" id="carry"> Salin proyek aktif beserta anggota, tugas, dan riwayat rapat ke Puter</label><small>Proyek lokal lainnya tetap di sini. Gunakan perangkat pribadi karena salinan tersimpan di browser ini.</small><button id="connect" class="primary" disabled>Menyiapkan Puter…</button><p role="status" id="warn"></p><a href="#supabase">Masuk dengan Supabase</a><a href="#login">Masuk dengan profil lokal</a></section></div>'
 const b=document.getElementById('connect'),msg=document.getElementById('warn'),carry=document.getElementById('carry')
 load().then(api=>{
  b.disabled=false;b.textContent='Lanjutkan dengan Puter ↗'
  b.onclick=async()=>{
   b.disabled=true
   try{
    if(!api.auth.isSignedIn())await api.auth.signIn()
    await openAccount(api,b,carry,active)
   }catch(e){msg.textContent=e.message||'Login Puter dibatalkan.';b.disabled=false}
  }
 }).catch(e=>{msg.textContent=e.message;b.textContent='Puter belum terhubung'})
}
export function schedule(key){
 if(!identity?.cloud)return
 local.setItem(key+'.pending',crypto.randomUUID())
 show('Menyimpan ke '+service+'…')
 clearTimeout(timer);timer=setTimeout(()=>sync(),500)
}
export async function sync(manual=false,allowed=()=>false){
 if(!identity?.cloud||writing)return writing
 const key=accountKey(identity)
 writing=(async()=>{
  try{
   const api=await load()
   const user=await current(api)
   if(user.id!==identity.id)throw Error('Akun cloud berbeda. Silakan masuk ulang.')
   while(local.getItem(key+'.pending')){
    const pending=local.getItem(key+'.pending')
    const remote=await api.kv.get(bucket)
    if((remote?.rev||null)!==local.getItem(key+'.rev')){
     if(!manual||!confirm('Versi cloud sudah berubah. Unduh cadangan lokal dan muat versi cloud?'))throw Error('Konflik · klik untuk meninjau')
     const a=document.createElement('a')
     a.download='Taskly-cadangan.json';a.href=URL.createObjectURL(new Blob([local.getItem(key)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
     if(!remote)throw Error('Versi cloud tidak ditemukan.')
     const next=await unpack(remote.data)
     if(local.getItem(key+'.pending')!==pending)throw Error('Proyek berubah. Ulangi sinkronisasi.')
     local.setItem(key,JSON.stringify(next));local.setItem(key+'.rev',remote.rev);local.removeItem(key+'.pending');location.reload();return
    }
    const data=await pack(JSON.parse(local.getItem(key))),rev=crypto.randomUUID()
    if(local.getItem(key+'.pending')!==pending)continue
    if(!await api.kv.set(bucket,{data,rev},remote?.rev))throw Error('Puter gagal menyimpan.')
    local.setItem(key+'.rev',rev)
    if(local.getItem(key+'.pending')===pending)local.removeItem(key+'.pending')
   }
   if((manual||allowed())&&await refresh(api,user,manual?()=>true:allowed)){location.reload();return}
   show('✓ '+service+' · Sinkronkan')
  }catch(e){show('↻ '+(e.message||'Sinkronisasi tertunda').slice(0,100))}
 })().finally(()=>{writing=null})
 return writing
}
export async function disconnect(){
 if(identity?.cloud){
  await sync()
  if(local.getItem(accountKey(identity)+'.pending')&&!confirm('Belum tersinkron. Keluar dan simpan perubahan hanya di browser ini?'))return
  try{await (await load()).auth.signOut()}catch{alert('Keluar dari Taskly. Sesi cloud mungkin masih aktif.')}
 }
 sessionStorage.removeItem('taskly.code')
 sessionStorage.removeItem('taskly.profile')
 location.replace(location.pathname+'#home');location.reload()
}
