// Bake only the distant city behind the workshop glazing from the playable NYC scene.
// Run npm run build:test before this script. Chrome is required.
import {chromium} from 'playwright-core'
import {writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({channel:'chrome',args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1248,height:1440}})
 page.on('pageerror',console.error)
 await page.goto(pathToFileURL(resolve('test/diagnostics.html')).href+'#capture')
 await page.waitForFunction(()=>window.pilot&&!document.querySelector('#start').disabled,null,{timeout:90000})
 await page.click('#start')
 await page.evaluate(async()=>{
   const p=pilot
   p.hero.root.visible=false
   p.pos.set(-1563,289,-2346);p.setFly(true)
   await p.nyc.prepare(p.pos)
   p.view.weather.set('clear',true)
   for(let i=0;i<80;i++)p.nyc.update(.03,p.pos,30)
   const c=p.view.camera
   c.clearViewOffset();c.position.copy(p.pos);c.fov=52
   c.lookAt(-2015,383,-1630);c.updateProjectionMatrix();c.updateMatrixWorld()
 })
 for(const variant of ['day','sunset']){
   const uri=await page.evaluate(late=>{
    const p=pilot
    p.view.sunset(late)
    p.view.render(20,p.pos,0,0,p.vel)
    return p.view.renderer.domElement.toDataURL('image/jpeg',.93)
   },variant==='sunset')
   writeFileSync('src/textures/workshop-'+variant+'.jpg',Buffer.from(uri.split(',')[1],'base64'))
 }
}finally{await browser.close()}
