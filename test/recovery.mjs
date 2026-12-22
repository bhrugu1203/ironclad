import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
mkdirSync('artifacts',{recursive:true})
const b=await chromium.launch({...(process.env.STEEL_BROWSER?{executablePath:process.env.STEEL_BROWSER}:{channel:"chrome"}),args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
try{
 const p=await b.newPage({viewport:{width:1366,height:768}})
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300))})
 await p.goto(pathToFileURL(resolve('test/diagnostics.html')).href+'#capture')
 await p.waitForFunction(()=>window.pilot&&!document.querySelector('#start').disabled,null,{timeout:90000})
 const step=()=>p.evaluate(()=>pilot.step(1/30))
 await step()
 await p.screenshot({path:'artifacts/menu.jpg',quality:91})
 await p.click('#lightMode');await p.click('#lightMode')
 await p.evaluate(()=>{for(let i=0;i<12;i++)pilot.step(.06)})
 await p.screenshot({path:'artifacts/day.jpg',quality:90})
 await p.click('#lightMode')
 await p.click('#start');await step()
 await p.keyboard.press('0')
 await p.locator('#airChart[open]').waitFor({timeout:6000})
 await p.locator('[data-site=empire]').hover()
 assert(await p.evaluate(()=>document.querySelector('#airChart header').getBoundingClientRect().bottom<=document.querySelector('.chartMap').getBoundingClientRect().top+1))
 await p.screenshot({path:'artifacts/recovery.jpg',quality:92})
 await p.locator('[data-site=empire]').click()
 await step()
 assert.match(await p.locator('#partPin').textContent(),/Empire State/)
 await p.evaluate(async()=>{
  const p=pilot,spot=p.chartUI.list.find(s=>s.id==='empire').p
  p.setFly(true);p.pos.copy(spot);p.vel.setScalar(0)
  await p.nyc.prepare(p.pos)
  p.step(1/30);p.step(1/30)
 })
 assert.equal(await p.evaluate(()=>pilot.career.lookup('components')),1)
 await p.evaluate(async()=>{
   const p=pilot,s=p.chartUI.list.find(s=>s.id==='empire').p
   p.pos.copy(s);p.pos.x+=710;p.pos.z+=750;p.pos.y=410
   p.view.sunset(true);p.view.weather.set('clear',true)
   p.look(Math.atan2(710,750),-.20);p.vel.setScalar(0)
   await p.nyc.prepare(p.pos)
   for(let i=0;i<55;i++)p.nyc.update(.03,p.pos,30)
   for(let i=0;i<9;i++)p.step(.033)
   p.keys.add('KeyW');for(let i=0;i<18;i++)p.step(.033);p.keys.delete('KeyW')
 })
 await p.screenshot({path:'artifacts/flight.jpg',quality:93})
 await p.keyboard.press('0')
 await p.locator('#airChart [data-close]').click()
 assert.equal(await p.locator('#airChart[open]').count(),0)
 assert.deepEqual(errors,[])
 console.log('Recovery pass')
}finally{await b.close()}
