class Samples extends AudioWorkletProcessor{
 constructor(){super();this.buf=new Float32Array(1600);this.n=0;this.port.onmessage=()=>{this.port.postMessage(this.buf.slice(0,this.n));this.n=0;this.port.postMessage(null)}}
 process(inputs){
  const samples=inputs[0]?.[0]
  if(samples)for(const v of samples){
   this.buf[this.n++]=v
   if(this.n===this.buf.length){this.port.postMessage(this.buf);this.n=0}
  }
  return true
 }
}
registerProcessor('samples',Samples)