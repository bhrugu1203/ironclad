// Every mode can follow every other one without leaving anything behind.
import assert from 'node:assert/strict'
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
const page=pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)),'diagnostics.html')).href+'#capture'
const b=await chromium.launch({executablePath:process.env.STEEL_BROWSER,headless:true,args:['--enable-webgl','--use-angle=metal','--ignore-gpu-blocklist']})
const modes=['start','patrol','invasion','course','pier','skyport','story','survival','dogfight','trial']
const bad=[],errors=[]
async function run(list){
 const p=await b.newPage({viewport:{width:480,height:270}});p.setDefaultTimeout(8000)
 p.on('pageerror',e=>errors.push(e.stack.slice(0,300)))
 await p.goto(page);await p.waitForFunction(()=>window.pilot&&!document.getElementById('start').disabled,null,{timeout:60000})
 const enter=m=>p.evaluate(m=>{const q=pilot,go=id=>document.getElementById(id).click()
  if(m==='skyport'){go('start');q.visitMeridian()}
  else if(['story','survival','dogfight'].includes(m))q.startMission(m,0)
  else if(m==='trial')q.startMission('trial',0)
  else go(m)
  for(let i=0;i<20;i++)q.step(1/30)
  const t=id=>document.getElementById(id)
  return {mode:document.body.dataset.mode,dead:q.actions.dead,patrol:q.actions.incidents.active,invasion:!!q.invasion.active,course:!!q.course.active,mission:q.missions.active&&q.missions.kind,deck:!!q.deckFight.active,
   ride:!t('ride').hidden,box:!t('mission').hidden,cls:['mission','encounter33','riding'].filter(c=>document.body.classList.contains(c)).join(),syn:q.syn.alive().length>0,race:t('race').innerText.trim()!=='',tags:t('tags').childElementCount>0,sub:q.submerged,finite:q.pos.toArray().every(Number.isFinite)}},m)
 const leave=()=>p.evaluate(()=>{const q=pilot;for(let i=0;i<25;i++)q.step(1/30);if(document.querySelector('dialog[open]'))document.querySelector('dialog[open]').close();q.pause();document.getElementById('hangar').click();for(let i=0;i<3;i++)q.step(1/30);return document.body.dataset.mode})
 for(const [a,c] of list){
  await enter(a);const home=await leave();const got=await enter(c);await leave()
  bad.push({a,c,home,got})
 }
 await p.close()
}
const pairs=modes.flatMap(a=>modes.map(c=>[a,c]))
await Promise.all([0,1,2].map(i=>run(pairs.filter((_,n)=>n%3===i))))
await b.close()
let fails=0
for(const c of modes){
 const set=bad.filter(x=>x.c===c),count=new Map
 for(const x of set){const k=JSON.stringify(x.got);count.set(k,[...(count.get(k)??[]),x.a])}
 const usual=[...count].sort((x,y)=>y[1].length-x[1].length)
 for(const [k,from] of usual.slice(1)){fails++;console.log('DIFF',c,'after',from.join(','),k,'usual',usual[0][0])}
 if(process.env.V)console.log(c,usual[0][0])
}
for(const x of bad)if(x.home!=='home'){fails++;console.log('STUCK',x.a,x.home)}
for(const e of errors){fails++;console.log('ERROR',e)}
assert.equal(fails,0,fails+' mode switches left something behind')
console.log('SWITCH OK',bad.length)
