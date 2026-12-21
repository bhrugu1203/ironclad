// Real key presses against the default layout and the Keyboard settings tab.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {existsSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const exe=[process.env.STEEL_BROWSER,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p=>p&&existsSync(p))
const browser=await chromium.launch({executablePath:exe,headless:true,args:['--enable-webgl','--use-angle=metal','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[]
page.on('pageerror',x=>errors.push(String(x)))
const load=async()=>{await page.goto(pathToFileURL(resolve('test/diagnostics.html')).href+'#capture');await page.reload();await page.waitForFunction(()=>window.pilot&&!document.getElementById('start').disabled,null,{timeout:90000})}
const step=n=>page.evaluate(n=>{for(let i=0;i<n;i++)pilot.step(1/30)},n)
const play=async()=>{await page.click('#start');await step(20)}
await load();await play()
const table={KeyE:'KeyJ',KeyQ:'KeyK',KeyV:'KeyL',KeyR:'Digit2',KeyG:'KeyT',KeyT:'KeyE',KeyZ:'KeyQ',KeyX:'KeyX',KeyB:'KeyB',KeyK:'KeyV',KeyL:'KeyZ',KeyW:'KeyW',Space:'Space',Digit3:'Digit3'}
for(const [key,code] of Object.entries(table)){
  await page.evaluate(()=>{pilot.reset();pilot.setFly(true);pilot.step(1/30)})
  await page.keyboard.down(key)
  assert.equal(await page.evaluate(c=>pilot.keys.has(c),code),true,key+' should hold '+code)
  await page.keyboard.up(key)
  assert.equal(await page.evaluate(c=>pilot.keys.has(c),code),false,key+' should release '+code)
  await step(4)
}
await page.evaluate(()=>{pilot.reset();pilot.powers.clear();for(let i=0;i<30;i++)pilot.step(1/30)})
await page.keyboard.press('KeyF')
assert.equal(await page.evaluate(()=>pilot.powers.stats().count),1,'F fires the signature power')
await step(3)
assert.match(await page.textContent('#signature span'),/^\d+\.\d$/)
const fly=await page.evaluate(()=>{pilot.reset();pilot.setFly(true);pilot.step(1/30);return pilot.state().flying})
await page.keyboard.press('KeyJ')
assert.notEqual(await page.evaluate(()=>pilot.state().flying),fly,'J toggles flight')
// Remap through settings, then reload.
await page.evaluate(()=>pilot.options.open())
await page.click('#s-tab-keys')
await page.screenshot({path:'artifacts/keys.jpg',type:'jpeg'})
await page.click('[data-bind=Signature]');await page.keyboard.press('KeyE')
assert.equal(await page.textContent('[data-bind=Signature]'),'E')
assert.equal(await page.textContent('[data-bind=KeyJ]'),'F','Strike takes the old key')
await page.click('[data-bind=KeyK]');await page.keyboard.press('KeyW')
assert.match(await page.textContent('#s-save'),/fixed/)
await page.keyboard.press('Escape')
assert.equal(await page.textContent('[data-bind=KeyK]'),'Q')
await load();await play()
await page.keyboard.press('KeyE')
assert.equal(await page.evaluate(()=>pilot.powers.stats().count),1,'a saved key survives a reload')
await page.screenshot({path:'artifacts/hud.jpg',type:'jpeg'})
assert.deepEqual(errors,[])
await browser.close()
console.log('KEYS OK')
