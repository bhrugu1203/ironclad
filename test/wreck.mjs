// Brings down real New York buildings in the running game and repairs them.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {existsSync,mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const exe=[process.env.STEEL_BROWSER,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p=>p&&existsSync(p))
const browser=await chromium.launch({executablePath:exe,headless:true,args:['--enable-webgl','--use-angle=metal','--ignore-gpu-blocklist']})
const shots=process.argv.includes('--shots'),size=shots?{width:1280,height:720}:{width:640,height:360}
const page=await browser.newPage({viewport:size}),errors=[]
page.on('pageerror',x=>errors.push(String(x)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
await page.goto(pathToFileURL(resolve('test/diagnostics.html')).href+'#capture')
await page.waitForFunction(()=>window.pilot&&!document.getElementById('start').disabled,null,{timeout:90000})
await page.click('#start')
mkdirSync('artifacts',{recursive:true})
const snap=async name=>{if(shots)await page.screenshot({path:'artifacts/wreck-'+name+'.jpg',type:'jpeg',quality:82})}
// Put the pilot in front of the building, looking at one of its walls.
const face=(pick,gap)=>page.evaluate(([pick,gap])=>{
  const p=pilot,m=p.nyc.map,V=p.pos.constructor
  p.reset()
  const list=m.buildings.filter(b=>pick==='tower'?b.h>120&&b.h<210&&b.area>600&&b.area<2600&&b.tiers[0].poly.length<9:b.h>14&&b.h<34&&b.area>200&&b.area<700)
  let found=null
  for(const b of list){
    const t=b.tiers[0],h=Math.min(40,b.h*.5)
    for(let i=0,j=t.poly.length-1;i<t.poly.length&&!found;j=i++){
      const a=t.poly[j],c=t.poly[i],l=Math.hypot(c[0]-a[0],c[1]-a[1])
      if(l<14)continue
      const n=new V((c[1]-a[1])/l,0,-(c[0]-a[0])/l),q=new V((a[0]+c[0])/2,h,(a[1]+c[1])/2)
      if(m.ray(q.clone().addScaledVector(n,.5),n,gap+15))continue
      found={b,n,q}
    }
    if(found)break
  }
  const {b,n,q}=found
  window.target=b;window.spot=q;window.away=n
  p.setFly(true);p.pos.copy(q).addScaledVector(n,gap);p.pos.y=q.y;p.vel.set(0,0,0);p.look(Math.atan2(n.x,n.z),.02)
  for(let i=0;i<40;i++)p.nyc.update(1/30,p.pos,60)
  for(let i=0;i<12;i++){p.vel.set(0,0,0);p.step(1/30)}
  return {h:b.h,area:b.area,style:b.style}
},[pick,gap])
const run=(n)=>page.evaluate(n=>{for(let i=0;i<n;i++){pilot.actions.heal(100);pilot.step(1/30)}return {falling:pilot.nyc.wreck.stats,state:target.wound?.state,top:Math.max(...target.tiers.map(t=>t.y1))}},n)

console.log('tower',await face('tower',95))
await snap('0')
const holes=await page.evaluate(()=>{
  const V=pilot.pos.constructor,d=away.clone().negate(),before=pilot.trace(pilot.pos.clone(),d,400)
  const n=pilot.breakAt(spot,5,d);pilot.breakAt(spot.clone().add(new V(-away.z*9,7,away.x*9)),6,d)
  const after=pilot.trace(pilot.pos.clone(),d,400)
  return {n,owner:before?.owner===target,before:before?.distance,after:after?.distance,state:target.wound?.state}
})
console.log(holes)
assert(holes.n>0&&holes.owner,'a shot must damage a real building')
assert(!(holes.after<holes.before+3),'the hole must be open')
assert.equal(holes.state,'standing','two small holes must not drop a tower')
await run(8);await snap('1')
await page.evaluate(()=>{const c=target.tiers[0],V=pilot.pos.constructor;for(const s of [0,1,2])pilot.nyc.damage(new V((c.x0+c.x1)/2+away.x*8,24+s*4,(c.z0+c.z1)/2+away.z*8),17,away.clone().negate())})
let s=await run(20);console.log(s);assert.notEqual(s.state,undefined)
assert(s.falling.falling>0,'losing a storey must bring the tower down')
await snap('2');await run(30);await snap('3');await run(40);await snap('4');await run(60);await snap('5')
s=await run(260);console.log(s);assert.equal(s.falling.falling,0,'the collapse must finish');await snap('6')
assert(s.top<target0(),'the skyline must change')
function target0(){return 110}
const stats=await page.evaluate(()=>pilot.blocks.stats.collapses);assert(stats>0)
const healed=await page.evaluate(()=>{pilot.nyc.reset();return [target.wound,Math.max(...target.tiers.map(t=>t.y1))===target.h,target.hidden]})
assert.deepEqual(healed,[null,true,false],'a restart must repair the city')

console.log('house',await face('house',70))
const ram=await page.evaluate(()=>{
  const p=pilot;let hit=false
  p.keys.add?.('ShiftLeft');p.keys.add?.('KeyW')
  const start=p.pos.clone()
  for(let i=0;i<150;i++){p.actions.heal(100);p.step(1/30);if(target.wound)hit=true;if(p.pos.clone().sub(spot).dot(away)<-30)break}
  p.keys.clear?.()
  return {hit,through:p.pos.clone().sub(spot).dot(away),speed:p.vel.length()}
})
console.log('ram',ram)
await snap('7')
assert(ram.hit&&ram.through<-8,'full boost must break through a wall')
const names=['Empire','Chrysler'];const big=await page.evaluate(()=>{
  const seen=new Set();for(const l of pilot.nyc.map.solids.cells.values())for(const s of l)if(s.owner?.site)seen.add(s.owner)
  return [...seen].map(b=>b.h)
})
console.log('landmarks',big);assert.equal(big.length,4)
assert.deepEqual(errors,[])
await browser.close()
console.log('WRECK OK')
