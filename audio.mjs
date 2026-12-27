function wave(parts){
 const n=parts.reduce((s,x)=>s+x.length,0)
 const out=new DataView(new ArrayBuffer(44+n*2))
 const str=(p,s)=>[...s].forEach((c,i)=>out.setUint8(p+i,c.charCodeAt(0)))
 str(0,'RIFF');out.setUint32(4,36+n*2,true);str(8,'WAVEfmt ')
 out.setUint32(16,16,true);out.setUint16(20,1,true);out.setUint16(22,1,true)
 out.setUint32(24,16000,true);out.setUint32(28,32000,true);out.setUint16(32,2,true);out.setUint16(34,16,true)
 str(36,'data');out.setUint32(40,n*2,true)
 let pos=44
 for(const x of parts)for(const s of x){out.setInt16(pos,Math.max(-1,Math.min(1,s))*32767,true);pos+=2}
 const arr=new Uint8Array(out.buffer)
 let data=''
 for(let i=0;i<arr.length;i+=8192)data+=String.fromCharCode(...arr.subarray(i,i+8192))
 return btoa(data)
}
export const engines='<small>Gemini · Audio dikirim untuk transkripsi setelah diaktifkan. Kuota API berlaku.</small>'
export async function listen(stream,output,status){
 const ctx=new AudioContext({sampleRate:16000})
 const sources=new Map(),ctrl=new AbortController()
 let node,parts=[],quiet=0,voice=0,queue=Promise.resolve(),closed=false,waiting=0,finish,stopping,lastError=''
 function attach(track){
  if(closed||stopping||sources.has(track))return
  const source=ctx.createMediaStreamSource(new MediaStream([track]))
  source.connect(node)
  sources.set(track,source)
  track.addEventListener('ended',()=>detach(track),{once:true})
 }
 function detach(track){sources.get(track)?.disconnect();sources.delete(track)}
 function flush(){
  const clip=parts,valid=voice>=2
  parts=[];voice=quiet=0
  if(!valid||closed)return
  if(waiting>=12){status.textContent=lastError='Antrean penuh. Sebagian audio dilewati.';return}
  waiting++
  status.textContent='Gemini sedang menulis…'
  queue=queue.then(async()=>{
   if(closed)return
   try{
    const r=await fetch('/api/transcribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({audio:wave(clip)}),signal:AbortSignal.any([ctrl.signal,AbortSignal.timeout(29000)])})
    const data=await r.json()
    if(closed)return
    if(!r.ok)throw Error(data.error)
    if(data.text)output(data.text)
    status.textContent=data.text?'Teks ditambahkan · mendengarkan':'Ucapan belum jelas. Coba lebih dekat ke mikrofon.'
   }catch(e){if(!closed)status.textContent=lastError='Sebagian audio gagal · '+e.message}
   finally{waiting--}
  })
 }
 try{
  status.textContent='Menyiapkan mikrofon…'
  await ctx.resume()
  const url=URL.createObjectURL(new Blob(["class Samples extends AudioWorkletProcessor{\n constructor(){super();this.buf=new Float32Array(1600);this.n=0;this.port.onmessage=()=>{this.port.postMessage(this.buf.slice(0,this.n));this.n=0;this.port.postMessage(null)}}\n process(inputs){\n  const samples=inputs[0]?.[0]\n  if(samples)for(const v of samples){\n   this.buf[this.n++]=v\n   if(this.n===this.buf.length){this.port.postMessage(this.buf);this.n=0}\n  }\n  return true\n }\n}\nregisterProcessor('samples',Samples)"],{type:'text/javascript'}))
  try{await ctx.audioWorklet.addModule(url)}finally{URL.revokeObjectURL(url)}
  node=new AudioWorkletNode(ctx,'samples')
  stream.getAudioTracks().forEach(attach)
  node.connect(ctx.destination)
  status.textContent='Mendengarkan · teks muncul setelah jeda atau tiap 10 detik'
  node.port.onmessage=({data})=>{
   if(closed)return
   if(data===null){flush();finish?.();return}
   if(!data.length)return
   const rms=Math.sqrt(data.reduce((s,v)=>s+v*v,0)/data.length)
   parts.push(data)
   if(rms>.003){quiet=0;voice++;if(!waiting)status.textContent='Suara terdeteksi · '+(parts.length/10).toFixed(1)+' dtk'}
   else quiet++
   if(parts.length>=100||(parts.length>=35&&quiet>=7))flush()
  }
 }catch{ctx.close();throw Error('Audio tidak tersedia. Gunakan Chrome atau Edge lewat HTTPS.')}
 function abort(){closed=true;ctrl.abort();node.disconnect();if(ctx.state!=='closed')ctx.close()}
 return {abort,attach,detach,stop(){return stopping??=(async()=>{
  await new Promise(resolve=>{finish=resolve;node.port.postMessage('flush');setTimeout(resolve,350)})
  flush();node.disconnect();if(ctx.state!=='closed')await ctx.close()
  await queue;closed=true
  return lastError
 })()}}
}
