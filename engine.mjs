export function iso(d=new Date()){
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
export function day(n=0,base=iso()){
 const d=new Date(base+'T12:00:00')
 d.setDate(d.getDate()+n)
 return iso(d)
}
export function finishDate(days){
 let d=new Date()
 while([0,6].includes(d.getDay()))d.setDate(d.getDate()+1)
 for(let left=Math.max(0,Math.ceil(days)-1);left;){
  d.setDate(d.getDate()+1)
  if(![0,6].includes(d.getDay()))left--
 }
 return iso(d)
}
export const blocked=(t,tasks)=>t.deps.filter(id=>tasks.find(x=>x.id===id)?.status!=='done')
export function plan(tasks,team){
 const pool=new Map(tasks.map(t=>[t.id,t]))
 const done=new Map(),load={},available={},order=[],late=[],waiting=[]
 if(pool.size!==tasks.length)throw Error('ID tugas ganda.')
 for(const m of team){load[m.id]=0;available[m.id]=0}
 for(const t of tasks){
  if(!team.some(m=>m.id===t.owner))throw Error('Pilih penanggung jawab.')
  if(t.deps.some(id=>!pool.has(id)))throw Error('Prasyarat tidak ditemukan.')
  if(blocked(t,tasks).length){
   if(t.status!=='todo')throw Error('Selesaikan prasyarat sebelum memulai tugas atau ubah statusnya ke Antrean.')
   waiting.push(t)
  }
 }
 while(pool.size){
  const queue=[...pool.values()].filter(t=>t.deps.every(id=>done.has(id)))
  if(!queue.length)throw Error('Ketergantungan membentuk siklus. Periksa kembali prasyarat.')
  const start=t=>Math.max(available[t.owner],...t.deps.map(id=>done.get(id).end))
  const weight=t=>({done:0,doing:1,todo:2})[t.status]
  queue.sort((a,b)=>weight(a)-weight(b)||start(a)-start(b)||a.due.localeCompare(b.due)||b.priority-a.priority)
  const t=queue[0], member=team.find(m=>m.id===t.owner)
  const begin=start(t),end=t.status==='done'?0:begin+t.hours*5/member.capacity
  if(t.status!=='done'){
   available[t.owner]=end
   load[t.owner]+=t.hours
   if(finishDate(end)>t.due)late.push(t)
  }
  done.set(t.id,{begin,end,level:1+Math.max(0,...t.deps.map(id=>done.get(id).level))})
  order.push(t);pool.delete(t.id)
 }
 const days=Math.ceil(Math.max(0,...Object.values(available)))
 return {done,load,days,order,late,waiting,over:team.filter(m=>load[m.id]>m.capacity)}
}
const terms=s=>s.toLowerCase().match(/[a-z0-9]+/g)||[]
export function rank(t,tasks,team){
 return team.map(m=>{
  const mine=tasks.filter(x=>x.owner===m.id&&x.id!==t.id)
  const used=mine.filter(x=>x.status!=='done').reduce((n,x)=>n+x.hours,0)
  const closed=mine.filter(x=>x.status==='done'&&x.closed)
  const rate=closed.length?Math.round(100*closed.filter(x=>x.closed<=x.due).length/closed.length):50
  const space=Math.max(0,1-(used+t.hours)/m.capacity)
  const words=terms((t.title+' '+t.desc).split(/setelah|sesudah|menunggu|bergantung|after/i)[0])
  const hits=[...new Set(terms(m.skills+' '+m.role).filter(w=>words.includes(w)))]
  const fit=hits.length?1:0
  return {m,used,rate,hits,count:closed.length,score:Math.round(45*fit+35*space+rate*.2)}
 }).sort((a,b)=>b.score-a.score||a.used-b.used)
}
function dateIn(text){
 const exact=text.match(/\b20\d\d-\d\d-\d\d\b/)?.[0]
 if(exact&&!isNaN(Date.parse(exact))&&day(0,exact)===exact)return exact
 const n=text.match(/(\d+)\s*hari lagi/i)
 if(n)return day(Math.min(+n[1],365))
 if(/besok|tomorrow/i.test(text))return day(1)
 if(/lusa/i.test(text))return day(2)
 if(/hari ini|today/i.test(text))return day()
 const wd=['minggu','senin','selasa','rabu','kamis','jumat','sabtu'].findIndex(w=>terms(text).includes(w))
 return day(wd<0?5:(wd-new Date().getDay()+7)%7||7)
}
// A small multinomial naive Bayes model ranks action sentences offline.
const examples=[
 'selamat pagi halo semuanya terima kasih atas waktunya rapat selesai hadir catatan agenda pembukaan diskusi hari ini kita membahas evaluasi kemarin sudah selesai informasi saja bagaimana kabar peserta tim rapat',
 'tolong buat siapkan susun kerjakan revisi lakukan periksa hubungi uji desain kirim perbaiki akan harus perlu siapkan bangun implementasi integrasi jadwalkan riset rancang deadline jam besok tuntaskan mulai update deploy tes menulis membuat menyiapkan mengerjakan finalize implement prepare review send design test'
].map(terms)
const vocab=new Set(examples.flat())
function isAction(s){
 const words=terms(s).filter(w=>vocab.has(w))
 if(!words.length)return !s.endsWith('?')
 const scores=examples.map(c=>words.reduce((n,w)=>n+Math.log((1+c.filter(x=>x===w).length)/(c.length+vocab.size)),0))
 return scores[1]>scores[0]
}
export function extract(text){
 const rows=[]
 for(const raw of text.split(/[\n;]+|(?<=[.!?])\s+/)){
  const s=raw.replace(/^(\d+[.)]\s*|[-*•]\s*)/,'').trim()
  if(s.length<4||(!isAction(s)&&!/\d+\s*(jam|hours?)|deadline/i.test(s)))continue
  const hours=Number(s.match(/(\d+(?:[.,]\d+)?)\s*(?:jam|hours?)/i)?.[1]?.replace(',','.'))||4
  const title=s.replace(/^(?:setelah itu|kemudian|lalu|berikutnya)[, ]+/i,'').split(/[,;]|\s+(?:selama|deadline|estimasi|maksimal|sebelum|paling lambat|\d+\s*jam)\b/i)[0]
  const delay=/setelah|menunggu|sesudah|bergantung|after|kemudian|berikutnya/i.test(s)
  const match=delay&&rows.map((r,i)=>({i,n:terms(r.title).filter(w=>w.length>3&&terms(s).includes(w)).length})).sort((a,b)=>b.n-a.n||b.i-a.i)[0]
  rows.push({title:(title||s).slice(0,110),desc:s.slice(0,600),hours:Math.min(500,Math.max(.5,Math.round(hours*2)/2)),priority:/urgent|tinggi|penting|segera/i.test(s)?3:/rendah/i.test(s)?1:2,due:dateIn(s),after:match?[match.i]:[]})
  if(rows.length>=30)break
 }
 return rows
}

// Extract key statements verbatim so owners, dates and negations stay intact.
export function summarize(text){
 const seen=new Set(),groups=new Map()
 const rules=[
  ['Keputusan',/\b(sepakat|putuskan|diputuskan|keputusan|setuju|approved|agreed|decided)\b/i],
  ['Tenggat',/\b(deadline|tenggat|besok|minggu depan|tanggal|sebelum|paling lambat|tomorrow|due|by friday)\b/i],
  ['Hambatan & pertanyaan',/\?|\b(belum|menunggu|kendala|masalah|hambatan|blocked|pending|risk)\b/i],
  ['Tindak lanjut',/\b(akan|tolong|harap|tugas|buat|susun|kirim|siapkan|perlu|will|please|prepare)\b/i]
 ]
 for(const line of text.split(/\n+|(?<=[.!?])\s+/)){
  const s=line.trim(),id=s.toLowerCase().replace(/[.,!?]+$/,'')
  if(!id||seen.has(id))continue
  seen.add(id)
  const label=rules.find(([,re])=>re.test(s))?.[0]||'Pembahasan'
  if(!groups.has(label))groups.set(label,[])
  if(groups.get(label).length<3)groups.get(label).push('• '+s)
 }
 return [...rules.map(([name])=>name),'Pembahasan'].filter(k=>groups.has(k)).map(k=>k+'\n'+groups.get(k).join('\n')).join('\n\n')
}
