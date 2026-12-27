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
export async function listen(stream,output,status){
 const ctx=new AudioContext({sampleRate:16000})
 let node,parts=[],quiet=0,voice=0,queue=Promise.resolve(),closed=false,waiting=0,finish
 const ctrl=new AbortController()
 function flush(){
  const clip=parts,valid=voice>=2
  parts=[];voice=quiet=0
  if(!valid||closed)return
  waiting++
  status.textContent='Gemini sedang menulis…'
  queue=queue.then(async()=>{
   if(closed)return
   try{
    const r=await fetch('/api/transcribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({audio:wave(clip)}),signal:ctrl.signal})
    const data=await r.json()
    if(closed)return
    if(!r.ok)throw Error(data.error)
    if(data.text)output(data.text)
    status.textContent=data.text?'Teks ditambahkan · mendengarkan':'Ucapan belum jelas. Coba lebih dekat ke mikrofon.'
   }catch(e){if(!closed)status.textContent='Bagian audio gagal · '+e.message}
   finally{waiting--}
  })
 }
 try{
  await ctx.resume()
  await ctx.audioWorklet.addModule('/pcm.js')
  node=new AudioWorkletNode(ctx,'samples')
  for(const track of stream.getAudioTracks())ctx.createMediaStreamSource(new MediaStream([track])).connect(node);node.connect(ctx.destination)
  status.textContent='Mendengarkan · ucapkan beberapa kata'
  node.port.onmessage=({data})=>{
   if(closed)return
   if(data===null){flush();finish?.();return}
   if(!data.length)return
   const rms=Math.sqrt(data.reduce((s,v)=>s+v*v,0)/data.length)
   parts.push(data)
   if(rms>.006){quiet=0;voice++;if(!waiting)status.textContent='Suara terdeteksi · '+(parts.length/10).toFixed(1)+' dtk'}
   else quiet++
   if(parts.length>=110||(parts.length>=35&&quiet>=7))flush()
  }
 }catch{ctx.close();throw Error('Audio tidak tersedia. Gunakan Chrome atau Edge lewat HTTPS.')}
 let stopping
 function abort(){closed=true;ctrl.abort();node.disconnect();if(ctx.state!=='closed')ctx.close()}
 return {abort,stop(){return stopping??=(async()=>{
  await new Promise(resolve=>{finish=resolve;node.port.postMessage('flush');setTimeout(resolve,350)})
  flush();node.disconnect();if(ctx.state!=='closed')await ctx.close()
  await queue;closed=true
 })()}}
}