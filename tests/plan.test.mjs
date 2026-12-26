import test from 'node:test'
import assert from 'node:assert/strict'
import {plan,rank,extract,day} from '../engine.mjs'
const team=[{id:'a',capacity:20,role:'Designer',skills:'desain'},{id:'b',capacity:20,role:'Developer',skills:'api'}]
const a={title:'Desain logo',desc:'',id:'1',hours:8,owner:'a',status:'todo',deps:[],due:day(2)}
const b={...a,id:'2',owner:'b',deps:['1']}
test('sequential tasks, blockers, no side effects',()=>{
 const before=JSON.stringify([a,b])
 const r=plan([a,b],team)
 assert.equal(r.days,4);assert.equal(r.waiting.length,1)
 assert.equal(plan([a,{...b,deps:[]}],team).days,2)
 assert.equal(JSON.stringify([a,b]),before)
})
test('reject cycles and premature completion',()=>{
 assert.throws(()=>plan([{...a,deps:['2']},b],team),/siklus/)
 assert.throws(()=>plan([a,{...b,status:'done'}],team),/prasyarat/)
})
test('local meeting extraction and role matching',()=>{
 const items=extract('Selamat pagi. Buat desain logo, 8 jam. Siapkan API setelah desain selesai, 4 jam.')
 assert.equal(items.length,2);assert.equal(items[0].hours,8);assert.deepEqual(items[1].after,[0])
 assert.equal(rank(items[0],[],team)[0].m.id,'a')
})