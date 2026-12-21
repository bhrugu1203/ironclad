// Clears squads in the running game and checks that they keep coming and get harder.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {existsSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const exe=[process.env.STEEL_BROWSER,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p=>p&&existsSync(p))
const browser=await chromium.launch({executablePath:exe,headless:true,args:['--enable-webgl','--use-angle=metal','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:640,height:360}}),errors=[]
page.on('pageerror',x=>errors.push(String(x)))
await page.goto(pathToFileURL(resolve('test/diagnostics.html')).href+'#capture')
await page.waitForFunction(()=>window.pilot&&!document.getElementById('start').disabled,null,{timeout:90000})
await page.click('#start')
const log=await page.evaluate(()=>{
  const p=pilot,inc=p.actions.incidents,log=[];p.reset();p.actions.start(0)
  let steps=0,seen=0,fights=0
  while(log.length<9&&steps++<6000){
    p.actions.heal(100);p.step(1/30)
    const s=inc.stats()
    if(s.wave!==seen&&s.alive){seen=s.wave;fights=0;log.push({wave:s.wave,foes:s.alive+s.waiting,hp:Math.max(...s.enemies.map(e=>e.maxHP)),boss:s.enemies.some(e=>e.boss),pace:+s.threat.tempo.toFixed(2),attackers:s.threat.attackers})}
    if(s.alive&&++fights>12)for(const e of inc.near(p.pos,400))inc.damage(e,4000,e.p.clone().sub(p.pos),'shock')
  }
  return log
})
for(const row of log)console.log(JSON.stringify(row))
assert.equal(log.length,9,'squads must keep coming')
const last=log.at(-1),first=log[0]
assert(last.foes>first.foes&&last.hp>first.hp&&last.pace>first.pace,'later squads must be harder')
assert.deepEqual(errors,[])
await browser.close()
console.log('WAVES OK')
