let loading
const base='https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation@0.1.1675465747/'
function load(){
 if(!loading)loading=new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.src=base+'selfie_segmentation.js'
  script.onload=resolve;script.onerror=()=>{loading=null;reject(Error('Model latar tidak dapat dimuat.'))}
  document.head.append(script)
 })
 return loading
}
export async function backdrop(stream,theme){
 if(!stream.getVideoTracks().length||theme==='off')return ()=>{}
 await load()
 const video=document.createElement('video')
 video.muted=true;video.playsInline=true;video.srcObject=new MediaStream(stream.getVideoTracks())
 await video.play()
 const w=640,h=480,canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 const ctx=canvas.getContext('2d')
 const model=new window.SelfieSegmentation({locateFile:f=>base+f})
 model.setOptions({modelSelection:1,selfieMode:false})
 let ended=false,timer
 const gradient=ctx.createLinearGradient(0,0,w,h)
 gradient.addColorStop(0,theme==='sky'?'#bddcff':'#211947');gradient.addColorStop(1,theme==='sky'?'#f7dfea':'#654eff')
 model.onResults(({image,segmentationMask})=>{
  ctx.save();ctx.clearRect(0,0,w,h);ctx.drawImage(segmentationMask,0,0,w,h)
  ctx.globalCompositeOperation='source-in';ctx.drawImage(image,0,0,w,h)
  ctx.globalCompositeOperation='destination-over'
  if(theme==='blur'){ctx.filter='blur(16px)';ctx.drawImage(image,-35,-35,w+70,h+70)}
  else{
   for(let i=0;i<4;i++){ctx.fillStyle=['#ffffff20','#ffffff40','#8283f755','#24257a44'][i];ctx.beginPath();ctx.arc(i%2?w:0,h+65,180+i*52,0,Math.PI*2);ctx.fill()}
   ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h)
  }
  ctx.restore()
 })
 const original=stream.getVideoTracks()[0]
 function close(){ended=true;clearTimeout(timer);video.pause();video.srcObject=null;original.stop();model.close().catch(()=>{})}
 try{
  await model.send({image:video})
  const output=canvas.captureStream(18).getVideoTracks()[0]
  stream.removeTrack(original);stream.addTrack(output)
  async function run(){
   if(ended)return
   original.enabled=output.enabled
   try{if(output.enabled)await model.send({image:video})}catch{if(!ended){output.stop();close()}return}
   if(!ended)timer=setTimeout(run,55)
  }
  run();return close
 }catch{close();throw Error('Latar virtual gagal dimuat. Pilih Tanpa efek atau aktifkan akselerasi grafis.')}
}