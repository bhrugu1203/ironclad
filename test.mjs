import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const p=await browser.newPage({viewport:{width:1366,height:768}})
const faults=[]
p.on('pageerror',e=>faults.push(e.message))
p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load resource'))faults.push(m.text().slice(0,500))})
try{
 await p.goto(process.env.GAME_URL||'http://localhost:5173')
 await p.getByText('Credits',{exact:true}).first().click()
 for(const url of ['https://github.com/Mnilax/aegis','https://x.com/mnilax'])assert.equal(await p.locator('a[href="'+url+'"]').count(),1)
 await p.keyboard.press('Escape')
 await p.keyboard.press('Enter')
 await p.keyboard.down('w')
 await p.waitForFunction(()=>parseInt(document.querySelector('#speed')?.textContent)>105,null,{timeout:12000})
 assert.doesNotMatch(await p.locator('body').innerText(),/ORA\s*\/\s*ORA/)
 await p.keyboard.up('w')
 await p.keyboard.down('x')
 await p.waitForFunction(()=>parseInt(document.querySelector('#speed')?.textContent)===0)
 await p.keyboard.up('x')
 await p.keyboard.press('Escape')
 await p.getByText('Main menu',{exact:true}).first().click()
 assert.deepEqual(faults,[])
 console.log('PASS credits, launch, forward speed, speaker, braking, pause and return')
}finally{console.log(faults);await browser.close()}
