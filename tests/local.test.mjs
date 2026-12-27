import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execute,handler} from '../local/bridge.mjs'
import config from '../api/config.mjs'
test('Consent and expected URL required',async()=>{
 for(const input of [{url:'https://meet.google.com/abc'},{url:'https://zoom.us.example.com/j/123',consent:true}]){
  await assert.rejects(execute('join',input,'key'),/persetujuan/)
 }
})
test('Vexa bot lifecycle via local host',async()=>{
 const request=async(url,opts)=>{
  assert.equal(opts.headers['X-API-Key'],'key')
  assert.equal(new URL(url).host,'127.0.0.1:18056')
  if(opts.method==='POST'){
   assert.equal(JSON.parse(opts.body).recording_enabled,false)
   return Response.json({platform:'google_meet',native_meeting_id:'abc'})
  }
  if(opts.method==='DELETE')return new Response(null,{status:204})
  return Response.json({segments:[{speaker:'A',text:'Hai'},{text:'unfinished',completed:false}]})
 }
 const job=await execute('join',{url:'https://meet.google.com/abc',consent:true},'key',request)
 assert.equal((await execute('read',job,'key',request)).text,'A: Hai')
 assert.ok((await execute('stop',job,'key',request)).stopped)
})
test('Ollama never receives Vexa key',async()=>{
 const result=await execute('plan',{text:'Rapat hari ini'},'private',async(url,opts)=>{
  assert.equal(url,'http://127.0.0.1:11434/api/chat')
  assert.ok(!JSON.stringify(opts).includes('private'))
  return Response.json({message:{content:'Catatan'}})
 })
 assert.equal(result.summary,'Catatan')
})
test('Reject requests from other sites or incorrect code',async()=>{
 for(const [origin,token] of [['https://example.org','a'],['https://ai-taskly.vercel.app','b']]){
  let code
  await handler('a')({method:'POST',headers:{host:'127.0.0.1:17846',origin,'x-taskly-token':token,'content-type':'application/json'}},{writeHead(c){code=c;return this},end(){},setHeader(){}})
  assert.equal(code,403)
 }
})
test('Never expose server credentials',()=>{
 const saved=process.env.SUPABASE_PUBLISHABLE_KEY
 try{
  process.env.SUPABASE_PUBLISHABLE_KEY='sb_secret_fake'
  config({},{status(){return this},json(data){assert.deepEqual(data,{})}})
 }finally{if(saved)process.env.SUPABASE_PUBLISHABLE_KEY=saved;else delete process.env.SUPABASE_PUBLISHABLE_KEY}
})
