import {timingSafeEqual} from 'node:crypto'
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store')
 const key=process.env.RECALL_API_KEY, pin=process.env.TASKLY_BOT_PIN
 const enabled=Boolean(key&&pin?.length>=12)
 if(req.method==='GET')return res.json({enabled})
 if(req.method!=='POST'||!enabled)return res.status(403).json({error:'Bot belum dikonfigurasi.'})
 const {code,id,url}=req.body||{}
 if(typeof code!=='string'||Buffer.byteLength(code)!==Buffer.byteLength(pin)||!timingSafeEqual(Buffer.from(code),Buffer.from(pin)))return res.status(403).json({error:'Kode operator salah.'})
 const region=process.env.RECALL_REGION||'us-east-1'
 if(!/^[a-z]+-[a-z]+-\d+$/.test(region))return res.status(400).json({error:'Region Recall tidak valid.'})
 const base='https://'+region+'.recall.ai/api/v1/bot/'
 const headers={Authorization:'Token '+key,'Content-Type':'application/json'}
 try{
  if(id){
   if(!/^[a-f0-9-]{36}$/.test(id))throw Error()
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
  const r=await fetch(base,{method:'POST',headers,body:JSON.stringify({meeting_url:u.href,bot_name:'Taskly • Transkripsi',recording_config:{transcript:{provider:{recallai_streaming:{mode:'prioritize_accuracy'}}}}})})
  if(!r.ok)throw Error()
  return res.json({id:(await r.json()).id})
 }catch{return res.status(400).json({error:'Gagal menghubungi bot. Periksa tautan, region, dan izin penyedia.'})}
}