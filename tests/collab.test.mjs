import test from 'node:test'
import assert from 'node:assert/strict'
import {snapshot,change} from '../collab.mjs'
test('only board fields shared and status changes obey dependencies',()=>{
 const project={name:'Team',notes:['secret'],team:[{id:'m',name:'U',capacity:30}],tasks:['a','b'].map((id,i)=>({id,title:id,owner:'m',desc:'secret',status:'todo',hours:1,priority:2,due:'2027-01-01',deps:i?['a']:[]}))}
 assert.ok(!JSON.stringify(snapshot(project)).includes('secret'))
 const move=id=>change(project,{id,from:'todo',to:'done'})
 assert.throws(()=>move('b'))
 assert.equal(project.tasks[1].status,'todo')
 change(project,{id:'a',from:'todo',to:'doing'})
 assert.throws(()=>move('a'))
 change(project,{id:'a',from:'doing',to:'done'})
 move('b')
 assert.throws(()=>change(project,{id:'b',from:'done',to:'bogus'}))
 assert.equal(project.tasks[1].status,'done')
})
