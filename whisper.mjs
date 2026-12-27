// Run speech recognition off the UI thread. Only model files cross the network.
let model
self.onmessage=async({data})=>{
 try{
  if(!model){
   const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.6/dist/transformers.min.js')
   env.allowLocalModels=false
   env.backends.onnx.wasm.numThreads=1
   model=await pipeline('automatic-speech-recognition','onnx-community/whisper-base',{device:'wasm',dtype:'q8'})
  }
  if(!data.samples){postMessage({ready:true});return}
  const result=await model(data.samples,{language:data.language,task:'transcribe',max_new_tokens:128})
  postMessage({text:result.text.trim()})
 }catch(e){console.warn('Whisper',e.message);postMessage({error:'Whisper tidak dapat dijalankan. Periksa koneksi dan memori, atau pilih Gemini.'})}
}