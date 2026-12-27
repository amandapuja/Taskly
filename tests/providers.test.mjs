import test from 'node:test'
import assert from 'node:assert/strict'
import handler from '../api/assistant.mjs'
import {summarize} from '../engine.mjs'
test('local summary identifies decisions, deadlines, blockers and duplicates',()=>{
 const summary=summarize('Start. Start. Kami sepakat pakai biru. Kendala audio. Deadline Senin.')
 assert.match(summary,/Keputusan\n• Kami sepakat pakai biru/)
 assert.match(summary,/Tenggat\n• Deadline Senin/)
 assert.match(summary,/Hambatan & pertanyaan\n• Kendala audio/)
 assert.equal(summary.match(/Start/g).length,1)
})
test('MeetStream rejects wrong PIN and invalid links, handles processing and transcript',async t=>{
 const code='test-only-code123',id='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
 process.env.MEETSTREAM_API_KEY='mock'
 process.env.TASKLY_BOT_PIN=code
 const api=async body=>handler({method:'POST',body},{setHeader(){},status(n){this.code=n;return this},json(x){return x}})
 const url='https://meet.google.com/abc-defg-hij'
 let calls=0
 t.mock.method(globalThis,'fetch',async (link,opts)=>{
  calls++
  if(link.endsWith('/create_bot')){
   assert.equal(JSON.parse(opts.body).meeting_link,url)
   return Response.json({bot_id:id},{status:201})
  }
  assert.ok(link.endsWith('/'+id+'/get_transcript'))
  if(calls===2)return new Response(null,{status:202})
  return Response.json([{participant:{name:'Rini'},words:[{text:'Rapat'},{text:'dimulai.'}]}])
 })
 assert.ok((await api({code:'no',url})).error)
 assert.ok((await api({code,url:'https://example.org'})).error)
 assert.equal(calls,0)
 assert.equal((await api({code,url})).id,id)
 assert.ok((await api({code,id})).status)
 assert.equal((await api({code,id})).text,'Rini — Rapat dimulai.')
})
