import {summarize,iso,blocked,plan} from './engine.mjs'

export function snapshot(project){
 const {name,tasks,team}=project
 return {name,tasks:tasks.map(t=>({
  submitted:!!t.submission,id:t.id,title:t.title,status:t.status,due:t.due,
  owner:team.find(m=>m.id===t.owner)?.name||'',
  waiting:blocked(t,tasks).map(id=>tasks.find(x=>x.id===id).title)
 }))}
}
export function change(project,request){
 const {id,from,to}=request
 const task=project.tasks.find(t=>t.id===id)
 if(!task||task.status!==from||!['todo','doing','done'].includes(to))throw Error('Status sudah berubah. Periksa papan terbaru.')
 const tasks=project.tasks.map(t=>t!==task?t:{...t,status:to,closed:to==='done'?iso():''})
 plan(tasks,project.team)
 project.tasks=tasks
}
const $=id=>document.getElementById(id)
const labels={todo:'Antrean',doing:'Dikerjakan',done:'Selesai'}
function element(tag,txt,style){
 const el=document.createElement(tag)
 if(style)el.className=style
 el.textContent=txt
 return el
}
export function collaboration({host,project,save,toast,broadcast,send,lines}){
 let shared=null,recap='',running=false,ended=false,controller
 const panel=element('section','','box together')
 panel.innerHTML='<header><div><small>RUANG TIM</small><h3 id="projectTitle">Papan bersama</h3></div><div class="actions"><button class="secondary" id="shareBoard">Bagikan papan</button><button class="secondary" id="localRecap">Rangkum lokal</button><button class="primary" id="recapNow">Gemini</button></div></header><p id="privacy"></p><div id="liveSummary" class="recap" aria-live="polite" hidden></div><div id="sharedTasks" class="board" hidden></div><p id="updates" role="status"></p>'
 $('live').append(panel)
 $('shareBoard').hidden=$('recapNow').hidden=!host
 $('privacy').textContent=host?'Papan '+project.name+' masih privat. Rangkuman dapat dibagikan tanpa membuka papan.':'Papan dan rangkuman akan muncul ketika dibagikan oleh penyelenggara.'
 function draw(){
  const area=$('sharedTasks')
  area.replaceChildren()
  area.hidden=!shared
  $('projectTitle').textContent=shared?shared.name:'Papan bersama'
  $('shareBoard').textContent=shared?'Hentikan berbagi':'Bagikan papan'
  if(!shared)return
  $('privacy').textContent='Semua peserta bisa mengubah status. Perubahan disimpan di perangkat penyelenggara.'
  if(!shared.tasks.length){area.append(element('p','Proyek ini belum memiliki tugas.'));return}
  for(const [key,label] of Object.entries({...labels,blocked:'Tertahan'})){
   const lane=element('section','','lane')
   const rows=shared.tasks.filter(t=>(t.waiting.length?'blocked':t.status)===key)
   lane.append(element('h4',label+' · '+rows.length))
   for(const task of rows){
    const card=element('div','','tile')
    card.append(element('b',task.title),element('small',task.owner+' · '+task.due))
    if(task.waiting.length)card.append(element('small','Menunggu '+task.waiting.join(', '),'red'))
    else{
     const input=document.createElement('select')
     input.setAttribute('aria-label','Status '+task.title)
     for(const [k,l] of Object.entries(labels))input.add(new Option(l,k,false,k===task.status))
     input.onchange=()=>{
      const move={id:task.id,from:task.status,to:input.value}
      input.value=task.status
      if(host)accept(move,'Penyelenggara')
      else send({move})
     }
     card.append(input)
    }
    const submit=element('button',task.submitted?'Hasil terkumpul ✓':'Kumpulkan tautan','bare')
    submit.disabled=task.submitted
    submit.onclick=()=>{
     const url=prompt('Kirim tautan HTTPS hasil kerja kepada penyelenggara. Pastikan izin aksesnya sesuai.')
     if(!url)return
     const submission={id:task.id,url}
     if(host)accept({...submission,kind:'submission'},'Penyelenggara')
     else send({submission})
    }
    card.append(submit)
    lane.append(card)
   }
   area.append(lane)
  }
 }
 function accept(move,name,reply){
  if(!shared||!host||ended)return
  const previous=project.tasks
  try{
   const submitting=move.kind==='submission'
   if(submitting){
    const task=project.tasks.find(t=>t.id===move.id)
    if(!task||task.submission)throw Error('Tugas tidak tersedia atau sudah dikumpulkan.')
    if(typeof move.url!=='string'||move.url.length>2048||!URL.canParse(move.url))throw Error('Tautan tidak valid.')
    const url=new URL(move.url)
    if(url.protocol!=='https:'||url.username||url.password)throw Error('Gunakan tautan HTTPS tanpa kredensial.')
    project.tasks=project.tasks.map(t=>t===task?{...t,submission:url.href,submittedAt:iso(),submittedBy:name}:t)
   }else change(project,move)
   if(!save())throw Error('Penyimpanan host penuh.')
   shared=snapshot(project)
   const update=submitting?name+' mengumpulkan hasil kerja.':name+' mengubah status “'+shared.tasks.find(t=>t.id===move.id).title+'” menjadi '+labels[move.to]+'.'
   $('updates').textContent=update
   broadcast({shared,update})
   draw()
  }catch(err){
   project.tasks=previous
   if(reply)reply.send({shared,warning:err.message})
   else toast(err.message)
  }
 }
 $('shareBoard').onclick=()=>{
  if(!host||ended)return
  if(!shared&&!confirm('Bagikan nama proyek, judul tugas, penanggung jawab, tenggat, dan prasyarat kepada semua peserta termasuk yang bergabung nanti? Mereka dapat mengubah status tugas.'))return
  shared=shared?null:snapshot(project)
  if(!shared){$('privacy').textContent='Papan sudah ditutup.';$('updates').textContent=''}
  draw();broadcast({shared})
 }
 function show(text){
  recap=text
  $('liveSummary').hidden=!text
  $('liveSummary').textContent=text
 }
 $('localRecap').hidden=!host
 $('localRecap').onclick=()=>{
  if(!host||ended||running)return
  if(!lines.length)return toast('Belum ada catatan.')
  if(!confirm('Bagikan rangkuman lokal ke semua peserta?'))return
  show('Rangkuman lokal · '+lines.length+' catatan\n'+summarize(lines.join('\n')))
  broadcast({recap})
 }
 $('recapNow').onclick=async()=>{
  if(!host||running||ended)return
  if(!lines.length)return toast('Belum ada ucapan atau catatan.')
  if(!confirm('Dengan persetujuan peserta, kirim transkrip saat ini ke Gemini dan tampilkan rangkumannya untuk semua peserta?'))return
  const button=$('recapNow')
  running=button.disabled=true;button.textContent='Merangkum…'
  controller=new AbortController()
  const count=lines.length
  try{
   const parts=lines.join('\n').match(/[\s\S]{1,14500}(?:\n|$)|[\s\S]{1,14500}/g)
   const output=[]
   for(const text of parts){
    const r=await fetch('/api/plan',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text,date:iso()}),signal:controller.signal})
    if(!r.ok)throw Error()
    const data=await r.json()
    if(data.provider!=='Gemini'||!data.summary)throw Error()
    output.push(data.summary)
   }
   if(ended)return
   show('Gemini · '+count+' catatan pertama\n'+output.join('\n'))
   broadcast({recap})
  }catch{if(!ended)toast('Gemini belum tersedia. Coba lagi nanti.')}
  finally{running=button.disabled=false;button.textContent='Perbarui rangkuman'}
 }
 return {accept,state:()=>({shared,recap}),receive(data){
  if(host||ended)return
  if('recap' in data)show(data.recap)
  if('shared' in data){
   shared=data.shared;draw()
   $('updates').textContent=data.update||''
   if(!shared)$('privacy').textContent='Papan sedang tidak dibagikan.'
  }
  if(data.warning)toast(data.warning)
 },end(){
  ended=true;controller?.abort();panel.querySelectorAll('select,button').forEach(el=>el.disabled=true)
  panel.querySelector('#privacy').textContent='Sesi berakhir. Papan tidak lagi diperbarui.'
 }}
}
