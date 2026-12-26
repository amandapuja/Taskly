import {iso,day,finishDate,plan,rank,extract,blocked} from './engine.mjs'
import {icon as I,art} from './art.mjs'
const $=s=>document.querySelector(s),root=$('#app'),pop=$('#popup'),key='taskly.v1'
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const uid=()=>crypto.randomUUID()
const fmt=s=>new Date(s+'T12:00:00').toLocaleDateString('id-ID',{day:'numeric',month:'short'})
const menu={overview:'Ringkasan',tasks:'Papan tugas',note:'Catatan rapat',team:'Anggota tim',graph:'Dependensi',sim:'Simulasi'}
const labels={todo:'Antrean',doing:'Dikerjakan',blocked:'Tertahan',done:'Selesai'}
const priorities=['','Rendah','Sedang','Tinggi']
const btn=(act,label,cls='',id='')=>'<button type="button" class="'+cls+'" data-do="'+act+'" data-id="'+esc(id)+'">'+label+'</button>'
const brand='<a class="brand" href="#home"><img src="logo.svg" alt="">Taskly</a>'
const nav=()=>Object.entries(menu).map(([k,v])=>'<a class="'+(page===k?'selected':'')+'" href="#'+k+'">'+I(k)+v+'</a>').join('')
const avatar=m=>'<i class="av c'+(m.name.charCodeAt(0)%5)+'">'+esc(m.name.trim().split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase())+'</i>'
const seed=()=>{
 const team=[['Dina Putri','Product Manager','riset koordinasi konten brief',24],['Raka Adi','UI Designer','desain wireframe prototipe visual logo UI',26],['Nadia Sari','Frontend Developer','frontend halaman implementasi website',30],['Bima R.','Backend Developer','API integrasi database backend',28]].map(([name,role,skills,capacity],i)=>({id:'m'+i,name,role,skills,capacity}))
 const tasks=[
 ['Riset kebutuhan pengguna',0,6,'done',[],0],['Susun brief produk',0,4,'done',['t0'],1],['Desain halaman utama',1,12,'doing',['t1'],2],['Siapkan API produk',3,16,'doing',[],3],['Implementasi halaman utama',2,18,'todo',['t2'],4],['Integrasi katalog produk',2,12,'todo',['t3','t4'],6],['Siapkan konten peluncuran',0,8,'todo',[],5],['Uji prototipe',1,6,'todo',[],4]
 ].map(([title,n,hours,status,deps,d],i)=>({id:'t'+i,title,desc:'',owner:'m'+n,hours,status,deps,due:day(d),priority:i%2?2:3,closed:status==='done'?iso():''}))
 return {id:uid(),name:'Peluncuran Website',team,tasks,notes:[],demo:true}
}
let projects=JSON.parse(localStorage.getItem(key)||'null')||[seed()]
let p=projects.find(x=>x.id===localStorage.getItem('tp'))||projects[0],page,scenario,drafts,mode,search='',filter='',noticeTimer,meeting='',provider='',busy=false
function save(){
 try{localStorage.setItem(key,JSON.stringify(projects));localStorage.setItem('tp',p.id)}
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
 const old=p;p=seed()
 const preview='<div class="preview"><aside>'+brand+'<small>RUANG KERJA</small>'+nav()+'</aside><div><div class="between"><div><small>Proyek / Ringkasan</small><h3>Peluncuran Website</h3></div><span class="primary">'+I('plus')+' Tambah tugas</span></div>'+overview()+'</div></div>';p=old
 return '<div class="home"><header class="top frame">'+brand+'<nav><a href="#features">Fitur</a><a href="#how">Cara kerja</a><a href="#faq">FAQ</a></nav><a href="#overview" class="primary">Buka dasbor '+I('arrow')+'</a></header><main><section class="hero frame">'+art+'<span class="eyebrow">'+I('spark')+' Asisten proyek berbasis AI</span><h1>Dari rapat ke<br><em>rencana kerja.</em></h1><p>Ubah catatan rapat jadi tugas, bagi kerja sesuai kapasitas tim, dan lihat hambatan sebelum proyek berjalan.</p><div class="actions">'+btn('start','Mulai proyek '+I('arrow'),'primary')+'<a class="secondary" href="#overview">'+I('board')+' Lihat dasbor</a></div></section><div class="showcase frame"><div inert>'+preview+'</div><a class="cover" aria-label="Buka dasbor interaktif" href="#overview"></a></div><section id="features" class="frame section"><small>FITUR TASKLY</small><h2>Semua tahu langkah berikutnya.</h2><div class="features">'+[['note','Notulen jadi tugas','Tinjau tugas, durasi, prioritas, dan tenggat hasil analisis rapat.'],['team','Pembagian kerja','Bandingkan kecocokan peran, kapasitas, dan ketepatan waktu.'],['graph','Peta dependensi','Lihat pekerjaan yang tertahan dan tugas mana yang perlu selesai dulu.'],['sim','Simulasi tim','Uji jadwal alternatif tanpa mengubah proyek asli.']].map(([k,t,v],i)=>'<a href="#'+k+'"><i class="c'+i+'">'+I(k)+'</i><h3>'+t+'</h3><p>'+v+'</p>'+I('arrow')+'</a>').join('')+'</div></section><section class="frame section steps" id="how"><div><small>CARA KERJA</small><h2>Tiga langkah<br>setelah rapat.</h2>'+btn('start','Buat proyek '+I('arrow'),'primary')+'</div><div>'+['Tambahkan anggota dan kapasitas tim.','Tempel notulen, lalu tinjau saran Taskly.','Setujui tugas dan uji jadwal di Simulasi.'].map((s,i)=>'<p><b>0'+(i+1)+'</b>'+s+'</p>').join('')+'</div></section><section class="frame section" id="faq"><h2>Pertanyaan umum</h2>'+[['Siapa yang menentukan pembagian tugas?','PM dan tim. Taskly memberikan saran yang bisa diubah sebelum disetujui.'],['Di mana catatan saya tersimpan?','Proyek tersimpan di browser perangkat ini. Ekspor JSON untuk memindahkannya. Mode lokal tidak mengirim catatan. Mode Gemini mengirim teks rapat untuk dianalisis.'],['Bagaimana jadwal dihitung?','Taskly memakai lima hari kerja per minggu dengan kapasitas tiap anggota dibagi rata per hari. Hari libur khusus belum dihitung.']].map(([s,v])=>'<details><summary>'+s+'</summary><p>'+v+'</p></details>').join('')+'</section></main><footer class="frame">'+brand+'<span>The Solutionists · IFEST 2026</span></footer></div>'
}
function board(){
 const list=p.tasks.filter(t=>(!filter||t.owner===filter)&&(t.title+' '+t.desc).toLowerCase().includes(search.toLowerCase()))
 return Object.entries(labels).map(([k,l])=>{
 const items=list.filter(t=>state(t,p.tasks)===k)
 return '<section class="lane"><h4><i class="dot '+k+'"></i>'+l+' <small>'+items.length+'</small></h4>'+items.map(t=>btn('edit','<small class="tag p'+t.priority+'">'+priorities[t.priority]+'</small><b>'+esc(t.title)+'</b><small>'+t.hours+' jam · '+fmt(t.due)+'</small>'+ (k==='blocked'?'<small class="red">Menunggu '+blocked(t,p.tasks).map(id=>esc(p.tasks.find(x=>x.id===id).title)).join(', ')+'</small>':'')+'<span>'+avatar(who(t.owner))+esc(who(t.owner).name)+'</span>','tile',t.id)).join('')+(!items.length?'<small>Belum ada tugas</small>':'')+'</section>'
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
const sample='Susun brief produk, estimasi 3 jam, besok.\nDesain halaman katalog setelah brief selesai, 6 jam, prioritas tinggi.\nSiapkan API produk, 5 jam.\nImplementasi katalog setelah desain selesai, 8 jam.'
function note(){
 if(drafts)return '<section class="box"><header><h3>Tinjau '+drafts.length+' usulan</h3><small>'+provider+'</small></header><p>Periksa estimasi dan prasyarat. Rekomendasi dapat diubah sebelum masuk ke papan.</p>'+drafts.map(t=>btn('draft',avatar(who(t.owner))+'<span>'+esc(t.title)+'<small>'+esc(who(t.owner).name)+' · '+fmt(t.due)+' · '+t.hours+' jam · '+priorities[t.priority]+' · '+t.deps.length+' prasyarat</small><small>'+explain(t,[...p.tasks,...drafts])+'</small></span>'+I('edit'),'taskrow',t.id)).join('')+'<div class="actions">'+btn('retry','Kembali ke catatan','secondary')+btn('approve','Setujui & simpan '+I('check'),'primary')+'</div></section>'
 return '<section class="box"><header><h3>Notulen untuk '+esc(p.name)+'</h3>'+btn('sample','Isi contoh','bare')+'</header><textarea id="meeting" maxlength="15000" placeholder="Tulis atau tempel catatan. Pisahkan setiap tindakan dengan baris baru.">'+esc(meeting)+'</textarea><label class="inline"><input type="checkbox" id="cloud"> Analisis dengan Gemini</label><small>Jika dicentang, teks rapat dikirim ke Gemini. Hindari data sensitif. Jika layanan tidak tersedia, analisis lokal digunakan.</small><div class="actions">'+btn('extract',I('spark')+' Susun tugas','primary')+'</div></section><section class="box"><h3>Riwayat rapat</h3>'+ (p.notes.map(n=>'<details><summary>'+esc(n.date)+' · '+esc(n.count)+' tugas</summary><p class="wrap">'+esc(n.text)+'</p></details>').join('')||'<p>Catatan muncul setelah usulan disetujui.</p>')+'</section>'
}
function render(){
 page=location.hash.slice(1)
 if(!Object.hasOwn(menu,page)){
  root.innerHTML=home()
  requestAnimationFrame(()=>{if(['features','how','faq'].includes(page))document.getElementById(page).scrollIntoView();else scrollTo(0,0)})
  return
 }
 const contents={overview,tasks:()=>'<div class="tools"><input placeholder="Cari tugas…" id="search" value="'+esc(search)+'"><select aria-label="Filter anggota" id="filter">'+options([['','Semua anggota'],...p.team.map(m=>[m.id,m.name])],filter)+'</select></div><div class="board">'+board()+'</div>',team:()=>'<section class="box"><header><h3>Kapasitas mingguan</h3>'+btn('member',I('plus')+' Anggota','secondary')+'</header>'+meters()+'<p>Total estimasi semua tugas terbuka dibandingkan kapasitas satu minggu.</p></section><div class="members">'+p.team.map(m=>btn('member',avatar(m)+'<b>'+esc(m.name)+'</b><span>'+esc(m.role)+'</span><small>'+esc(m.skills)+'</small>'+I('edit'),'box',m.id)).join('')+'</div>',graph,sim:compare,note}
 root.innerHTML='<div class="workspace"><aside id="side">'+brand+picker()+btn('create',I('plus')+' Proyek baru','bare')+'<small>RUANG KERJA</small>'+nav()+'<div class="bottom">'+btn('settings',I('folder')+' Kelola proyek','bare')+'<a href="#home">'+I('back')+' Beranda</a><small>Disimpan di browser ini</small></div></aside><main class="work"><header>'+btn('menu',I('menu'),'mobile')+'<div><small>'+esc(p.name)+(p.demo?' · Contoh':'')+'</small><h2>'+menu[page]+'</h2></div><div class="actions">'+(page==='overview'?'<a class="secondary" href="#note">'+I('spark')+' Dari rapat</a>':'')+(page!=='sim'&&page!=='note'?btn('add',I('plus')+' Tugas','primary'):'')+'</div></header>'+contents[page]()+'</main></div>'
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
   if(Object.entries(data).some(([k,x])=>k!=='desc'&&!x.trim()))throw Error('Lengkapi semua kolom.')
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
function edit(id,kind){
 const list=kind==='whatif'?scenario:kind==='draft'?drafts:p.tasks
 const all=kind==='draft'?[...p.tasks,...drafts]:list
 const t=list.find(x=>x.id===id)||{id:uid(),title:'',hours:4,priority:2,due:day(5),owner:p.team[0].id,desc:'',deps:[],status:'todo'}
 const dep=all.filter(x=>x.id!==id)
 dialog(kind==='whatif'?'Simulasi tugas':id?'Tinjau tugas':'Tambah tugas',field('title','Judul',t.title,'text','maxlength="140"')+'<label>Deskripsi<textarea name="desc" maxlength="800">'+esc(t.desc)+'</textarea></label><div class="pair">'+field('hours','Estimasi jam',t.hours,'number','min="0.5" max="500" step="0.5"')+field('due','Tenggat',t.due,'date')+select('priority','Prioritas',[[1,'Rendah'],[2,'Sedang'],[3,'Tinggi']],t.priority)+select('status','Status',[['todo','Antrean'],['doing','Dikerjakan'],['done','Selesai']],t.status)+'</div>'+select('owner','Penanggung jawab',p.team.map(m=>[m.id,m.name]),t.owner)+'<div class="reason"><div id="why"></div><small>Kecocokan peran 45% · Sisa kapasitas 35% · Ketepatan waktu 20%. Tanpa riwayat, nilai awal 50%.</small>'+btn('suggest','Gunakan saran','bare')+'</div>'+(dep.length?'<details><summary>Prasyarat ('+t.deps.length+')</summary>'+dep.map(x=>'<label class="inline"><input name="dep" type="checkbox" value="'+x.id+'" '+(t.deps.includes(x.id)?'checked':'')+'>'+esc(x.title)+' · '+labels[state(x,all)]+'</label>').join('')+'</details>':''),kind==='whatif'?'Hitung ulang':'Simpan',d=>{
  const next={...t,...d,hours:+d.hours,priority:+d.priority,closed:d.status==='done'?t.closed||iso():'',deps:new FormData($('form')).getAll('dep')}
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
   const x=JSON.parse(await f.files[0].text())
   const valid=s=>typeof s==='string'&&s.trim()
   const validId=s=>typeof s==='string'&&/^[a-zA-Z0-9-]{1,60}$/.test(s)&&!Object.hasOwn(Object.prototype,s)
   if(!valid(x.name)||!x.team.length||x.team.length>200||new Set(x.team.map(m=>m.id)).size!==x.team.length||
   !x.team.every(m=>validId(m.id)&&valid(m.name)&&valid(m.role)&&valid(m.skills)&&Number.isFinite(m.capacity)&&m.capacity>=1&&m.capacity<=100)||
   x.tasks.length>1000||!x.tasks.every(t=>validId(t.id)&&valid(t.title)&&typeof t.desc==='string'&&['todo','doing','done'].includes(t.status)&&[1,2,3].includes(t.priority)&&Number.isFinite(t.hours)&&t.hours>0&&t.hours<=500&&day(0,t.due)===t.due&&Array.isArray(t.deps))||!Array.isArray(x.notes)||!x.notes.every(n=>n&&typeof n.text==='string'))throw Error()
   plan(x.tasks,x.team);x.id=uid();projects.push(x);pop.close();switchProject(x)
  }catch{toast('Berkas tidak valid. Pilih ekspor JSON Taskly maksimal 2 MB.')}
 }
 f.click()
}
async function analyze(el){
 if(busy)return
 const project=p
 meeting=$('#meeting').value.trim()
 if(!meeting)return toast('Tulis catatan rapat terlebih dahulu.')
 busy=true;el.disabled=true;el.textContent='Menyusun tugas…'
 const text=meeting
 let rows;provider='NLP lokal'
 try{
  if($('#cloud').checked){
   const r=await fetch('/api/plan',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text,date:iso()}),signal:AbortSignal.timeout(28000)})
   if(!r.ok)throw Error()
   const data=await r.json();rows=data.items;provider=data.provider
   if(provider!=='Gemini')toast('Gemini tidak tersedia. Menggunakan analisis lokal.')
  }
 }catch{toast('Gemini tidak tersedia. Menggunakan analisis lokal.')}
 finally{busy=false;el.disabled=false;el.innerHTML=I('spark')+' Susun tugas'}
 if(project!==p||text!==meeting.trim()||page!=='note'||!el.isConnected)return
 rows??=extract(text)
 if(!rows.length)return toast('Belum ditemukan tindakan. Tambahkan tugas yang lebih spesifik.')
 drafts=[]
 for(const row of rows){
  const t={id:uid(),title:row.title.slice(0,140),desc:row.desc.slice(0,800),hours:Math.max(.5,Math.round(row.hours*2)/2),due:row.due,priority:row.priority,status:'todo',deps:row.after.map(i=>drafts[i].id)}
  t.owner=rank(t,[...p.tasks,...drafts],p.team)[0].m.id;drafts.push(t)
 }
 render()
}
document.addEventListener('input',e=>{
 if(e.target.id==='meeting')meeting=e.target.value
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
 case 'settings':dialog('Kelola proyek',field('name','Nama proyek',p.name,'text','maxlength="60"')+btn('export','Ekspor JSON','secondary')+btn('import','Impor JSON','bare')+'<small>Riwayat rapat ikut diekspor. Simpan file di tempat aman.</small>','Simpan',d=>p.name=d.name,()=>{
  if(!confirm('Hapus proyek beserta tugas dan catatannya?'))return false
  projects=projects.filter(x=>x!==p);if(!projects.length)projects=[seed()]
  switchProject(projects[0]);return true
 });break
 case 'export':{
  const a=document.createElement('a');a.download='Taskly-'+iso()+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(p)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);break
 }
 case 'member':member(id);break
 case 'add':case 'edit':case 'draft':case 'whatif':edit(id,act);break
 case 'close':pop.close();break
 case 'sample':meeting=$('#meeting').value=sample;break
 case 'extract':analyze(b);break
 case 'retry':drafts=null;render();break
 case 'approve':
  try{plan([...p.tasks,...drafts],p.team)}catch(err){return toast(err.message)}
  p.notes.unshift({text:meeting,date:iso(),count:drafts.length});p.tasks.push(...drafts);drafts=scenario=null;meeting=search=filter='';save();location.hash='tasks';toast('Tugas tersimpan di papan.');break
 case 'reset':scenario=null;render();break
 case 'apply':if(confirm('Terapkan skenario ke proyek asli?')){p.tasks=scenario;scenario=null;save();render();toast('Skenario diterapkan.')}break
 }
})
document.addEventListener('click',e=>{if(!e.target.closest('[data-do="menu"]')&&$('#side')&&(!e.target.closest('#side')||e.target.closest('#side a')))$('#side').classList.remove('open')})
window.onhashchange=()=>{pop.close();scrollTo(0,0);render()}
render()
