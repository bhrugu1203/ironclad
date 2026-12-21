import {test} from 'node:test'
import assert from 'node:assert/strict'
import {instruments,dialogue} from '../src/telemetry.ts'
import {maneuvers} from '../src/aegis/aero.js'
import {Scene,Vector3} from 'three'
test('speed reports horizontal and vertical movement independently of altitude',()=>{
 assert.equal(instruments({x:0,y:0,z:0},300).status,'HOVER')
 assert.equal(instruments({x:0,y:-10,z:0},300).speed,36)
 assert.equal(instruments({x:60,y:0,z:-80},300).speed,360)
 assert.equal(instruments({x:0,y:0,z:-345},5).status,'SUPERSONIC')
})
test('dialogue displays exactly one correct speaker',()=>{
 for(const speaker of ['ORA','Rex','Hale'])assert.deepEqual(dialogue(speaker+' • Incoming'),{speaker,text:'Incoming'})
 assert.equal(dialogue('ORA / ORA • Incoming').text,'Incoming')
 assert.equal(dialogue('Brake').speaker,'ORA')
})
test('reversal rotates through pi at different frame rates',()=>{
 for(const fps of [30,60,120]){
  const a=maneuvers(new Scene(),{trick(){}})
  const v=new Vector3(0,0,-80)
  a.key('KeyZ',new Vector3(0,10,0),v,v.clone().normalize(),new Vector3(1,0,0))
  let angle=0
  for(let i=0;i<fps;i++){a.update(1/fps,true,false,v);angle+=a.reversal(1/fps)}
  assert.ok(Math.abs(angle-Math.PI)<1e-5)
 }
})
