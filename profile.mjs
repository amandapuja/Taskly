const enc=new TextEncoder()
const bytes=str=>Uint8Array.from(atob(str),c=>c.charCodeAt(0))
const base=arr=>btoa(String.fromCharCode(...new Uint8Array(arr)))
export const identity=JSON.parse(sessionStorage.getItem('taskly.profile')||'null')
export function login(root,brand){
 const create=location.hash==='#register'
 root.innerHTML='<div class="studio"><header class="top frame">'+brand+'<a class="secondary" href="#home">Beranda</a></header><form class="box" id="lobby"><small>TASKLY ID · PERANGKAT INI</small><h2>'+(create?'Buat profil':'Selamat datang')+'</h2><a class="primary" href="#connect">Masuk lintas perangkat dengan Puter ↗</a><a href="#supabase">Masuk dengan Supabase</a><small>Atau gunakan profil lokal di browser ini. Email lokal tidak diverifikasi.</small>'+(create?'<label>Nama lengkap<input id="full" maxlength="45" autocomplete="name" required></label>':'')+'<label>Email<input type="email" required id="email" autocomplete="username"></label><label>Kata sandi<input id="password" type="password" minlength="10" required autocomplete="'+(create?'new':'current')+'-password" placeholder="Minimal 10 karakter"></label><button class="primary">'+(create?'Buat profil':'Masuk')+'</button><div role="alert" id="warn"></div><a href="'+(create?'#login':'#register')+'">'+(create?'Sudah punya profil? Masuk':'Pertama kali di sini? Buat profil')+'</a><a href="#overview">Lanjut sebagai tamu →</a></form></div>'
 const form=document.getElementById('lobby')
 form.onsubmit=async e=>{
  e.preventDefault()
  const b=form.querySelector('button');b.disabled=true
  try{
   const email=form.querySelector('#email').value.trim().toLowerCase()
   const k='taskly.account.'+email
   const acc=JSON.parse(localStorage.getItem(k)||'null')
   if(create&&acc)throw Error('Profil sudah ada di browser ini.')
   if(!create&&!acc)throw Error('Profil belum terdaftar di browser ini.')
   const salt=create?crypto.getRandomValues(new Uint8Array(16)):bytes(acc.salt)
   const secret=await crypto.subtle.importKey('raw',enc.encode(form.querySelector('#password').value),'PBKDF2',false,['deriveKey'])
   const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},secret,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
   let user
   if(create){
    const name=form.querySelector('#full').value.trim()
    if(!name)throw Error('Isi nama Anda.')
    user={name,email,id:crypto.randomUUID()}
    const iv=crypto.getRandomValues(new Uint8Array(12))
    const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify(user)))
    localStorage.setItem(k,JSON.stringify({iv:base(iv),salt:base(salt),data:base(data)}))
   }else{
    const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(acc.iv)},key,bytes(acc.data))
    user=JSON.parse(new TextDecoder().decode(data))
   }
   sessionStorage.setItem('taskly.profile',JSON.stringify(user))
   location.replace(location.pathname+'#overview');location.reload()
  }catch(err){b.disabled=false;form.querySelector('#warn').textContent=err.name==='OperationError'?'Kata sandi salah.':err.message}
 }
}
export function theme(){
 const b=document.createElement('button');b.id='theme';document.body.append(b)
 function set(dark){
  document.documentElement.dataset.theme=dark?'dark':'light'
  b.title=dark?'Mode terang':'Mode gelap';b.setAttribute('aria-label',b.title)
  b.innerHTML=dark?'☀':'☾'
 }
 set(localStorage.getItem('theme')==='dark')
 b.onclick=()=>{set(document.documentElement.dataset.theme!=='dark');localStorage.setItem('theme',document.documentElement.dataset.theme)}
}
