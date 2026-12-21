// Visual survey of New York. Needs Chrome: STEEL_BROWSER=/path node test/nyc-shots.mjs [name...]
import {chromium} from 'playwright-core'
import {existsSync,mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve,join} from 'node:path'
import {place,lonLat} from '../src/nyc/map.js'
const exe=[process.env.STEEL_BROWSER,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p=>p&&existsSync(p))
const out=resolve(process.env.AEGIS_TEST_OUT||'artifacts','nyc');mkdirSync(out,{recursive:true})
const N=(mx,mz)=>place(mx,mz)
// position, look-at target, weather, dusk
const e=N(503,935),c=N(1093,207),t=N(378,5505),l=N(-651,9098),k=N(-350,413),q=N(0,0),b=lonLat(-73.9967,40.7061)
const views={
 start:[0,78,324,0,60,-600],
 midtown:[e[0]+900,430,e[1]+900,e[0],190,e[1]],
 empire:[e[0]+170,300,e[1]+190,e[0],290,e[1]],
 street:[-1330,14,-1420,-2100,60,-1480],
 times:[q[0]+150,18,q[1]+20,q[0]-120,40,q[1]],
 calder:[k[0]+70,350,k[1]+80,k[0],322,k[1]],
 downtown:[t[0]+100,260,t[1]+1900,t[0],180,t[1]],
 brooklyn:[b[0]+420,70,b[1]+260,b[0],45,b[1]],
 liberty:[l[0]+150,75,l[1]+110,l[0],58,l[1]],
 park:[-60,320,-1700,2300,20,-1950],
 high:[-1500,1900,1500,-4200,0,-1600],
 chrysler:[c[0]+140,290,c[1]+150,c[0],250,c[1]],
 dusk:[e[0]+900,330,e[1]+900,e[0],190,e[1],'clear',1],
 duskstreet:[-1330,14,-1420,-2100,60,-1480,'clear',1]
}
const pick=process.argv.slice(2)
const browser=await chromium.launch({executablePath:exe,headless:true,args:['--enable-webgl','--use-angle=metal','--ignore-gpu-blocklist']})
const errors=[]
try{
  const page=await browser.newPage({viewport:{width:1600,height:900}})
  page.on('pageerror',x=>{errors.push(String(x));console.log('error',String(x.stack||x).slice(0,600))})
  page.on('console',x=>{if(x.type()==='error'||/GL_INVALID|shader/i.test(x.text())){errors.push(x.text());console.log(x.text().slice(0,900))}})
  const began=Date.now()
  await page.goto(pathToFileURL(resolve('test/diagnostics.html')).href+'#capture')
  await page.waitForFunction(()=>window.pilot!==undefined&&!document.getElementById('start').disabled,null,{timeout:90000})
  console.log('ready in',Date.now()-began,'ms')
  await page.click('#start')
  for(const [name,[x,y,z,tx,ty,tz,weather='clear',late=0]] of Object.entries(views)){
    if(pick.length&&!pick.includes(name))continue
    const info=await page.evaluate(async v=>{
      const p=pilot;p.view.weather.set(v.weather,true);p.view.sunset(!!v.late)
      p.setFly(true);p.pos.set(v.x,v.y,v.z);p.vel.setScalar(0)
      const dx=v.tx-v.x,dy=v.ty-v.y,dz=v.tz-v.z;p.look(Math.atan2(-dx,-dz),Math.atan2(dy,Math.hypot(dx,dz)))
      await p.nyc.prepare(p.pos)
      for(let i=0;i<70;i++){p.nyc.update(.03,p.pos,30)}
      for(let i=0;i<12;i++){p.vel.setScalar(0);p.pos.set(v.x,v.y,v.z);p.step(1/30)}
      const gl=p.view.renderer.getContext(),px=new Uint8Array(4)
      const t=performance.now();for(let i=0;i<20;i++)p.step(1/60);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)
      return {ms:((performance.now()-t)/20).toFixed(1),...p.nyc.stats}
    },{x,y,z,tx,ty,tz,weather,late})
    console.log(name,JSON.stringify(info))
    await page.screenshot({path:join(out,name+'.jpg'),quality:88,type:'jpeg'})
  }
  // flight test: sustained boost, roof landing, wall contact and water
  const flight=await page.evaluate(async()=>{
    const p=pilot,r={};p.view.sunset(false)
    const go=async(x,y,z,yaw,pitch)=>{p.setFly(true);p.pos.set(x,y,z);p.vel.setScalar(0);p.look(yaw,pitch);await p.nyc.prepare(p.pos)}
    const run=(n,f)=>{for(let i=0;i<n;i++){p.step(1/60);f?.()}}
    const key=(c,on)=>dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:c,key:c,bubbles:true}))
    const hold=(...c)=>c.forEach(k=>key(k,true)),free=(...c)=>c.forEach(k=>key(k,false))
    await go(6000,700,-2500,Math.PI/2,0)
    hold('KeyW','ShiftLeft');let top=0;const t=performance.now();run(900,()=>top=Math.max(top,p.vel.length()));free('KeyW','ShiftLeft')
    r.boost={top:Math.round(top),mach:+(top/343).toFixed(2),x:Math.round(p.pos.x),ms:+((performance.now()-t)/900).toFixed(1)}
    await go(6000,40,-2500,Math.PI/2,0);hold('KeyW','ShiftLeft');top=0;run(420,()=>top=Math.max(top,p.vel.length()));free('KeyW','ShiftLeft')
    r.low={top:Math.round(top),x:Math.round(p.pos.x)}
    await go(-1503,345,-2422,0,0);hold('KeyC');run(300);free('KeyC');r.pad={y:+p.pos.y.toFixed(1),flying:p.state().flying,landed:p.state().landed}
    await go(-1500,60,-4700,0,0);hold('KeyC');run(360);free('KeyC');r.water={y:+p.pos.y.toFixed(1),flying:p.state().flying}
    return r
  })
  console.log('flight',JSON.stringify(flight))
}finally{await browser.close()}
if(errors.length){console.error(errors.length,'errors');process.exit(1)}
