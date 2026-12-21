// Fires every signature power into a live patrol. node test/powers.mjs [first] [last] [--shots]
import {chromium} from 'playwright-core'
import {existsSync,mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve,join} from 'node:path'
const exe=[process.env.STEEL_BROWSER,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p=>p&&existsSync(p))
const out=resolve(process.env.AEGIS_TEST_OUT||'artifacts','powers');mkdirSync(out,{recursive:true})
const a=Number(process.argv[2]??0),b=Number(process.argv[3]??26),shots=process.argv.includes('--shots')
const browser=await chromium.launch({executablePath:exe,headless:true,args:['--enable-webgl','--use-angle=metal','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:960,height:540}})
const errors=[]
page.on('pageerror',x=>errors.push(String(x.stack||x).slice(0,600)))
page.on('console',x=>{if(x.type()==='error')errors.push(x.text().slice(0,400))})
await page.goto(pathToFileURL(resolve('test/diagnostics.html')).href+'#capture')
await page.waitForFunction(()=>window.pilot&&!document.getElementById('start').disabled,null,{timeout:90000})
await page.click('#start')
let bad=0
for(let i=a;i<=b;i++){
  errors.length=0
  const r=await page.evaluate(({i,shots})=>{
    const p=pilot,inc=p.actions.incidents,step=n=>{for(let k=0;k<n;k++)p.step(1/30)}
    p.reset();p.view.weather.set('clear',true);p.dress(i);step(20)
    // An open stretch of street, found by looking straight down.
    if(!window.spot){
      const V=p.pos.constructor;let best=0
      for(let x=-420;x<=420;x+=6)for(let z=-420;z<=420;z+=30){
        const h=p.trace(new V(x,400,z),new V(0,-1,0),420,0,true)
        if(!h||h.point.y>9||h.point.y<0)continue
        const o=h.point.clone();o.y+=2
        const run=(a,b,l)=>p.trace(o,new V(a,0,b),l,.3,true)?.distance??l
        const score=Math.min(run(0,-1,90),run(0,1,30)*3)+4*Math.min(9,run(1,0,9),run(-1,0,9))
        if(score>best){best=score;window.spot=h.point.clone()}
      }
    }
    p.pos.copy(window.spot);p.vel.setScalar(0);p.setFly(false);p.look(0,0);step(6)
    p.actions.start(0)
    let guard=0;while((inc.stats().countdown>0||inc.near(p.pos,90).length<2)&&guard++<400){p.actions.heal(100);step(1)}
    // Stand on the street facing the nearest enemies.
    const face=()=>{const e=inc.near(p.pos,90).sort((a,b)=>a.p.distanceTo(p.pos)-b.p.distanceTo(p.pos))[0];if(e){const c=inc.center(e),d=c.sub(p.pos);d.y-=1.3;p.look(Math.atan2(-d.x,-d.z),Math.atan2(d.y,Math.hypot(d.x,d.z)))}}
    guard=0;while(guard++<240){face();const e=inc.near(p.pos,15);if(e.length)break;p.actions.heal(100);step(1)}
    p.actions.heal(100);face();step(2)
    const tracked=inc.near(p.pos,90),sum=()=>tracked.reduce((n,e)=>n+(e.used?Math.max(0,e.hp):0),0)
    const before=sum(),kills=inc.stats().kills,from=p.pos.clone(),near=inc.near(p.pos,40).length
    const fired=p.powers.fire(),s0=p.powers.stats(),pics=[]
    const snap=()=>{const {camera,renderer,scene}=p.view;p.cameraFrame?.(0);renderer.setRenderTarget(null);const old=renderer.getPixelRatio();renderer.setPixelRatio(1);renderer.render(scene,camera);const c=document.createElement('canvas');c.width=640;c.height=360;c.getContext('2d').drawImage(renderer.domElement,0,0,640,360);renderer.setPixelRatio(old);return c.toDataURL('image/jpeg',.85)}
    let peak=0,held=0,tempo=1,cloaked=false,moved=0,alive=before,sprung=0
    for(let k=0;k<375;k++){
      p.actions.heal(100);p.step(1/30);const s=p.powers.stats()
      peak=Math.max(peak,s.shown+s.shots);tempo=Math.min(tempo,s.tempo);cloaked||=s.cloaked;moved=Math.max(moved,p.pos.distanceTo(from))
      held=Math.max(held,tracked.filter(e=>e.held>0).length)
      if(shots&&[8,20,42].includes(k))pics.push(snap())
      if(k<215)alive=Math.min(alive,sum())
    }
    const end=p.powers.stats();p.powers.clear()
    const leaked=p.powers.stats()
    p.actions.clear();step(10)
    return {name:s0.name,at:p.pos.toArray().map(Math.round),fired,near,enemies:tracked.length,dealt:Math.round(before-alive),kills:inc.stats().kills-kills,held,tempo,cloaked,moved:+moved.toFixed(1),peak,left:[end.jobs,end.shown,end.shots],leaked:leaked.shown+leaked.shots+leaked.jobs,cool:+end.cool.toFixed(1),pics}
  },{i,shots})
  const {pics,...row}=r
  pics.forEach((u,k)=>writeFileSync(join(out,String(i+1).padStart(2,'0')+'-'+k+'.jpg'),Buffer.from(u.split(',')[1],'base64')))
  // Vanish, Fortress and Still Time work without dealing damage themselves.
  const quiet={6:row.cloaked,12:row.peak>0,22:row.dealt>0,23:row.tempo<.5}
  const ok=row.fired&&row.peak>0&&(quiet[i]??row.dealt>0)&&row.left.every(n=>!n)&&!row.leaked&&!errors.length
  if(!ok)bad++
  console.log(ok?'ok  ':'BAD ',i+1,JSON.stringify(row));for(const e of new Set(errors))console.log('   ',e)
}
await browser.close()
if(bad){console.error(bad+' powers failed');process.exit(1)}
console.log('POWERS OK')
