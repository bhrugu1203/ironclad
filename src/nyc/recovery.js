// Calder's scattered prototype parts. Stable IDs keep discoveries across updates.
import * as T from 'three'
import {place,lonLat,LIMITS} from './map.js'
const pin=(mx,mz)=>place(mx,mz)
const entries=[
 ['tower','Calder Tower','Ignition coil',pin(-350,413),348],
 ['times','Times Square','Photon array',lonLat(-73.9857,40.758),88],
 ['empire','Empire State','Antenna relay',pin(503,935),459],
 ['edge','Hudson Yards','Vector nozzle',pin(-888,1005),414],
 ['chrysler','Chrysler Building','Chrome vanes',pin(1093,207),339],
 ['park','Central Park','Acoustic filter',lonLat(-73.962,40.785),42],
 ['island','Roosevelt Island','Resonator',lonLat(-73.949,40.768),112],
 ['bridge','Brooklyn Bridge','Gyroscope',lonLat(-73.9969,40.7061),111],
 ['trade','One World Trade','Telemetry chip',pin(378,5505),563],
 ['liberty','Liberty Island','Torch cell',pin(-651,9098),114],
 ['queens','Long Island City','Shield lattice',lonLat(-73.945,40.746),194],
 ['harbor','Governors Island','Core housing',lonLat(-74.017,40.6895),70]
]
export const sites=entries.map(([id,name,part,[x,z],y],i)=>({id,name,part,x,z,y,num:String(i+1).padStart(2,'0')}))
export function recover(career,id){
 const key='cache-'+id
 if(!sites.some(s=>s.id===id)||career.flag(key))return false
 career.data.flags[key]=true
 career.count('components')
 career.save()
 return true
}
// Test the entire segment. A boosted pilot can cross the pickup radius in one frame.
export function crossed(a,b,target,r=19){
 const delta=new T.Vector3().subVectors(b,a)
 const u=T.MathUtils.clamp(new T.Vector3().subVectors(target,a).dot(delta)/(delta.lengthSq()||1),0,1)
 return delta.multiplyScalar(u).add(a).distanceToSquared(target)<=r*r
}
const distance=m=>m>=1000?(m/1000).toFixed(1)+' km':Math.ceil(m)+' m'
export function recovery({nyc,scene,camera,pos,career,hud,pause,resume,layout,sound,ora}){
 const down=new T.Vector3(0,-1,0)
 const list=sites.map(s=>{
   const hit=nyc.ray(new T.Vector3(s.x,800,s.z),down,801)
   return {...s,p:new T.Vector3(s.x,Math.max(s.y,(hit?.point.y||0)+24),s.z)}
 })
 const found=s=>career.flag('cache-'+s.id)
 let track=null,previous=null,clock=0,enabled=false
 const marker=document.createElement('div'),button=document.createElement('button'),panel=document.createElement('dialog')
 marker.id='partPin';marker.hidden=true
 button.id='openChart';button.type='button'
 panel.id='airChart';panel.setAttribute('aria-label','City map')
 document.body.append(panel);hud.append(marker);hud.querySelector('#radar').append(button)
 const beacons=new T.Group();scene.add(beacons);beacons.visible=false
 const ring=new T.TorusGeometry(3,.072,8,48),core=new T.OctahedronGeometry(1.75),caseGeo=new T.OctahedronGeometry(2.1)
 const light=new T.MeshBasicMaterial({color:new T.Color(.38,3.1,2.2)}),edge=new T.MeshBasicMaterial({color:0xfff5cc,wireframe:true})
 for(const s of list){
   const g=s.g=new T.Group();g.position.copy(s.p);beacons.add(g)
   g.add(new T.Mesh(core,light),new T.Mesh(caseGeo,edge))
   for(let k=0;k<2;k++){const rim=new T.Mesh(ring,light);rim.rotation.x=k*1.57;g.add(rim)}
 }
 const count=()=>list.filter(found).length
 function close(){panel.close();resume()}
 function set(s){
   track=s===track?null:s
   if(track)ora.say('Route set for '+track.name+'. Fly through the green core.',{level:1})
   sound.click();close()
 }
 function open(){
   if(!enabled||panel.open)return
   pause()
   const sorted=list.slice().sort((a,b)=>Number(found(a))-Number(found(b))||a.p.distanceTo(pos)-b.p.distanceTo(pos))
   const selected=track||sorted[0]
   panel.innerHTML='<header><div><small>CALDER INDUSTRIES &nbsp; / &nbsp; NEW YORK</small><h2>Recovery map</h2></div><strong>'+count()+' / 12</strong><button data-close aria-label="Return to flight">×</button></header><section><div class="chartMap"><canvas></canvas><small>© OpenStreetMap contributors</small></div><div class="chartList"><p>Fly through a core for <b>120 XP</b> and <b>150 credits</b>. Choose a signal to guide your flight.</p><div class="stops"></div></div></section>'
   const canvas=panel.querySelector('canvas'),c=canvas.getContext('2d')
   const rows=panel.querySelector('.stops')
   const locations=new Map()
   let focus=selected
   function draw(){
     const w=canvas.clientWidth,h=canvas.clientHeight
     if(!w||!h)return
     canvas.width=w*2;canvas.height=h*2;c.scale(2,2)
     const viewport=[...list.map(s=>s.p),pos]
     const xx=viewport.map(p=>p.x),zz=viewport.map(p=>p.z)
     const mid=a=>(Math.max(...a)+Math.min(...a))/2
     const k=Math.min((w-68)/(Math.max(...zz)-Math.min(...zz)),(h-70)/(Math.max(...xx)-Math.min(...xx)))
     const map=p=>[w/2+(p.z-mid(zz))*k,h/2-(p.x-mid(xx))*k]
     const [x,y]=map({x:LIMITS.x0,z:LIMITS.z0})
     c.fillStyle='#0d222a';c.fillRect(0,0,w,h)
     c.save();c.translate(x,y);c.rotate(-Math.PI/2);c.globalAlpha=.58
     c.drawImage(nyc.region,0,0,(LIMITS.x1-LIMITS.x0)*k,(LIMITS.z1-LIMITS.z0)*k);c.restore()
     c.strokeStyle='#bcffe20f';c.lineWidth=1;c.beginPath()
     for(let i=0;i<w;i+=36){c.moveTo(i,0);c.lineTo(i,h)}
     for(let i=0;i<h;i+=36){c.moveTo(0,i);c.lineTo(w,i)}c.stroke()
     c.font='bold 11px Arial';c.textAlign='center';c.fillStyle='#f1fffbad'
     for(const [name,mx,mz] of [['M A N H A T T A N',-850,-750],['Q U E E N S',4440,-885],['B R O O K L Y N',3320,6760],['H U D S O N',-2050,2330]]){
       const [x,z]=place(mx,mz),[a,b]=map({x,z})
       if(a>50&&a<w-50&&b>8&&b<h-8)c.fillText(name,a,b)
     }
     const [u,v]=map(pos)
     locations.clear()
     for(const s of list){
       let [a,b]=map(s.p)
       const origX=a,origY=b
       for(let i=1;i<280;i++){
         if(Math.hypot(a-u,b-v)>27&&![...locations.values()].some(([l,m])=>Math.hypot(l-a,m-b)<30))break
         a=Math.min(w-16,Math.max(16,origX+Math.sin(i*2.4)*6*Math.sqrt(i)))
         b=Math.min(h-16,Math.max(16,origY+Math.cos(i*2.4)*6*Math.sqrt(i)))
       }
       locations.set(s,[a,b])
       c.beginPath();c.moveTo(...map(s.p));c.lineTo(a,b);c.strokeStyle='#c0dacc';c.stroke()
     }
     c.beginPath();c.moveTo(u,v);c.lineTo(...map(focus.p));c.strokeStyle='#ffc629';c.setLineDash([5,5]);c.lineWidth=2;c.stroke();c.setLineDash([])
     for(const [s,[a,b]] of locations){
       c.fillStyle=focus===s?'#ffc629':found(s)?'#263837':'#90ebca';c.beginPath();c.arc(a,b,12,0,Math.PI*2);c.fill();c.strokeStyle='#101614';c.stroke()
       c.fillStyle=found(s)&&focus!==s?'#90ebca':'#071014';c.font='bold 12px Arial';c.textAlign='center';c.fillText(found(s)?'✓':s.num,a,b+4)
     }
     c.fillStyle='#ff4a2b';c.strokeStyle='white';c.beginPath();c.arc(u,v,6,0,Math.PI*2);c.fill();c.stroke()
     c.font='bold 12px Arial';c.textAlign='left';c.fillStyle='#fff';c.fillText('YOU',u+10,v-6)
   }
   for(const s of sorted){
     const row=document.createElement('button')
     row.dataset.site=s.id;row.setAttribute('aria-pressed',String(track===s))
     row.innerHTML='<i>'+s.num+'</i><span>'+s.name+'<small>'+(found(s)?'Recovered':s.part)+'</small></span><b>'+(track===s?'Clear route':distance(pos.distanceTo(s.p)))+'</b>'
     row.onmouseenter=row.onfocus=()=>{focus=s;draw()}
     row.onclick=()=>set(s);rows.append(row)
   }
   canvas.onclick=e=>{for(const [s,[x,y]] of locations)if(Math.hypot(e.offsetX-x,e.offsetY-y)<16)return set(s)}
   panel.querySelector('[data-close]').onclick=close
   panel.oncancel=e=>{e.preventDefault();close()}
   panel.showModal()
   const resize=new ResizeObserver(draw);resize.observe(canvas);panel.onclose=()=>resize.disconnect()
   draw()
 }
 button.onclick=open
 function update(dt,active){
   enabled=active
   marker.hidden=true;beacons.visible=active;button.hidden=!active
   if(!active){previous=null;return}
   clock+=dt
   button.textContent='Map  ['+layout.label('Chart')+']   ·   '+count()+'/12'
   let nearest=null
   for(const s of list){
     const done=found(s),d=s.p.distanceTo(pos)
     s.g.visible=!done&&d<840
     if(s.g.visible){s.g.rotation.set(clock*.54,clock*1.32,.25);s.g.scale.setScalar(1+d*.003)}
     if(done&&track!==s)continue
     if(d<19||previous&&previous.distanceTo(pos)<210&&crossed(previous,pos,s.p)){
       if(recover(career,s.id)){
         sound.click();ora.say(s.part+' recovered. '+count()+' of 12 back in the garage.',{level:2})
         s.g.visible=false
       }
       if(track===s)track=null
     }else if(!done&&d<260&&(!nearest||d<pos.distanceTo(nearest.p)))nearest=s
   }
   previous??=new T.Vector3();previous.copy(pos)
   const goal=track||nearest
   if(!goal)return
   camera.updateMatrixWorld()
   const q=goal.p.clone().project(camera)
   if(q.z>1){q.x*=-1;q.y*=-1;if(Math.abs(q.x)<.03)q.x=1;q.multiplyScalar(4/Math.max(.01,Math.abs(q.x),Math.abs(q.y)))}
   const k=Math.max(1,Math.abs(q.x)/.59,Math.abs(q.y)/.48)
   marker.style.left=50+q.x*50/k+'%';marker.style.top=50-q.y*50/k+'%'
   marker.hidden=false
   marker.textContent=(k>1?(Math.abs(q.y)>Math.abs(q.x)?q.y>0?'▲ ':'▼ ':q.x>0?'▶ ':'◀ '):'◇ ')+goal.name+'  ·  '+distance(pos.distanceTo(goal.p))+'  /  '+Math.round(goal.p.y)+' m ALT'
 }
 return {open,update,get visible(){return panel.open},get goal(){return enabled?track?.p:null},list}
}
