// Contact sheet of every suit, front and back. node test/suit-shots.mjs [first] [last]
import {chromium} from 'playwright-core'
import {existsSync,mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve,join} from 'node:path'
const exe=[process.env.STEEL_BROWSER,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p=>p&&existsSync(p))
const out=resolve(process.env.AEGIS_TEST_OUT||'artifacts','suits');mkdirSync(out,{recursive:true})
const a=Number(process.argv[2]??0),b=Number(process.argv[3]??26)
const browser=await chromium.launch({executablePath:exe,headless:true,args:['--enable-webgl','--use-angle=metal','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:1100,height:900}})
page.on('pageerror',x=>console.log('error',String(x.stack||x).slice(0,500)))
page.on('console',x=>{if(x.type()==='error')console.log(x.text().slice(0,400))})
await page.goto(pathToFileURL(resolve('test/diagnostics.html')).href+'#capture')
await page.waitForFunction(()=>window.pilot&&!document.getElementById('start').disabled,null,{timeout:90000})
const cells=[]
for(let i=a;i<=b;i++){
  if(i===a)await page.click('#start')
  const title=await page.evaluate(i=>{
    const p=pilot;p.view.weather.set('clear',true)
    p.dress(i)
    p.setFly(true);p.pos.set(-1503,420,-2422);p.vel.setScalar(0);p.look(2.4,0)
    for(let k=0;k<40;k++){p.pos.set(-1503,420,-2422);p.vel.setScalar(0);p.step(1/30)}
    return document.getElementById('suitHud').textContent
  },i)
  for(const side of ['front','back']){
    const url=await page.evaluate(side=>{
      const {view,hero}=pilot,{camera,renderer,scene}=view
      const m=hero.root.matrixWorld.elements,s=side==='front'?-1:1,P=hero.root.position
      hero.root.updateWorldMatrix(true,true)
      const c=camera.clone();c.fov=34;c.aspect=.8;c.near=.07;c.updateProjectionMatrix()
      c.position.set(P.x+m[8]*3.7*s+m[0]*1.5,P.y+1.55,P.z+m[10]*3.7*s+m[2]*1.5);c.lookAt(P.x,P.y+1,P.z);c.updateMatrixWorld()
      const old=renderer.getSize({width:0,height:0,set(w,h){this.width=w;this.height=h;return this}}),ratio=renderer.getPixelRatio()
      renderer.setRenderTarget(null);renderer.setPixelRatio(1);renderer.setSize(320,400,false);renderer.render(scene,c)
      const u=renderer.domElement.toDataURL('image/jpeg',.9);renderer.setPixelRatio(ratio);renderer.setSize(old.width,old.height,false);return u
    },side)
    cells.push([i+1+' '+title+(side==='back'?' (back)':''),url])
  }
}
await page.setViewportSize({width:1920,height:Math.ceil(cells.length/6)*430})
await page.setContent('<body style="margin:0;background:#111;color:#fff;font:15px sans-serif;display:grid;grid-template-columns:repeat(6,320px)">'+cells.map(([t,u])=>`<div><img src="${u}" width=320 height=400><div style="height:28px">${t}</div></div>`).join(''))
await page.screenshot({path:join(out,`suits-${a+1}-${b+1}.jpg`),type:'jpeg',quality:85})
await browser.close()
