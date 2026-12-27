import {local as laptop} from './local.mjs'
import {supabase,connect,schedule,sync,syncLabel,disconnect} from './cloud.mjs'
import {outside} from './outside.mjs'
import {identity,login,theme} from './profile.mjs'
theme()
import {room} from './room.mjs'
let cleanup,auto=false,summary=''
function empty(){return {id:crypto.randomUUID(),name:'Proyek saya',team:[{id:crypto.randomUUID(),name:identity?.name||'Saya',role:'Project Manager',skills:'',capacity:30}],tasks:[],notes:[]}}
import {summarize,iso,day,finishDate,plan,rank,extract,blocked} from './engine.mjs'
import {icon as I,art} from './art.mjs'
const $=s=>document.querySelector(s),root=$('#app'),pop=$('#popup'),key='taskly.v1'+(identity?'.'+identity.id:'')
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const uid=()=>crypto.randomUUID()
const fmt=s=>new Date(s+'T12:00:00').toLocaleDateString('id-ID',{day:'numeric',month:'short'})
const menu={overview:'Ringkasan',tasks:'Papan tugas',note:'Catatan rapat',team:'Anggota tim',graph:'Dependensi',sim:'Simulasi'}
const labels={todo:'Antrean',doing:'Dikerjakan',blocked:'Tertahan',done:'Selesai'}
const priorities=['','Rendah','Sedang','Tinggi']
const btn=(act,label,cls='',id='')=>'<button type="button" class="'+cls+'" data-do="'+act+'" data-id="'+esc(id)+'">'+label+'</button>'
const brand='<a class="brand" href="#home"><img src="wordmark.png" alt="Taskly"></a>'
const nav=()=>Object.entries(menu).map(([k,v])=>'<a class="'+(page===k?'selected':'')+'" href="#'+k+'">'+I(k)+v+'</a>').join('')
const avatar=m=>'<i class="av c'+(m.name.charCodeAt(0)%5)+'">'+esc(m.name.trim().split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase())+'</i>'
let projects=JSON.parse(localStorage.getItem(key)||'null')||[empty()]
let p=projects.find(x=>x.id===localStorage.getItem(key+'.active'))||projects[0],page,scenario,drafts,mode,search='',filter='',noticeTimer,meeting='',provider='',busy=false
let stored=localStorage.getItem(key)
function save(){
 try{if(stored!==localStorage.getItem(key)){toast('Proyek berubah di tab lain. Muat ulang sebelum menyimpan.');return false}
 localStorage.setItem(key+'.active',p.id);const next=JSON.stringify(projects);localStorage.setItem(key,next);stored=next;schedule(key);return true}
 catch{toast('Penyimpanan penuh. Segera ekspor proyek.')}
}
function toast(s){const el=$('#notice');el.textContent=s;el.classList.add('on');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>el.classList.remove('on'),3500)}
const who=id=>p.team.find(m=>m.id===id)
const state=(t,list)=>blocked(t,list).length?'blocked':t.status
const options=(list,val)=>list.map(([id,label])=>'<option value="'+esc(id)+'" '+(val===id?'selected':'')+'>'+esc(label)+'</option>').join('')
const picker=()=>'<label>Proyek<select id="project">'+options(projects.map(x=>[x.id,x.name]),p.id)+'</select></label>'
const meters=(list=p.tasks)=>{
 const r=plan(list,p.team)
 return p.team.map(m=>{const n=r.load[m.id],percent=Math.round(n/m.capacity*100);return '<div class="person">'+avatar(m)+'<div><b>'+esc(m.name)+'</b><small>'+esc(m.role)+'</small></div><div class="meter '+(percent>100?'over':'')+'"><span>'+n+' / '+m.capacity+' jam</span><progress max="100" value="'+percent+'"></progress></div></div>'}).join('')
}
function overview(){
 const r=plan(p.tasks,p.team),n=p.tasks.length,finished=p.tasks.filter(t=>t.status==='done').length
 const stats=[['tasks','Total tugas',n],['clock','Dikerjakan',p.tasks.filter(t=>t.status==='doing').length],['graph','Tertahan',r.waiting.length],['check','Selesai',finished]]
 return '<div class="numbers">'+stats.map(([i,t,v],k)=>'<a href="#tasks"><i class="c'+k+'">'+I(i)+'</i><span>'+t+'<strong>'+v+'</strong></span></a>').join('')+'</div><div class="split"><section class="box"><header><h3>Prioritas terdekat</h3><a href="#tasks">Semua tugas →</a></header>'+p.tasks.filter(t=>t.status!=='done').sort((a,b)=>a.due.localeCompare(b.due)||b.priority-a.priority).slice(0,5).map(t=>btn('edit','<i class="dot '+state(t,p.tasks)+'"></i><span>'+esc(t.title)+'<small>'+labels[state(t,p.tasks)]+' · '+t.hours+' jam</small></span><time class="'+(t.due<iso()?'red':'')+'">'+fmt(t.due)+'</time>'+avatar(who(t.owner)),'taskrow',t.id)).join('')+(!n||n===finished?'<p>Tidak ada tugas terbuka.</p>':'')+'</section><section class="box"><header><h3>Beban tim</h3><a href="#team">Detail →</a></header>'+meters()+'</section></div><section class="box"><h3>Progres proyek · '+(n?Math.round(100*finished/n):0)+'%</h3><progress max="'+(n||1)+'" value="'+finished+'"></progress><p>'+r.late.length+' tugas berisiko terlambat · '+r.over.length+' anggota melebihi kapasitas mingguan.</p><a href="#sim">Uji perubahan jadwal →</a></section>'
}
function home(){

 const preview='<div class="preview"><aside>'+brand+'<small>RUANG KERJA</small>'+nav()+'</aside><div><div class="between"><div><small>Pratinjau dasbor</small><h3>'+esc(p.name)+'</h3></div><span class="primary">'+I('plus')+' Tambah tugas</span></div>'+overview()+'</div></div>'
 return '<div class="home"><header class="top frame">'+brand+'<nav><a href="#meet">Ruang rapat</a><a href="#features">Fitur</a><a href="#external">Rapat eksternal</a><a href="#faq">FAQ</a></nav><a href="#'+(identity?'overview':'login')+'" class="primary">'+(identity?'Dasbor':'Masuk')+' '+I('arrow')+'</a></header><main><section class="hero frame">'+art+'<span class="eyebrow">'+I('spark')+' Asisten proyek berbasis AI</span><h1>Dari rapat ke<br><em>rencana kerja.</em></h1><p>Undang tim lewat tautan, rangkum diskusi dengan Gemini, lalu bagi tugas sesuai kapasitas setiap anggota.</p><div class="actions"><a class="primary" href="#meet">Mulai rapat '+I('arrow')+'</a><a class="secondary" href="#overview">'+I('board')+' Buka dasbor</a></div></section><div class="showcase frame"><div inert>'+preview+'</div><a class="cover" aria-label="Buka dasbor interaktif" href="#overview"></a></div><section id="features" class="frame section"><small>FITUR TASKLY</small><h2>Semua tahu langkah berikutnya.</h2><div class="features">'+[['note','Notulen jadi tugas','Tinjau tugas, durasi, prioritas, dan tenggat hasil analisis rapat.'],['team','Pembagian kerja','Bandingkan kecocokan peran, kapasitas, dan ketepatan waktu.'],['graph','Peta dependensi','Lihat pekerjaan yang tertahan dan tugas mana yang perlu selesai dulu.'],['sim','Simulasi tim','Uji jadwal alternatif tanpa mengubah proyek asli.']].map(([k,t,v],i)=>'<a href="#'+k+'"><i class="c'+i+'">'+I(k)+'</i><h3>'+t+'</h3><p>'+v+'</p>'+I('arrow')+'</a>').join('')+'</div></section><section class="frame section steps" id="how"><div><small>CARA KERJA</small><h2>Dari obrolan<br>ke tindakan.</h2>'+btn('start','Buat proyek '+I('arrow'),'primary')+'</div><div>'+['Tambahkan anggota dan kapasitas tim.','Mulai rapat dan aktifkan transkrip tiap peserta.','Setujui tugas dan uji jadwal di Simulasi.'].map((s,i)=>'<p><b>0'+(i+1)+'</b>'+s+'</p>').join('')+'</div></section><section class="frame section" id="faq"><h2>Pertanyaan umum</h2>'+[['Siapa yang menentukan pembagian tugas?','PM dan tim. Taskly memberikan saran yang bisa diubah sebelum disetujui.'],['Di mana catatan saya tersimpan?','Profil lokal menyimpan proyek di browser. Masuk dengan Puter untuk menyinkronkan proyek cloud termasuk riwayat rapat. Analisis lokal berjalan di perangkat. Di ruang rapat, pesan dan transkrip dibagikan kepada peserta. Mode Gemini mengirim teks rapat untuk dianalisis.'],['Bagaimana jadwal dihitung?','Taskly memakai lima hari kerja per minggu dengan kapasitas tiap anggota dibagi rata per hari. Hari libur khusus belum dihitung.']].map(([s,v])=>'<details><summary>'+s+'</summary><p>'+v+'</p></details>').join('')+'</section></main><footer class="frame">'+brand+'<a href="#external">Transkrip eksternal ↗</a></footer></div>'
}
function board(){
 const list=p.tasks.filter(t=>(!filter||t.owner===filter)&&(t.title+' '+t.desc).toLowerCase().includes(search.toLowerCase()))
 return Object.entries(labels).map(([k,l])=>{
 const items=list.filter(t=>state(t,p.tasks)===k)
 return '<section class="lane"><h4><i class="dot '+k+'"></i>'+l+' <small>'+items.length+'</small></h4>'+items.map(t=>btn('edit','<small class="tag p'+t.priority+'">'+priorities[t.priority]+'</small><b>'+esc(t.title)+'</b>'+(t.submission?'<small>✓ Hasil terkumpul</small>':'')+'<small>'+t.hours+' jam · '+fmt(t.due)+'</small>'+ (k==='blocked'?'<small class="red">Menunggu '+blocked(t,p.tasks).map(id=>esc(p.tasks.find(x=>x.id===id).title)).join(', ')+'</small>':'')+'<span>'+avatar(who(t.owner))+esc(who(t.owner).name)+'</span>','tile',t.id)).join('')+(!items.length?'<small>Belum ada tugas</small>':'')+'</section>'
 }).join('')
}
function graph(){
 const r=plan(p.tasks,p.team)
 if(!p.tasks.length)return '<p>Tambahkan tugas untuk memetakan prasyarat.</p>'
 return '<p>Pilih tugas untuk mengatur prasyarat. Garis mengarah dari prasyarat ke tugas berikutnya.</p><div class="map"><div id="nodes"><svg id="edges" aria-hidden="true"></svg>'+Array.from({length:Math.max(...[...r.done.values()].map(d=>d.level))},(_,i)=>'<div><small>TAHAP '+(i+1)+'</small>'+r.order.filter(t=>r.done.get(t.id).level===i+1).map(t=>{
 const count=p.tasks.filter(x=>blocked(x,p.tasks).includes(t.id)).length
 return btn('edit','<span><i class="dot '+state(t,p.tasks)+'"></i>'+labels[state(t,p.tasks)]+'</span><b>'+esc(t.title)+'</b><small>'+esc(who(t.owner).name)+'</small>'+(count?'<small class="red">Menahan '+count+' tugas</small>':''),'tile',t.id)
 }).join('')+'</div>').join('')+'</div></div>'
}
function lines(){
 if(!$('#nodes'))return
 let markup='<defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10" fill="#8066db"/></marker></defs>'
 let route=0
 const find=id=>[...document.querySelectorAll('#nodes button')].find(b=>b.dataset.id===id).getBoundingClientRect()
 const g=$('#nodes').getBoundingClientRect()
 for(const t of p.tasks)for(const id of t.deps){
  const u=find(id),v=find(t.id),x=u.right-g.left,y=u.top-g.top+u.height/2,X=v.left-g.left,Y=v.top-g.top+v.height/2
  const lane=14+8*(route++%5)
  const path=X-x>140?'H'+(x+26)+'V'+lane+'H'+(X-26)+'V'+Y+'H'+X:'C'+(x+38)+' '+y+' '+(X-38)+' '+Y+' '+X+' '+Y
  markup+='<path d="M'+x+' '+y+path+'" fill="none" stroke="#8066db" stroke-width="2" marker-end="url(#arr)"/>'
 }
 $('#edges').innerHTML=markup
}
window.addEventListener('resize',lines)
document.fonts.ready.then(lines)
function compare(){
 scenario??=structuredClone(p.tasks)
 if(!scenario.length)return '<p>Tambahkan tugas untuk memulai simulasi.</p>'
 const a=plan(p.tasks,p.team),b=plan(scenario,p.team)
 const changed=JSON.stringify(scenario)!==JSON.stringify(p.tasks)
 return '<div class="box"><header><h3>Proyek asli → Skenario</h3>'+btn('reset','Atur ulang','bare')+'</header><p>Ubah satu atau beberapa tugas. Perubahan hanya disimpan ke proyek jika disetujui.</p><div class="comparisons">'+[['Estimasi selesai',a.days?fmt(finishDate(a.days)):'Selesai',b.days?fmt(finishDate(b.days)):'Selesai'],['Hari kerja',a.days,b.days],['Berisiko terlambat',a.late.length,b.late.length],['Tertahan',a.waiting.length,b.waiting.length],['Kelebihan beban',a.over.length,b.over.length]].map(([k,x,y])=>'<span>'+k+'<b>'+x+' → '+y+'</b></span>').join('')+'</div><p>'+p.team.map(m=>esc(m.name)+' '+a.load[m.id]+' → '+b.load[m.id]+' jam').join(' &nbsp; · &nbsp; ')+'</p><small>Estimasi memakai durasi penuh tugas terbuka. Prioritas antrean mengikuti status, waktu tersedia, tenggat, lalu prioritas. Kapasitas dibagi lima hari kerja.</small></div><section class="box"><header><h3>Ubah skenario</h3>'+(changed?btn('apply','Terapkan skenario','primary'):'')+'</header>'+scenario.map((t,i)=>btn('whatif',avatar(who(t.owner))+'<span>'+esc(t.title)+(JSON.stringify(t)!==JSON.stringify(p.tasks[i])?' •':'')+'<small>'+esc(who(t.owner).name)+' · '+t.hours+' jam · '+fmt(t.due)+' · '+labels[state(t,scenario)]+'</small></span>'+(b.late.includes(t)?'<small class="red">Risiko</small>':'')+I('edit'),'taskrow',t.id)).join('')+'</section>'
}
function note(){
 if(!meeting)meeting=sessionStorage.getItem('notes-'+p.id)||''
 if(drafts)return '<section class="box"><header><h3>Tinjau '+drafts.length+' usulan</h3><small>'+provider+'</small></header><div class="recap"><h3>Rangkuman rapat</h3><p>'+esc(summary)+'</p></div><p>Periksa estimasi dan prasyarat. Rekomendasi dapat diubah sebelum masuk ke papan.</p>'+drafts.map(t=>btn('draft',avatar(who(t.owner))+'<span>'+esc(t.title)+'<small>'+esc(who(t.owner).name)+' · '+fmt(t.due)+' · '+t.hours+' jam · '+priorities[t.priority]+' · '+t.deps.length+' prasyarat</small><small>'+explain(t,[...p.tasks,...drafts])+'</small></span>'+I('edit'),'taskrow',t.id)).join('')+'<div class="actions">'+btn('retry','Kembali ke catatan','secondary')+btn('approve','Setujui & simpan '+I('check'),'primary')+'</div></section>'
 return '<section class="box"><header><h3>Notulen untuk '+esc(p.name)+'</h3><a href="#meet" class="bare">Mulai rapat →</a></header><textarea id="meeting" maxlength="120000" placeholder="Tulis atau tempel catatan. Pisahkan setiap tindakan dengan baris baru.">'+esc(meeting)+'</textarea><label class="inline"><input type="checkbox" id="ollama"> Ringkas dengan Ollama di laptop · tugas dianalisis lokal</label><small>Hubungkan laptop di <a href="#external">Rapat eksternal</a> dahulu.</small><label class="inline"><input type="checkbox" id="cloud"> Kirim transkrip ke Gemini untuk rangkuman & tugas</label><small>Jika dicentang, teks rapat dikirim ke Gemini. Hindari data sensitif. Jika layanan tidak tersedia, analisis lokal digunakan.</small><div class="actions">'+btn('extract',I('spark')+' Analisis rapat','primary')+btn('discard','Hapus draf','bare')+'</div></section><section class="box"><h3>Riwayat rapat</h3>'+ (p.notes.map(n=>'<details><summary>'+esc(n.date)+' · '+esc(n.count)+' tugas</summary><p class="recap">'+esc(n.summary)+'</p><p class="wrap">'+esc(n.text)+'</p></details>').join('')||'<p>Catatan muncul setelah usulan disetujui.</p>')+'</section>'
}
function render(){
 cleanup?.();cleanup=null
 if(location.hash==='#supabase'&&!identity?.cloud){supabase(root,brand,p);return}
 if(location.hash==='#connect'&&!identity?.cloud){connect(root,brand,p);return}
 if(['#login','#register'].includes(location.hash)){login(root,brand);return}
 if(location.hash==='#external'||/^#meet(?:\/(?:[a-f0-9]{12}|[a-f0-9-]{36}))?$/.test(location.hash)){
  page='meet'
  scenario=null
  const finish=(text,ai)=>{
   auto=!!(text&&ai)
   if(text){
    if(p.demo){p=empty();projects.push(p);save()}
    const previous=sessionStorage.getItem('notes-'+p.id)
    if(previous&&previous!==text){auto=false;toast('Draf sebelumnya ikut ditampilkan. Periksa sebelum menganalisis.')}
    meeting=previous&&previous!==text&&!auto?previous+'\n\n'+text:text
    drafts=null;summary=''
    try{sessionStorage.setItem('notes-'+p.id,meeting)}catch{toast('Segera salin transkrip Anda.')}
   }
   location.hash='note'
  }
  cleanup=location.hash==='#external'?outside(root,brand,finish):room(root,brand,toast,p,save,finish)
  return
 }
 page=location.hash.slice(1)
 if(!Object.hasOwn(menu,page)){
  root.innerHTML=home()
  requestAnimationFrame(()=>{if(['features','how','faq'].includes(page))document.getElementById(page).scrollIntoView();else scrollTo(0,0)})
  return
 }
 const contents={overview,tasks:()=>'<div class="tools"><input placeholder="Cari tugas…" id="search" value="'+esc(search)+'"><select aria-label="Filter anggota" id="filter">'+options([['','Semua anggota'],...p.team.map(m=>[m.id,m.name])],filter)+'</select></div><div class="board">'+board()+'</div>',team:()=>'<section class="box"><header><h3>Kapasitas mingguan</h3>'+btn('member',I('plus')+' Anggota','secondary')+'</header>'+meters()+'<p>Total estimasi semua tugas terbuka dibandingkan kapasitas satu minggu.</p></section><div class="members">'+p.team.map(m=>btn('member',avatar(m)+'<b>'+esc(m.name)+'</b><span>'+esc(m.role)+'</span><small>'+esc(m.skills)+'</small>'+I('edit'),'box',m.id)).join('')+'</div>',graph,sim:compare,note}
 root.innerHTML='<div class="workspace"><aside id="side">'+brand+picker()+'<a href="#meet">'+I('team')+' Ruang rapat</a><a href="#external">'+I('note')+' Rapat eksternal</a>'+btn('create',I('plus')+' Proyek baru','bare')+'<small>RUANG KERJA</small>'+nav()+'<div class="bottom">'+(identity?btn('logout',esc(identity.name)+' · Keluar','bare'):'<a href="#login">Masuk / Daftar</a>')+btn('settings',I('folder')+' Kelola proyek','bare')+'<a href="#home">'+I('back')+' Beranda</a>'+(identity?.cloud?'<button type="button" class="bare" id="sync" data-do="sync">'+esc(syncLabel())+'</button>':'<a class="cloudLink" href="#connect">☁ Sinkronkan perangkat</a><small>Disimpan di browser ini</small>')+'</div></aside><main class="work"><header>'+btn('menu',I('menu'),'mobile')+'<div><small>'+esc(p.name)+(p.demo?' · Contoh':'')+'</small><h2>'+menu[page]+'</h2></div><div class="actions">'+(page==='overview'?'<a class="secondary" href="#note">'+I('spark')+' Dari rapat</a>':'')+(page!=='sim'&&page!=='note'?btn('add',I('plus')+' Tugas','primary'):'')+'</div></header>'+(page==='overview'?'<div class="dashIntro"><div><small>TASKLY MEET</small><h2>Halo, '+esc(identity?.name||p.team[0].name)+'.</h2><p>Mulai rapat, masukkan kode tim, atau catat diskusi dari tab lain.</p><div class="actions"><a href="#meet" class="primary">Buka ruang rapat</a><a href="#external" class="secondary">Transkrip dari tab</a></div></div><div class="stackArt" aria-hidden="true"><b>✓</b><i>✦</i></div></div>':'')+contents[page]()+'</main></div>'
 if($('#ollama')){
  $('#ollama').onchange=()=>{$('#cloud').checked=false}
  $('#cloud').onchange=()=>{$('#ollama').checked=false}
 }
 if(page==='note'&&auto&&$('#cloud')){auto=false;$('#cloud').checked=true;analyze($('[data-do="extract"]'))}
 requestAnimationFrame(lines)
}
function field(name,label,value='',type='text',extra=''){
 return '<label>'+label+'<input type="'+type+'" name="'+name+'" required value="'+esc(value)+'" '+extra+'></label>'
}
function select(name,label,items,val){
 return '<label>'+label+'<select name="'+name+'">'+options(items,val)+'</select></label>'
}
function dialog(title,body,submit,action,remove){
 pop.innerHTML='<form><header><h3>'+title+'</h3>'+btn('close',I('close'),'bare')+'</header>'+body+'<p role="alert" id="error"></p><div class="actions">'+(remove?btn('remove',I('trash')+' Hapus','bare red'):'')+'<button class="primary">'+submit+'</button></div></form>'
 pop.showModal()
 $('form').onsubmit=e=>{
  e.preventDefault()
  try{
   const data=Object.fromEntries(new FormData(e.target))
   if(Object.entries(data).some(([k,x])=>k!=='desc'&&k!=='submission'&&!x.trim()))throw Error('Lengkapi semua kolom.')
   action(data);pop.close();save();render()
  }catch(err){$('#error').textContent=err.message}
 }
 if(remove)$('#popup [data-do="remove"]').onclick=()=>{
  try{if(remove()){pop.close();save();render()}}catch(err){$('#error').textContent=err.message}
 }
}
function member(id){
 const m=who(id)||{id:uid(),capacity:30}
 dialog(id?'Edit anggota':'Tambah anggota',field('name','Nama',m.name,'text','maxlength="55"')+field('role','Peran',m.role,'text','maxlength="50"')+field('skills','Keahlian (pisahkan dengan koma)',m.skills,'text','maxlength="180"')+field('capacity','Kapasitas per minggu (jam)',m.capacity,'number','min="1" max="100"'),'Simpan',d=>{
  if(p.team.some(x=>x.name.toLowerCase()===d.name.trim().toLowerCase()&&x.id!==id))throw Error('Nama sudah digunakan.')
  Object.assign(m,d,{capacity:+d.capacity,name:d.name.trim()})
  if(!id)p.team.push(m);scenario=null
 },id&&(()=>{
  if(p.team.length===1||[...p.tasks,...(drafts||[])].some(t=>t.owner===id))throw Error('Tim perlu minimal satu anggota. Alihkan tugas anggota ini terlebih dahulu.')
  if(!confirm('Hapus anggota ini?'))return false
  p.team=p.team.filter(x=>x.id!==id);scenario=null;filter='';return true
 }))
}
function explain(t,list){
 const {m,hits,count,rate,used,score}=rank(t,list,p.team)[0]
 return 'Saran '+esc(m.name)+' ('+score+'/100) · '+(hits.length?'Cocok dengan '+esc(hits.join(', ')):'Belum ada kata kunci cocok')+' · '+used+'/'+m.capacity+' jam terpakai · '+(count?rate+'% tepat waktu':'Riwayat netral')
}
function safeLink(url){try{const u=new URL(url);return u.protocol==='https:'&&!u.username&&!u.password}catch{return false}}
function edit(id,kind){
 const list=kind==='whatif'?scenario:kind==='draft'?drafts:p.tasks
 const all=kind==='draft'?[...p.tasks,...drafts]:list
 const t=list.find(x=>x.id===id)||{id:uid(),title:'',hours:4,priority:2,due:day(5),owner:p.team[0].id,desc:'',deps:[],status:'todo'}
 const dep=all.filter(x=>x.id!==id)
 dialog(kind==='whatif'?'Simulasi tugas':id?'Tinjau tugas':'Tambah tugas',field('title','Judul',t.title,'text','maxlength="140"')+'<label>Deskripsi<textarea name="desc" maxlength="800">'+esc(t.desc)+'</textarea></label><div class="pair">'+field('hours','Estimasi jam',t.hours,'number','min="0.5" max="500" step="0.5"')+field('due','Tenggat',t.due,'date')+select('priority','Prioritas',[[1,'Rendah'],[2,'Sedang'],[3,'Tinggi']],t.priority)+select('status','Status',[['todo','Antrean'],['doing','Dikerjakan'],['done','Selesai']],t.status)+'</div><label>Tautan pengumpulan<input type="url" name="submission" placeholder="https://…" value="'+esc(t.submission||'')+'"></label>'+(safeLink(t.submission)?'<a target="_blank" rel="noopener noreferrer" href="'+esc(t.submission)+'">Buka hasil kerja ↗</a>':'')+(t.submittedBy?'<small>Dikirim oleh '+esc(t.submittedBy)+' · '+esc(t.submittedAt)+'</small>':'')+select('owner','Penanggung jawab',p.team.map(m=>[m.id,m.name]),t.owner)+'<div class="reason"><div id="why"></div><small>Kecocokan peran 45% · Sisa kapasitas 35% · Ketepatan waktu 20%. Tanpa riwayat, nilai awal 50%.</small>'+btn('suggest','Gunakan saran','bare')+'</div>'+(dep.length?'<details><summary>Prasyarat ('+t.deps.length+')</summary>'+dep.map(x=>'<label class="inline"><input name="dep" type="checkbox" value="'+x.id+'" '+(t.deps.includes(x.id)?'checked':'')+'>'+esc(x.title)+' · '+labels[state(x,all)]+'</label>').join('')+'</details>':''),kind==='whatif'?'Hitung ulang':'Simpan',d=>{
  const next={...t,...d,hours:+d.hours,priority:+d.priority,closed:d.status==='done'?t.closed||iso():'',deps:new FormData($('form')).getAll('dep')}
  if(d.submission&&!safeLink(d.submission))throw Error('Gunakan tautan HTTPS yang valid.')
  if((t.submission||'')!==d.submission){
   next.submittedBy=d.submission?(identity?.name||'Pengelola'):''
   next.submittedAt=d.submission?iso():''
  }
  delete next.dep
  plan([...all.filter(x=>x.id!==id),next],p.team)
  if(id)Object.assign(t,next);else list.push(next)
  if(kind!=='whatif')scenario=null
 },id&&kind!=='whatif'&&(()=>{
  if([...p.tasks,...(drafts||[])].some(x=>x.deps.includes(id)))throw Error('Lepaskan tugas ini dari prasyarat terlebih dahulu.')
  if(!confirm('Hapus tugas ini?'))return false
  list.splice(list.indexOf(t),1);scenario=null
  if(!drafts?.length)drafts=null
  return true
 }))
 const refresh=()=>{
  const d=Object.fromEntries(new FormData($('form')))
  const v={...t,...d,hours:+d.hours}
  $('#why').innerHTML=explain(v,all)
  $('#popup [data-do="suggest"]').onclick=()=>{$('form').elements.owner.value=rank(v,all,p.team)[0].m.id}
 }
 $('form').oninput=refresh;refresh()
}
function switchProject(project){
 p=project;scenario=drafts=null;filter=search=meeting='';save();location.hash='overview';render()
}
function setup(){
 dialog('Proyek baru',field('name','Nama proyek','','text','maxlength="60"')+field('person','Nama Anda','','text','maxlength="55"')+field('role','Peran','Project Manager','text','maxlength="50"')+'<small>Tambahkan anggota lain di menu Anggota tim.</small>'+btn('import','Impor proyek JSON','bare'),'Buat proyek',d=>{
  const project={id:uid(),name:d.name,team:[{id:uid(),name:d.person.trim(),role:d.role,skills:d.role,capacity:30}],tasks:[],notes:[]}
  projects.push(project);switchProject(project)
 })
}
function loadProject(){
 const f=document.createElement('input');f.type='file';f.accept='.json'
 f.onchange=async()=>{
  try{
   if(f.files[0].size>2000000)throw Error()
   const parsed=JSON.parse(await f.files[0].text())
   const imported=Array.isArray(parsed)?parsed:[parsed]
   if(!imported.length||imported.length>150)throw Error()
   for(const x of imported){
   const valid=s=>typeof s==='string'&&s.trim()
   const validId=s=>typeof s==='string'&&/^[a-zA-Z0-9-]{1,60}$/.test(s)&&!Object.hasOwn(Object.prototype,s)
   if(!valid(x.name)||!x.team.length||x.team.length>200||new Set(x.team.map(m=>m.id)).size!==x.team.length||
   !x.team.every(m=>validId(m.id)&&valid(m.name)&&valid(m.role)&&typeof m.skills==="string"&&Number.isFinite(m.capacity)&&m.capacity>=1&&m.capacity<=100)||
   x.tasks.length>1000||!x.tasks.every(t=>validId(t.id)&&valid(t.title)&&typeof t.desc==='string'&&['todo','doing','done'].includes(t.status)&&[1,2,3].includes(t.priority)&&Number.isFinite(t.hours)&&t.hours>0&&t.hours<=500&&day(0,t.due)===t.due&&Array.isArray(t.deps))||!Array.isArray(x.notes)||!x.notes.every(n=>n&&typeof n.text==='string'))throw Error()
   plan(x.tasks,x.team);x.id=uid()
   }
   projects.push(...imported);pop.close();switchProject(imported[0])
  }catch{toast('Berkas tidak valid. Pilih ekspor JSON Taskly maksimal 2 MB.')}
 }
 f.click()
}
async function analyze(el){
 if(busy)return
 const project=p
 meeting=$('#meeting').value.trim()
 if(meeting.length>120000)return toast('Bagi transkrip menjadi bagian maksimal 120.000 karakter.')
 if(!meeting)return toast('Tulis catatan rapat terlebih dahulu.')
 busy=true;el.disabled=true;el.textContent='Menyusun tugas…'
 const text=meeting
 let rows,recap='';provider='NLP lokal'
 try{
  if($('#ollama').checked){
   const parts=[]
   for(const part of text.match(/[\s\S]{1,5500}(?:\n|$)|[\s\S]{1,5500}/g)){
    if(!el.isConnected)return
    parts.push((await laptop('plan',{text:part})).summary)
   }
   recap=parts.join('\n');provider='Ollama + NLP lokal'
  }else if($('#cloud').checked){
   const chunks=text.match(/[\s\S]{1,14500}(?:\n|$)|[\s\S]{1,14500}/g)
   const merged=[],summaries=[]
   for(const part of chunks){
   if(!el.isConnected)return
   const r=await fetch('/api/plan',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:part,date:iso()}),signal:AbortSignal.timeout(28000)})
   if(!r.ok)throw Error()
   const data=await r.json()
   if(data.provider!=='Gemini'){toast(data.reason||'Gemini tidak tersedia.');break}
   const offset=merged.length
   merged.push(...data.items.map(x=>({...x,after:x.after.map(i=>i+offset)})))
   summaries.push(data.summary)
   }
   if(summaries.length===chunks.length){rows=merged;recap=summaries.join('\n');provider='Gemini'}
  }
 }catch{toast('AI tidak tersedia. Menggunakan analisis lokal.')}
 finally{busy=false;el.disabled=false;el.innerHTML=I('spark')+' Analisis rapat'}
 if(project!==p||text!==meeting.trim()||page!=='note'||!el.isConnected)return
 rows??=extract(text)
 summary=recap||summarize(text)
 drafts=[]
 for(const row of rows){
  const t={id:uid(),title:row.title.slice(0,140),desc:row.desc.slice(0,800),hours:Math.max(.5,Math.round(row.hours*2)/2),due:row.due,priority:row.priority,status:'todo',deps:row.after.map(i=>drafts[i].id)}
  t.owner=rank(t,[...p.tasks,...drafts],p.team)[0].m.id;drafts.push(t)
 }
 render()
}
document.addEventListener('input',e=>{
 if(e.target.id==='meeting'){meeting=e.target.value;try{sessionStorage.setItem('notes-'+p.id,meeting)}catch{}}
 if(e.target.id==='search'){search=e.target.value;$('.board').innerHTML=board()}
})
document.addEventListener('change',e=>{
 if(e.target.id==='filter'){filter=e.target.value;$('.board').innerHTML=board()}
 if(e.target.id==='project')switchProject(projects.find(x=>x.id===e.target.value))
})
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]')
 if(!b)return
 const {do:act,id}=b.dataset
 switch(act){
 case 'start':case 'create':setup();break
 case 'import':loadProject();break
 case 'menu':$('#side').classList.toggle('open');break
 case 'sync':sync(true);break
 case 'logout':disconnect();break
 case 'settings':dialog('Kelola proyek',field('name','Nama proyek',p.name,'text','maxlength="60"')+btn('export','Ekspor JSON','secondary')+btn('import','Impor JSON','bare')+'<small>Riwayat rapat ikut diekspor. Simpan file di tempat aman.</small>','Simpan',d=>p.name=d.name,()=>{
  if(!confirm('Hapus proyek beserta tugas dan catatannya?'))return false
  projects=projects.filter(x=>x!==p);if(!projects.length)projects=[empty()]
  switchProject(projects[0]);return true
 });break
 case 'export':{
  const a=document.createElement('a');a.download='Taskly-'+iso()+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(p)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);break
 }
 case 'member':member(id);break
 case 'add':case 'edit':case 'draft':case 'whatif':edit(id,act);break
 case 'close':pop.close();break
 case 'discard':if(confirm('Hapus draf notulen di tab ini?')){meeting='';sessionStorage.removeItem('notes-'+p.id);render()}break
 case 'extract':analyze(b);break
 case 'retry':drafts=null;render();break
 case 'approve':
  try{plan([...p.tasks,...drafts],p.team)}catch(err){return toast(err.message)}
  p.notes.unshift({summary,text:meeting,date:iso(),count:drafts.length});p.tasks.push(...drafts);if(!save()){p.notes.shift();p.tasks.splice(p.tasks.length-drafts.length);return}sessionStorage.removeItem('notes-'+p.id);drafts=scenario=null;meeting=search=filter='';location.hash='tasks';toast('Catatan dan hasil tinjauan tersimpan.');break
 case 'reset':scenario=null;render();break
 case 'apply':if(confirm('Terapkan skenario ke proyek asli?')){p.tasks=scenario;scenario=null;save();render();toast('Skenario diterapkan.')}break
 }
})
document.addEventListener('click',e=>{if(!e.target.closest('[data-do="menu"]')&&$('#side')&&(!e.target.closest('#side')||e.target.closest('#side a')))$('#side').classList.remove('open')})
if(identity?.cloud){
 const pull=()=>sync(false,()=>['#overview','#tasks','#team'].includes(location.hash)&&!pop.open&&!drafts&&!scenario&&!busy&&!document.hidden&&!document.activeElement?.matches('input,textarea,select'))
 pull()
 window.addEventListener('online',pull)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)pull()})
}
window.onhashchange=()=>{pop.close();scrollTo(0,0);render()}
render()
