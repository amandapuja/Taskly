import {timingSafeEqual} from 'node:crypto'
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store')
 const stream=Boolean(process.env.MEETSTREAM_API_KEY)
 const provider=stream?'MeetStream':'Recall.ai'
 const key=process.env.MEETSTREAM_API_KEY||process.env.RECALL_API_KEY, pin=process.env.TASKLY_BOT_PIN
 const enabled=Boolean(key&&pin?.length>=12)
 if(req.method==='GET')return res.json({enabled,provider:enabled?provider:null})
 if(req.method!=='POST'||!enabled)return res.status(403).json({error:'Bot belum dikonfigurasi.'})
 const {code,id,url}=req.body||{}
 if(typeof code!=='string'||Buffer.byteLength(code)!==Buffer.byteLength(pin)||!timingSafeEqual(Buffer.from(code),Buffer.from(pin)))return res.status(403).json({error:'Kode operator salah.'})
 const region=process.env.RECALL_REGION||'us-east-1'
 if(!stream&&!/^[a-z]+-[a-z]+-\d+$/.test(region))return res.status(400).json({error:'Region Recall tidak valid.'})
 const base=stream?'https://api.meetstream.ai/api/v1/bots/':'https://'+region+'.recall.ai/api/v1/bot/'
 const headers={Authorization:'Token '+key,'Content-Type':'application/json'}
 try{
  if(id){
   if(!/^[a-f0-9-]{36}$/.test(id))throw Error()
   if(stream){
    const response=await fetch(base+id+'/get_transcript',{headers,signal:AbortSignal.timeout(20000)})
    if(response.status===202)return res.json({status:'Transkrip sedang diproses. Periksa kembali setelah rapat.'})
    if(response.status===409)return res.json({error:'Bot tidak diterima. Tidak ada transkrip.'})
    if(response.status===422)return res.json({error:'Transkripsi gagal di MeetStream.'})
    if(!response.ok)throw Error()
    const rows=await response.json()
    const text=rows.map(row=>(row.participant?.name||'Peserta')+' — '+row.words.map(w=>w.text).join(' ')).join('\n')
    return res.json(text?{text}:{status:'Belum ada ucapan yang terekam.'})
   }
   const r=await fetch(base+id+'/',{headers})
   if(!r.ok)throw Error()
   const bot=await r.json()
   const src=bot.recordings?.at(-1)?.media_shortcuts?.transcript?.data?.download_url
   if(!src)return res.json({status:bot.status_changes?.at(-1)?.code||'Menunggu transkrip'})
   const file=await fetch(src)
   const rows=await file.json()
   return res.json({text:rows.map(row=>(row.participant?.name||'Peserta')+' — '+row.words.map(w=>w.text).join(' ')).join('\n')})
  }
  const u=new URL(url)
  if(u.protocol!=='https:'||u.username||u.password||!/(^|\.)(meet\.google\.com|teams\.microsoft\.com|teams\.live\.com|zoom\.us|zoom\.com)$/.test(u.hostname))throw Error()
  if(stream){
   const response=await fetch(base+'create_bot',{method:'POST',headers,signal:AbortSignal.timeout(22000),body:JSON.stringify({
    meeting_link:u.href,bot_name:'Taskly • Transkripsi',video_required:false,
    recording_config:{transcript:{provider:{meetstream:{language:'auto'}}}}
   })})
   if(!response.ok)return res.status(400).json({error:'MeetStream menolak permintaan ('+response.status+'). Periksa kredit, tautan, dan izin rapat.'})
   const job=await response.json()
   if(!job.bot_id)throw Error()
   return res.json({id:job.bot_id})
  }
  const r=await fetch(base,{method:'POST',headers,body:JSON.stringify({meeting_url:u.href,bot_name:'Taskly • Transkripsi',recording_config:{transcript:{provider:{recallai_streaming:{mode:'prioritize_accuracy'}}}}})})
  if(!r.ok)throw Error()
  return res.json({id:(await r.json()).id})
 }catch{return res.status(400).json({error:'Gagal menghubungi bot. Periksa tautan, region, dan izin penyedia.'})}
}