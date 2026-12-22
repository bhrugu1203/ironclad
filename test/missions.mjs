// Plays every mission and mode in the running game with a scripted pilot.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {existsSync,mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const exe=[process.env.STEEL_BROWSER,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p=>p&&existsSync(p))
const browser=await chromium.launch({executablePath:exe,headless:true,args:['--enable-webgl','--use-angle=metal','--ignore-gpu-blocklist']})
const errors=[],log=[]
mkdirSync('artifacts',{recursive:true})
async function open(){
const page=await browser.newPage({viewport:{width:960,height:540}})
page.on('pageerror',x=>errors.push(String(x.stack||x)))
await page.goto(pathToFileURL(resolve('test/diagnostics.html')).href+'#capture')
await page.waitForFunction(()=>window.pilot&&!document.getElementById('start').disabled,null,{timeout:90000})
// The scripted pilot teleports to each goal and strikes machines directly.
await page.evaluate(()=>{
  const p=pilot
  window.fly=(kind,id,limit=2600)=>{
    p.startMission(kind,id);let steps=0,peak=0,calls=new Set()
    while(steps++<limit){
      const s=p.missions.stats();if(!s||s.done||kind==='rescue'&&s.saved>5)break
      p.actions.heal(100);if(steps%3===0){p.setFly(true);const g=p.missions.goal
        const units=p.syn.alive();peak=Math.max(peak,units.length);for(const u of units)calls.add(u.kind)
        if(p.course.active){const q=p.course.gates[p.course.index];p.pos.copy(q);p.vel.set(0,0,0)}
        else if(s.props.some(x=>x.bomb&&x.state==='held')){p.pos.y=Math.max(p.pos.y,710)}
        else if(g&&!units.length){p.pos.copy(g);p.pos.y+=.6;p.vel.set(0,0,0)}
        if(units.length){const u=units[0];if(p.pos.distanceTo(u.pos)>150)p.pos.copy(u.pos).add({x:50,y:35,z:50});if(steps%12===0)p.syn.damage(p.syn.mid(u),12,p.vel.clone().set(0,-1,0),{unit:u})}
        const inc=p.actions.incidents;if(inc.active)for(const e of inc.near(p.pos,300))inc.damage(e,3000,e.p.clone().sub(p.pos),'shock')}
      p.step(1/20)
    }
    const s=p.missions.stats(),open=document.getElementById('debrief').open,title=document.querySelector('#debrief h2')?.textContent
    return {kind,id,done:!!s?.done,step:s?.step,steps,peak,calls:[...calls],title,open,saved:s?.saved,time:s&&+s.time.toFixed(1)}
  }
})
return page
}
// Two independent pages: the story on one, the arcade modes on the other.
const runner=page=>async(kind,id,limit)=>{const r=await page.evaluate(a=>fly(...a),[kind,id,limit]);log.push(r);console.log(JSON.stringify(r));return r}
async function campaign(){
const page=await open()
const run=runner(page)
const shot=n=>page.screenshot({path:'artifacts/'+n+'.jpg',type:'jpeg',quality:82})
for(let i=0;i<9;i++){const r=await run('story',i,4200);assert(r.done&&r.open,'story '+(i+1)+' must finish')}
assert.equal(await page.evaluate(()=>pilot.career.data.story),9)
await shot('mission-debrief')
}
async function arcade(){
const page=await open(),run=runner(page)
for(let i=0;i<4;i++){const r=await run('trial',i);assert(r.done,'trial must finish')}
const rescue=await run('rescue',0,5200);assert(rescue.saved>=3,'rescue calls must be solvable: '+rescue.saved)
const dog=await run('dogfight',0,4200);assert(dog.done&&dog.peak>=3&&dog.calls.includes('gunship'))
// Survival is endless: check that it escalates, then lose on purpose.
await page.evaluate(()=>{pilot.startMission('survival',0);for(let i=0;i<1500&&(pilot.missions.stats().units.length<1);i++){pilot.actions.heal(100);const inc=pilot.actions.incidents;if(i%8===0)for(const e of inc.near(pilot.pos,300))inc.damage(e,3000,e.p.clone().sub(pilot.pos),'shock');pilot.step(1/20)}})
const s=await page.evaluate(()=>{const a=pilot.missions.stats().units.length;for(let i=0;i<900&&!pilot.actions.dead;i++){pilot.actions.hurt(30);pilot.step(1/20)}const dead=pilot.actions.dead;for(let i=0;i<50;i++)pilot.step(1/20);return {a,dead,open:document.getElementById('debrief').open,board:pilot.career.data.board.length}})
console.log('survival',JSON.stringify(s));assert(s.a>0&&s.dead&&s.open&&s.board===1)
// Machines must hurt the pilot, and the pilot's own weapons must hurt them.
const duel=await page.evaluate(()=>{
  const p=pilot,out={};document.getElementById('debrief').close();p.startMission('dogfight',0)
  for(const kind of ['drone','gunship','mech','colossus','hale']){
    p.syn.clear();p.actions.heal(100);let low=100,hurt=0
    const at=p.pos.clone();const u=p.syn.spawn(kind,at.clone().add({x:0,y:kind==='mech'||kind==='colossus'?-at.y:0,z:-60}))
    if(u.ground){const q=p.missions.street(0,300);p.pos.copy(q).y+=5;u.pos.copy(p.missions.street(0,278))}
    for(let i=0;i<500&&hurt<2;i++){p.vel.set(0,0,0);p.setFly(true);p.step(1/30);const h=p.actions.stats().hp;if(h<low)hurt++;low=h;if(h<50)p.actions.heal(60)}
    const before=u.hp,c=p.syn.mid(u);p.breakAt(c,3.88,p.vel.clone().set(0,0,-1),false,'',{unit:u});out[kind]={hurt,dealt:Math.round(before-u.hp)}
  }
  return out
})
console.log(JSON.stringify(duel));for(const k in duel)assert(duel[k].hurt>0&&duel[k].dealt>0,k+' must fight and take damage')
}
await Promise.all([campaign(),arcade()])
assert.deepEqual(errors,[])
await browser.close()
console.log('MISSIONS OK')
