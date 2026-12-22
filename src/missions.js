import * as T from 'three'
import {lonLat,place} from './nyc/map.js'
const V=T.Vector3,UP=new V(0,1,0),DOWN=new V(0,-1,0),{sin,cos,PI,max,min,floor,random,hypot}=Math
const at=(lon,lat,y=0)=>{const [x,z]=lonLat(lon,lat);return [x,y,z]}
// Landmark data is written in map coordinates: metres across and along the
// avenues. pin() turns a point into the game's world, by() an offset.
const pin=(mx,y,mz)=>{const [x,z]=place(mx,mz);return [x,y,z]}
const by=(p,x,y,z)=>[p[0]-z,p[1]+y,p[2]+x]
const PLACES={
 times:at(-73.9857,40.7580),empire:pin(503,455,935),chrysler:pin(1093,332,207),one:pin(378,556,5505),edge:pin(-888,408,1005),vanderbilt:pin(785,440,204),tower:pin(-350,332,413),
 liberty:pin(-651,160,9098),park:at(-73.9690,40.7790),governors:at(-74.0170,40.6895),brooklyn:at(-73.9969,40.7061),battery:at(-74.0170,40.7030),downtown:at(-74.0095,40.7075)
}
const lift=(p,y)=>[p[0],y,p[2]],near=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z]
// Story missions run a list of steps. The current step is also the checkpoint.
export const story=[
 {title:'First light',brief:'Syndicate drones are mapping Midtown. Find out why, then ground them.',start:PLACES.tower,steps:[
  {go:near(PLACES.times,0,140,0),r:60,text:'Fly to Times Square',say:'Unregistered drones over Times Square. They are not selling theater tickets.'},
  {fight:[['drone',4]],at:near(PLACES.times,0,130,0),text:'Destroy the drones',say:'Four of them. Keep them near the crosshair and I will steer the shots.'},
  {go:by(PLACES.empire,0,20,0),r:55,text:'Check the Empire State mast',say:'They were sending the map to a relay on the Empire State Building.'},
  {fight:[['drone',6]],at:PLACES.empire,text:'Protect the mast',say:'Relay is guarded. Of course it is.'},
  {talk:['Mr. Calder. You built a very fine suit. I built a company.','Who is that?','Viktor Hale. Obsidian Holdings. The skyline is under new management.'],who:['VIKTOR HALE','ORA','VIKTOR HALE']}]},
 {title:'Foot traffic',brief:'Armed crews are pushing through Times Square with air support overhead.',start:lift(PLACES.times,170),steps:[
  {street:2,at:PLACES.times,text:'Clear the street crews',say:'Boots on the ground. Theirs, for now.'},
  {fight:[['gunship',1],['drone',3]],at:near(PLACES.times,60,150,0),text:'Take down the gunship',say:'Heavy rotor noise. Armored gunship coming in from the west.'}]},
 {title:'Smoke on Sixth',brief:'Hale hit three buildings to cover his retreat. People are stuck on the roofs.',start:PLACES.vanderbilt,steps:[
  {rescue:3,around:[260,560],time:210,text:'Carry people from the roofs to safety',say:'Three roofs, three people. Fly gently. They do not have a helmet.'},
  {fight:[['drone',7]],at:near(PLACES.times,200,190,300),text:'Clear the sky for the rescue crews',say:'Everyone is down safe. Now make some room for the helicopters.'}]},
 {title:'Package deal',brief:'Four charges are ticking on four landmarks. Disarm each one by hand.',start:PLACES.tower,steps:[
  {collect:[by(PLACES.chrysler,0,6,0),by(PLACES.vanderbilt,0,6,0),by(PLACES.empire,0,8,0),by(PLACES.edge,0,6,0)],hold:2.2,time:150,text:'Hover at each charge to disarm it',say:'Hold still next to each charge and I will talk to it.'},
  {fight:[['gunship',2]],at:by(PLACES.edge,0,60,0),text:'Destroy the bomb crew’s gunships',say:'Charges are cold. The crew is leaving over the river. Rude.'}]},
 {title:'Dead air',brief:'The Syndicate wants every radio in the city. The mast on the Empire State Building has to stand.',start:by(PLACES.empire,90,30,60),steps:[
  {defend:by(PLACES.empire,0,-10,0),radius:11,hp:420,waves:[[['drone',5]],[['drone',5],['gunship',1]],[['drone',6],['gunship',2]]],text:'Defend the mast',say:'They are going for the mast, not for you. Try being more annoying.'},
  {talk:['You are expensive, Calder.','He has a point. Have you seen the repair bill?'],who:['VIKTOR HALE','ORA']}]},
 {title:'Heavy steps',brief:'Walkers have landed downtown. Stop them before they reach the bridge.',start:lift(PLACES.downtown,340),steps:[
  {fight:[['mech',3]],at:PLACES.downtown,ground:true,text:'Destroy the walkers',say:'Three walkers. Thick in front. Try above.'},
  {fight:[['mech',3],['drone',4]],at:near(PLACES.downtown,330,0,120),ground:true,text:'Stop the second landing',say:'Second drop. They brought friends.'}]},
 {title:'Night harbor',brief:'Hale’s courier is running for open water with the reactor plans. Catch up.',start:by(PLACES.one,-150,-200,150),steps:[
  {gates:[pin(-500,250,5900),pin(-900,160,6500),pin(-1100,90,7200),pin(-900,60,7900),pin(-300,70,8300),pin(300,110,7900),pin(500,150,7200),pin(250,200,6700)],time:75,text:'Follow the courier’s trail',say:'He is fast. You are faster. Stay on the trail.'},
  {fight:[['gunship',3],['drone',4]],at:pin(-150,190,7600),text:'Bring down the courier’s escort',say:'Courier is boxed in. Escort is turning around.'},
  {talk:['Keep the plans. I memorized them.','He built one, Rex. A suit. And something much larger.'],who:['VIKTOR HALE','ORA']}]},
 {title:'Siege',brief:'A siege robot is walking down from Central Park. Its core is the only soft part.',start:near(PLACES.park,-420,240,60),steps:[
  {fight:[['colossus',1],['drone',3]],at:PLACES.park,ground:true,text:'Bring down the siege robot',say:'Thirty-eight meters of bad ideas. Aim for the glowing chest.'},
  {fight:[['gunship',2],['mech',2]],at:PLACES.park,ground:true,text:'Clean up the escort',say:'It fell. I felt that through the satellite.'}]},
 {title:'Broken glass',brief:'Viktor Hale waits above the Statue of Liberty in a suit of his own. Finish it.',start:near(PLACES.governors,0,240,0),steps:[
  {go:by(PLACES.liberty,0,40,0),r:120,text:'Fly to the Statue of Liberty',say:'He is just floating there. Above the statue. Subtle.'},
  {talk:['You and I are the same, Calder. Two men in very good armor.','One of us pays for parking.'],who:['VIKTOR HALE','ORA']},
  {fight:[['hale',1]],at:by(PLACES.liberty,40,50,0),text:'Defeat Viktor Hale',say:'All power is yours, Rex. Make it count.'},
  {talk:['It is only glass and steel. There will be another.','Harbor police have him. Rex, the whole skyline has its lights on.','Come home. I will put the roof heating on.'],who:['VIKTOR HALE','ORA','ORA']}]}
]
export const trials=[
 {id:'midtown',title:'Midtown crown',note:'Eight towers, one loop',gates:[by(PLACES.tower,0,30,0),by(PLACES.vanderbilt,0,28,0),by(PLACES.chrysler,0,26,0),pin(1050,240,700),by(PLACES.empire,0,30,0),pin(-150,260,1150),by(PLACES.edge,0,30,0),pin(-750,220,500),by(PLACES.tower,0,30,0)]},
 {id:'harbor',title:'Harbor lights',note:'Low over the water',gates:[by(PLACES.one,-240,-440,400),lift(PLACES.battery,60),pin(-700,40,6900),pin(-1000,30,7800),by(PLACES.liberty,170,-90,0),by(PLACES.liberty,0,10,190),by(PLACES.liberty,-190,-80,0),pin(-300,40,8100),lift(PLACES.governors,70),near(PLACES.brooklyn,0,115,0)]},
 {id:'descent',title:'Long way down',note:'From cloud level to the street',gates:[pin(0,1500,400),pin(250,1200,900),pin(600,900,1600),pin(500,640,2500),pin(300,430,3500),pin(300,330,4400),by(PLACES.one,-190,-240,0),pin(-250,130,6000),pin(-500,40,6500)]},
 {id:'grand',title:'Five borough mile',note:'Supersonic is allowed',fast:true,gates:[pin(-350,460,413),at(-73.9500,40.7450,420),at(-73.8740,40.7770,420),at(-73.8300,40.7000,480),at(-73.7800,40.6430,460),at(-73.9000,40.5850,380),at(-73.9780,40.5750,320),at(-74.0445,40.6100,360),by(PLACES.liberty,0,150,0),by(PLACES.one,-220,-150,0)]}
]
const HARD={survival:1,dogfight:1}
export const modes={
 survival:{title:'Survival',note:'Times Square. One life. Endless waves.',medals:[5,9,14],unit:'wave'},
 dogfight:{title:'Dogfight',note:'Three minutes above the harbor.',medals:[10,18,28],unit:'kills'},
 rescue:{title:'Rescue ops',note:'Fires, falls and bombs against the clock.',medals:[3,6,9],unit:'saved'}
}
export const medalOf=(limits,n)=>limits.filter(l=>n>=l).length
export const medalNames=['No medal','Bronze','Silver','Gold']
// Gold is close to a clean boosted run in the first suit.
export function par(route){
 let len=0;for(let i=1;i<route.gates.length;i++)len+=hypot(...route.gates[i].map((n,k)=>n-route.gates[i-1][k]))
 const gold=len/(route.fast?480:125)+route.gates.length*.75
 return {len,times:[gold*1.65,gold*1.28,gold]}
}

export function makeMissions(o){
 const {scene,camera,pos,vel,syn,ora,career,course}=o,by=id=>document.getElementById(id)
 const box=by('mission'),label=by('missionText'),bar=by('missionBar'),marker=by('marker'),tags=by('tags'),race=by('race')
 let run=null,ghost=null,trail=[]
 const group=new T.Group();scene.add(group)
 const beamMat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{ink:{value:new T.Color()}},
  vertexShader:'varying float h;void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 ink;varying float h;void main(){gl_FragColor=vec4(ink*pow(1.-h,1.6)*.55,1.);}'})
 const beacon=new T.Mesh(new T.CylinderGeometry(1,1,1,28,1,true).translate(0,.5,0),beamMat),ring=new T.Mesh(new T.TorusGeometry(1,.035,6,48),new T.MeshBasicMaterial({color:0xffc629,toneMapped:false,transparent:true}))
 group.add(beacon,ring);beacon.visible=ring.visible=false
 // A person: coat, trousers, head and two waving arms.
 function person(){
  const g=new T.Group(),coat=new T.MeshStandardMaterial({color:[0xc8321f,0xf2c230,0x3f86d8,0xe9e4da][floor(random()*4)],roughness:.9}),dark=new T.MeshStandardMaterial({color:0x23262d,roughness:.95}),skin=new T.MeshStandardMaterial({color:[0x8a5a3c,0xc68e6a,0xe2b594,0x5c3a28][floor(random()*4)],roughness:.8})
  const add=(geo,m,x,y,z=0,parent=g)=>{const e=new T.Mesh(geo,m);e.position.set(x,y,z);e.castShadow=true;parent.add(e);return e}
  add(new T.CapsuleGeometry(.19,.42,4,10),coat,0,1.12);add(new T.SphereGeometry(.125,12,10),skin,0,1.63);add(new T.SphereGeometry(.13,12,8,0,PI*2,0,1.5),dark,0,1.66,.01)
  for(const s of [1,-1])add(new T.CapsuleGeometry(.08,.6,4,8),dark,s*.1,.42)
  g.arms=[1,-1].map(s=>{const a=new T.Group();a.position.set(s*.24,1.38,0);g.add(a);add(new T.CapsuleGeometry(.055,.46,4,8),coat,0,.28,0,a);return a})
  g.wave=t=>g.arms.forEach((a,i)=>a.rotation.z=(i?1:-1)*(.35+.4*sin(t*7+i)))
  group.add(g);return g
 }
 function device(){
  const g=new T.Group(),m=new T.MeshStandardMaterial({color:0x17181c,metalness:.7,roughness:.35}),hot=new T.MeshBasicMaterial({color:new T.Color(3,.4,.2),toneMapped:false})
  g.add(new T.Mesh(new T.CylinderGeometry(.5,.6,.9,10),m));const eye=new T.Mesh(new T.TorusGeometry(.5,.07,6,24),hot);eye.rotation.x=PI/2;g.add(eye);group.add(g);g.wave=t=>eye.scale.setScalar(1+.12*sin(t*9));return g
 }
 const drop=(x,z,from=640)=>{const h=o.trace(new V(x,from,z),DOWN,from+4,0,true,true);return h?{y:h.point.y,flat:h.normal.y>.9}:{y:o.ground(x,z),flat:true}}
 // The closest open street to a point. Roofs, parked vehicles and water do not count.
 function street(x,z,wide=1){
  for(let i=0;i<150;i++){
   const a=i*2.4,r=3.1*Math.sqrt(i)*wide,q=[x+cos(a)*r,z+sin(a)*r];if(o.ground(...q)<-1)continue
   const d=drop(...q);if(d.flat&&d.y<.6&&[0,1,2,3].every(k=>drop(q[0]+2*cos(k*PI/2),q[1]+2*sin(k*PI/2)).y<2.5))return new V(q[0],d.y+.03,q[1])
  }
  return new V(x,max(o.ground(x,z),0)+.03,z)
 }
 function roof(x,z,inner,outer,low=45,high=260){
  for(let i=0;i<90;i++){
   const a=random()*PI*2,r=inner+random()*(outer-inner),q=[x+cos(a)*r,z+sin(a)*r],d=drop(...q)
   if(d.flat&&d.y>low&&d.y<high&&[0,1,2,3].every(k=>Math.abs(drop(q[0]+2.4*cos(k*PI/2),q[1]+2.4*sin(k*PI/2)).y-d.y)<.4))return new V(q[0],d.y+.03,q[1])
  }
  const s=street(x+inner,z);return s
 }
 const text=(a,b='')=>{if(label.textContent!==a)label.textContent=a;const s=box.querySelector('small');if(s.textContent!==b)s.textContent=b}
 const gauge=n=>{bar.hidden=n==null;if(n!=null)bar.firstElementChild.style.transform='scaleX('+T.MathUtils.clamp(n,0,1)+')'}
 const clock=t=>floor(max(0,t)/60)+':'+String(floor(max(0,t)%60)).padStart(2,'0')
 function sweep(){for(const p of run?.props??[])group.remove(p.node);if(run)run.props=[];beacon.visible=ring.visible=false;syn.protect(null)}

 // ---- launch, retry, end ----
 function begin(kind,id=0){
  stop(true)
  run={kind,id,step:0,age:0,time:0,props:[],score:0,saved:0,kills:0,done:false,wait:0,ace:0,gap:0}
  document.body.classList.add('mission');box.hidden=false;syn.onKill=fallen
  ora.stop()
  enter()
 }
 function stop(quiet){
  if(!run)return
  sweep();syn.clear();if(course.active)course.clear();if(o.actions.incidents.active)o.actions.clear()
  run=null;box.hidden=true;document.body.classList.remove('mission');tags.replaceChildren();cells.length=0;marker.textContent='';if(ghost)ghost.visible=false
  if(!quiet)ora.hush()
 }
 function retry(){
  if(!run)return
  const {kind,id,step}=run
  if(kind!=='story'){begin(kind,id);return}
  sweep();syn.clear();if(course.active)course.clear();if(o.actions.incidents.active)o.actions.clear();run.done=false;run.lost=false;run.lostHere=true;run.wait=0;run.step=step;enter()
 }
 function spread(list,center,{ground=false,job,radius=70}={}){
  let n=0;const total=list.reduce((a,b)=>a+b[1],0)
  for(const [kind,count] of list)for(let i=0;i<count;i++){
   const a=n++*PI*2/total+random()*.5,legs=kind==='mech'||kind==='colossus',r=legs?(kind==='colossus'?0:24+i*9):radius*(.55+random()*.5)
   const q=new V(center[0]+cos(a)*r,center[1],center[2]+sin(a)*r)
   if(legs){if(kind==='mech')q.copy(street(q.x,q.z));else q.y=o.ground(q.x,q.z);q.y+=kind==='mech'?55:0}
   else{q.y=max(q.y+(kind==='gunship'?26:6)+random()*16,(ground?drop(q.x,q.z).y:0)+22)}
   const u=syn.spawn(kind,q,{job:job??'pilot'});u.yaw=Math.atan2(q.x-pos.x,q.z-pos.z)
  }
 }
 function enter(){
  const m=run;m.age=0;m.phase=0;m.hold=0;m.index=0;gauge(null);sweep()
  if(m.kind==='story'){
   const M=story[m.id],s=M.steps[m.step];syn.difficulty=.55+.075*m.id
   if(!m.step||m.lostHere){o.place({p:M.start,face:s.go??s.at??s.defend??s.collect?.[0]??s.gates?.[0]??PLACES.times,dusk:m.id%2===0});m.lostHere=false}
   m.clock=s.time??0
   if(s.say)ora.say(s.say,{level:2})
   if(s.fight)spread(s.fight,s.at,{ground:s.ground})
   if(s.street){const p=street(s.at[0],s.at[2]);o.place({p:[p.x,p.y,p.z],face:PLACES.empire,ground:true});o.actions.start(o.yaw())}
   if(s.defend){m.hp=s.hp;syn.protect(new V(...s.defend),s.radius,n=>{m.hp-=n})}
   if(s.collect)m.props=s.collect.map(p=>{const node=device();const d=drop(p[0],p[2],p[1]+60);node.position.set(p[0],max(p[1],d.y+1),p[2]);return {node,hold:0}})
   if(s.rescue)m.props=Array.from({length:s.rescue},()=>stranded(PLACES.vanderbilt,...s.around))
   if(s.gates)course.start(pos,s.gates)
   if(s.talk){m.line=0;m.pause=.4}
  }else if(m.kind==='trial'){
   const route=trials[m.id],a=route.gates[0],b=route.gates[1]
   const d=new V(...a).sub(new V(...b)).setY(0).normalize()
   o.place({p:[a[0]+d.x*70,a[1]+4,a[2]+d.z*70],face:a});course.start(pos,route.gates,route.fast);trail=[]
   m.par=par(route).times;m.ghost=recall(route.id);ora.say(m.ghost?'That shape ahead is you, on your best day.':'Gold is '+m.par[2].toFixed(1)+' seconds. No pressure.',{level:2})
  }else if(m.kind==='survival'){
   const p=street(PLACES.times[0],PLACES.times[2]);o.place({p:[p.x,p.y,p.z],face:PLACES.empire,ground:true});o.actions.start(o.yaw());m.home=p;m.clears=0;syn.difficulty=.8
   ora.say('Times Square, one suit, no refills. I believe in you, mostly.',{level:2})
  }else if(m.kind==='dogfight'){
   const g=PLACES.governors;o.place({p:[g[0]-250,300,g[2]-120],face:PLACES.liberty});m.home=new V(g[0]-300,240,g[2]);m.clock=180;syn.difficulty=.85
   ora.say('Three minutes. Everything with rotors is fair game.',{level:2})
  }else if(m.kind==='rescue'){
   o.place({p:PLACES.vanderbilt,face:PLACES.empire});m.clock=100;syn.difficulty=.7;m.job=null;ora.say('Emergency channel is open. Everyone is calling at once.',{level:2})
  }
 }
 function finish(rank,title,rows,xp,credits,won=true){
  if(run.done)return
  run.done=true;const {kind,id}=run
  career.pay(xp,credits);if(won){career.count('missions');o.sound.trick?.('clear')}
  career.save();sweep();syn.clear();if(o.actions.incidents.active)o.actions.clear()
  o.debrief({kind,id,rank,title,rows:[...rows,['XP','+'+xp],['Credits','+'+credits]],won,next:kind==='story'&&won&&id+1<story.length?id+1:null})
 }
 function lose(why){if(!run||run.done)return;run.done=true;syn.clear();o.debrief({kind:run.kind,id:run.id,rank:0,title:why,rows:[['Checkpoint',run.kind==='story'?'Step '+(run.step+1)+' of '+story[run.id].steps.length:'Start']],won:false,retry:true})}
 // Returns true when the run ends with the armour, instead of a retry.
 function down(){if(!run)return false;run.lostHere=true;if(HARD[run.kind]){run.wait=1.4;run.lost=true;return true}return false}
 function advance(){
  sweep();const M=story[run.id]
  if(++run.step<M.steps.length){enter();return}
  const first=career.data.story<run.id+1,xp=(first?500:200)+run.id*90,cr=(first?500:150)+run.id*110
  career.chapter(run.id+1)
  finish(3,run.id===story.length-1?'The city is still yours':M.title+' complete',[['Time',clock(run.time)],['Machines destroyed',run.kills]],xp,cr)
 }
 function fallen(u){
  career.count('defeats');if(u.spec.air)career.count('air');career.pay(u.spec.xp*10,u.spec.xp*8)
  if(!run)return
  run.kills++;run.score+=u.spec.xp*100
  if(run.kind==='dogfight'){o.actions.heal(8);o.notify('+'+u.spec.xp*100+'   /   '+run.kills+' down',1.1)}
 }

 // ---- people ----
 function stranded(c,a,b){
  const node=person(),p=roof(c[0],c[2],a,b);node.position.copy(p);node.lookAt(pos.x,p.y,pos.z)
  return {node,p,state:'wait',safe:street(p.x+45,p.z+45,1.6),fire:0}
 }
 const carried=()=>run.props.find(p=>p.state==='held')
 function carry(p){const y=o.yaw();p.node.position.set(pos.x-sin(y)*.62,pos.y+.42,pos.z-cos(y)*.62);p.node.rotation.set(0,y+PI/2,0)}
 function people(dt,m,saved){
  const hands=carried()
  for(const p of m.props){
   if(!p.safe)continue
   p.node.wave(m.time+p.node.id)
   if(p.state==='wait'){
    if((p.fire-=dt)<=0){p.fire=.09;const q=p.p.clone().add(new V(random()*8-4,random()*2,random()*8-4));o.fx.flash(q,0xff7a28,1.4+random(),.3)}
    if(!hands&&pos.distanceTo(p.node.position)<5&&vel.length()<45){p.state='held';ora.say('Got them. Green light marks the ambulance.',{level:1});o.sound.click()}
   }else if(p.state==='fall'){
    p.speed=min(27,p.speed+9.8*dt);p.node.position.y-=p.speed*dt;p.node.rotation.x+=dt*1.7
    if(pos.distanceTo(p.node.position)<5.5){p.state='held';p.node.rotation.set(0,0,0);ora.say('Caught. That was my favorite part.',{level:2});o.sound.trick?.('clear')}
    else if(p.node.position.y<=max(0,o.ground(p.node.position.x,p.node.position.z))+1){p.state='gone';p.node.visible=false;if(m.kind==='rescue')m.clock-=15;ora.say('A net truck got there first. We need to be faster.',{level:2})}
   }
   if(p.state==='held'){
    carry(p)
    if(hypot(pos.x-p.safe.x,pos.z-p.safe.z)<9&&pos.y-p.safe.y<7){p.state='safe';p.node.position.copy(p.safe);career.count('rescues');saved(p)}
   }
  }
 }
 function call(m){
  // Alternate the emergencies and place each one near the pilot.
  const kinds=['roof','fall','bomb'],kind=kinds[m.saved<1?0:(m.calls=(m.calls??0)+1)%3];m.job=kind;sweep()
  const c=[T.MathUtils.clamp(pos.x,-3700,-900),0,T.MathUtils.clamp(pos.z,-2400,-200)]
  if(kind==='bomb'){const node=device(),p=roof(...[c[0],c[2]],120,330);node.position.copy(p).y+=1;m.props=[{node,bomb:true,state:'wait',fuse:max(26,42-m.saved)}];ora.say('Live charge on a roof. Carry it above 700 meters.',{level:2})}
  else{
   const p=stranded(c,120,kind==='fall'?260:340);m.props=[p]
   if(kind==='fall'){
    p.node.position.y=max(p.node.position.y,120);const d=new V(random()-.5,0,random()-.5).normalize()
    for(let i=0;i<40;i++){const q=p.p.clone().addScaledVector(d,i*2);if(p.node.position.y-drop(q.x,q.z,p.node.position.y).y>70){p.node.position.x=q.x;p.node.position.z=q.z;break}}
    p.state='hang';p.delay=4.5;p.speed=0;ora.say('Someone is hanging from a ledge. Go. Go now.',{level:2})
   }else ora.say('Roof fire. One person waving at us.',{level:2})
  }
 }

 // ---- ghosts ----
 const recall=id=>{try{const g=JSON.parse(localStorage.getItem('ironclad.ghost.'+id));return Array.isArray(g?.p)&&g.p.length>6&&g.p.every(Number.isFinite)?g:null}catch{return null}}
 function phantom(t,g){
  if(!ghost){
   const m=new T.MeshBasicMaterial({color:0x7ccfb6,transparent:true,opacity:.5,depthWrite:false,toneMapped:false});ghost=new T.Group()
   const part=(geo,x,y,z)=>{const e=new T.Mesh(geo,m);e.position.set(x,y,z);ghost.add(e)}
   part(new T.CapsuleGeometry(.27,.62,4,10).rotateX(PI/2),0,0,0);part(new T.SphereGeometry(.17,12,8),0,.06,-.75)
   for(const s of [1,-1]){part(new T.CapsuleGeometry(.09,.85,4,8).rotateX(PI/2),s*.15,-.02,1);part(new T.CapsuleGeometry(.075,.7,4,8).rotateX(PI/2),s*.4,-.02,.2)}
   group.add(ghost)
  }
  const i=floor(t*8),n=g.p.length/3;if(i>=n-1){ghost.visible=false;return}
  const a=new V().fromArray(g.p,i*3),b=new V().fromArray(g.p,i*3+3);ghost.visible=true;ghost.position.copy(a).lerp(b,t*8-i)
  if(a.distanceToSquared(b)>.05)ghost.lookAt(ghost.position.clone().sub(b).add(a))
 }

 // ---- update ----
 function mark(p,r=0,color=0xffc629,tall=true){
  if(r){ring.visible=true;ring.position.copy(p);ring.scale.setScalar(r);ring.lookAt(camera.position);ring.material.color.setHex(color)}else ring.visible=false
  beacon.visible=tall;beacon.position.copy(p);beacon.scale.set(tall?max(1.2,camera.position.distanceTo(p)*.006):1,460,tall?max(1.2,camera.position.distanceTo(p)*.006):1);beamMat.uniforms.ink.value.setHex(color)
  goalPoint=p.clone();point(marker,p)
 }
 let goalPoint=null
 function point(el,p){
  const q=p.clone().applyMatrix4(camera.matrixWorldInverse),behind=q.z>=0;if(behind)q.z=-.01
  q.applyMatrix4(camera.projectionMatrix);const limit=max(1,Math.abs(q.x)/.89,Math.abs(q.y)/.69);if(behind&&Math.abs(q.x)<.1)q.x=.86
  el.style.left=50+50*q.x/limit+'%';el.style.top=50-50*q.y/limit-(limit===1?6:0)+'%';el.textContent=(behind?'↩ ':'')+Math.round(p.distanceTo(pos))+' m'
 }
 const cells=[]
 function labels(){
  const list=syn.alive().sort((a,b)=>b.boss-a.boss||a.pos.distanceToSquared(pos)-b.pos.distanceToSquared(pos)).slice(0,12)
  while(cells.length<list.length){const e=document.createElement('div');e.className='tag';e.innerHTML='<b></b><i><u></u></i>';tags.append(e);cells.push(e)}
  cells.forEach((e,i)=>{
   const u=list[i];e.hidden=!u;if(!u)return
   const c=syn.mid(u),top=c.clone();top.y=u.height?u.pos.y+u.height+1:c.y+u.radius+.8
   const q=top.applyMatrix4(camera.matrixWorldInverse),behind=q.z>=0;if(behind)q.z=-.01
   q.applyMatrix4(camera.projectionMatrix);const off=behind||Math.abs(q.x)>1||Math.abs(q.y)>1,l=off?max(Math.abs(q.x)/.93,Math.abs(q.y)/.8,.001):1
   if(off&&i>3&&!u.boss){e.hidden=true;return}
   e.style.left=50+50*q.x/l+'%';e.style.top=50-50*q.y/l+'%';e.classList.toggle('off',off);e.classList.toggle('boss',u.boss)
   const name=u.boss?u.named:Math.round(c.distanceTo(pos))+' m';if(e.firstChild.textContent!==name)e.firstChild.textContent=name
   e.lastChild.firstChild.style.transform='scaleX('+max(0,u.hp/u.maxHP)+')'
  })
 }
 function update(dt){
  if(!run){goalPoint=null;return}
  const m=run;goalPoint=null
  if(m.wait>0&&(m.wait-=dt)<=0&&m.lost){m.lost=false;close();return}
  if(m.done||o.actions.dead)return
  m.age+=dt;m.time+=dt;syn.update(dt)
  beacon.visible=ring.visible=false;marker.textContent=course.active?marker.textContent:''
  if(m.kind==='story')chapter(dt,m)
  else if(m.kind==='trial')race2(dt,m)
  else if(m.kind==='survival')horde(dt,m)
  else if(m.kind==='dogfight')dog(dt,m)
  else help(dt,m)
  if(run&&!run.done)labels();else for(const e of cells)e.hidden=true
 }
 function chapter(dt,m){
  const M=story[m.id],s=M.steps[m.step],stage=M.title+'  ·  '+(m.step+1)+' / '+M.steps.length
  if(s.time){m.clock-=dt;if(m.clock<=0)return lose('Out of time')}
  if(s.go){const p=new V(...s.go);mark(p,s.r*.5);text(s.text,stage);if(pos.distanceTo(p)<s.r)advance()}
  else if(s.fight){
   const live=syn.alive(),boss=live.find(u=>u.boss)
   text(s.text,boss?stage:stage+'  ·  '+live.length+' left');gauge(boss?boss.hp/boss.maxHP:null)
   if(live.length){const u=live.reduce((a,b)=>b.pos.distanceToSquared(pos)<a.pos.distanceToSquared(pos)?b:a);if(u.pos.distanceTo(pos)>420)mark(syn.mid(u),0,0xff4a2b,false)}
   else if((m.hold+=dt)>1.6)advance()
  }else if(s.street){
   const q=o.actions.incidents.stats();text(s.text,stage+'  ·  Wave '+min(s.street,q.clears+1)+' of '+s.street);if(q.clears>=s.street){career.count('waves',0);o.actions.clear();advance()}
  }else if(s.defend){
   if(m.hp<=0)return lose('The mast is gone')
   gauge(m.hp/s.hp);const live=syn.alive()
   if(!live.length&&(m.hold-=dt)<=0){
    if(m.index>=s.waves.length)return advance()
    spread(s.waves[m.index++],near(s.defend,0,30,0),{job:'objective',radius:170});for(const [i,u] of syn.alive().entries())if(i%3===2)u.job='pilot';m.hold=2.5
   }
   text(s.text,stage+'  ·  Wave '+m.index+' of '+s.waves.length);mark(new V(...s.defend),0,0x7ccfb6,false)
  }else if(s.collect){
   let n=null
   for(const p of m.props){p.node.wave(m.time);if(!p.done&&(!n||p.node.position.distanceToSquared(pos)<n.node.position.distanceToSquared(pos)))n=p}
   if(!n)return advance()
   const close=n.node.position.distanceTo(pos)<9;n.hold=close?n.hold+dt:max(0,n.hold-dt);mark(n.node.position,6);gauge(close?n.hold/s.hold:null)
   if(n.hold>=s.hold){n.done=true;n.node.visible=false;o.sound.trick?.('clear');o.notify('Charge disarmed',1.4)}
   text(s.text,stage+'  ·  '+m.props.filter(p=>!p.done).length+' left  ·  '+clock(m.clock))
  }else if(s.rescue){
   people(dt,m,()=>{o.notify('Safe',1.4)})
   const hands=carried(),wait=m.props.filter(p=>p.state==='wait')
   if(hands)mark(hands.safe,5,0x7ccfb6);else if(wait.length)mark(wait.reduce((a,b)=>b.p.distanceToSquared(pos)<a.p.distanceToSquared(pos)?b:a).p,4);else return advance()
   text(hands?'Take them to the ambulance':s.text,stage+'  ·  '+m.props.filter(p=>p.state==='safe').length+' / '+s.rescue+'  ·  '+clock(m.clock))
  }else if(s.gates){text(s.text,stage+'  ·  '+clock(m.clock));if(!course.active)advance()}
  else if(s.talk){
   text('Incoming call',stage)
   if((m.pause-=dt)<=0){if(m.line>=s.talk.length)return advance();const line=s.talk[m.line];m.pause=1.5+line.length*.055;ora.say(line,{level:3,who:s.who[m.line++],hold:m.pause+.2})}
  }
 }
 function race2(dt,m){
  const route=trials[m.id]
  m.sample=(m.sample??0)-dt;if(m.sample<=0){m.sample+=.125;trail.push(...[pos.x,pos.y+1,pos.z].map(n=>Math.round(n*10)/10))}
  if(m.ghost)phantom(m.time,m.ghost)
  const next=[2,1,0].find(i=>m.time<=m.par[i])
  text(route.title,next===undefined?'Finish the run':medalNames[next+1]+' until '+m.par[next].toFixed(1)+' s')
  if(course.active)return
  const t=course.time,rank=m.par.filter(p=>t<=p).length,old=m.ghost?.t,record=!old||t<old
  if(record)try{localStorage.setItem('ironclad.ghost.'+route.id,JSON.stringify({t,p:trail.slice(0,9000)}))}catch{}
  career.finish('trial.'+route.id,rank);career.count('trials')
  finish(rank,rank?medalNames[rank]+' medal':'Finished',[['Time',t.toFixed(2)+' s'],['Best',record?'New record':old.toFixed(2)+' s'],['Gold',m.par[2].toFixed(2)+' s']],120+90*rank,80+110*rank)
 }
 function horde(dt,m){
  const s=o.actions.incidents.stats();m.wave=s.wave
  if(s.clears>m.clears){
   m.clears=s.clears;syn.difficulty=min(2,.8+.05*s.clears);const c=[m.home.x,60,m.home.z]
   if(s.clears%2===0)spread([['drone',1+floor(s.clears/2)]],c)
   if(s.clears%4===3)spread([['mech',1+floor(s.clears/8)]],c,{ground:true})
   if(s.clears%5===4)spread([['gunship',1+floor(s.clears/10)]],[c[0],120,c[2]])
   ora.cue('wave',{gap:20})
  }
  career.best('survival',s.wave)
  if(pos.distanceTo(m.home)>330){mark(m.home,0,0xffc629);text('Return to Times Square','Survival')}
  else text('Hold Times Square','Wave '+s.wave+'  ·  '+(s.kills*50+s.clears*300+m.score)+' points')
  m.total=s.kills*50+s.clears*300+m.score;m.foes=s.kills+m.kills
 }
 function dog(dt,m){
  if((m.clock-=dt)<=0)return close()
  const t=180-m.clock,live=syn.alive().length,cap=min(9,3+floor(t/24));syn.difficulty=.85+t/260
  if(live<cap&&(m.gap-=dt)<=0){
   m.gap=.7;const a=random()*PI*2,c=[pos.x+cos(a)*150,max(90,pos.y),pos.z+sin(a)*150]
   spread([[random()<min(.35,t/320)?'gunship':'drone',1]],c,{radius:10})
  }
  if((m.ace+=dt)>45){m.ace=0;const u=syn.spawn('gunship',new V(pos.x+160,max(140,pos.y+50),pos.z-160),{health:1.7,name:'Ace',boss:true});u.job='pilot';o.notify('Syndicate ace inbound',1.6)}
  if(pos.distanceTo(m.home)>2600)text('Return to the harbor','Dogfight  ·  '+clock(m.clock)),mark(m.home,0)
  else text(m.kills+' down','Dogfight  ·  '+clock(m.clock)+'  ·  '+m.score+' points')
 }
 function help(dt,m){
  if((m.clock-=dt)<=0)return close()
  if(!m.job&&(m.hold-=dt)<=0)call(m)
  const add=()=>{m.saved++;m.job=null;m.hold=1.2;const t=max(18,34-m.saved);m.clock+=t;o.notify('Safe   /   +'+t+' seconds',1.8)}
  const p=m.props[0];if(m.job&&p){
   if(p.bomb){
    p.node.wave(m.time);p.fuse-=dt
    if(p.state==='wait'){mark(p.node.position,4,0xff4a2b);text('Pick up the charge','Fuse '+p.fuse.toFixed(0)+' s');if(p.node.position.distanceTo(pos)<5){p.state='held';o.sound.click();ora.say('Hold on to it. Straight up, past 700.',{level:2})}}
    else{p.node.position.copy(pos).y+=2.3;text('Climb above 700 m','Fuse '+p.fuse.toFixed(0)+' s  ·  '+Math.round(pos.y)+' m');gauge(pos.y/700)}
    if(p.state==='held'&&pos.y>700){p.node.visible=false;const c=pos.clone().add(new V(0,45,0));o.fx.flash(c,0xffc070,34,.5);o.fx.wave(c,60);o.sound.impact(true);gauge(null);career.count('rescues');add()}
    else if(p.fuse<=0){gauge(null);const c=p.node.position.clone();p.node.visible=false;o.fx.hit(c,UP,3);o.fx.flash(c,0xffa050,16,.3);o.breakAt(c,11,DOWN.clone());o.sound.impact(true);m.clock-=20;m.job=null;m.hold=1.5;o.notify('Charge went off   /   −20 seconds',2)}
   }else{
    if(p.state==='hang'&&(p.delay-=dt)<=0)p.state='fall'
    people(dt,m,add)
    if(p.state==='gone'){m.job=null;m.hold=1.2}
    else if(m.job){const h=p.state==='held';mark(h?p.safe:p.node.position,h?5:4,h?0x7ccfb6:0xffc629);text(h?'Take them to the ambulance':p.state==='wait'?'Reach the roof':p.state==='hang'?'They are about to fall':'Catch them')}
   }
  }
  const sub='Rescue ops  ·  '+clock(m.clock)+'  ·  '+m.saved+' saved',s=box.querySelector('small');if(!p?.bomb)s.textContent=sub
 }
 function close(){
  const m=run,mode=modes[m.kind],n=m.kind==='survival'?m.wave??1:m.kind==='dogfight'?m.kills:m.saved,rank=medalOf(mode.medals,n),fresh=career.best(m.kind,n)
  career.finish(m.kind,rank)
  if(m.kind==='survival')career.score({score:m.total??0,wave:n,suit:o.suit()})
  const rows=m.kind==='survival'?[['Wave',n],['Defeated',m.foes??0],['Score',m.total??0]]:m.kind==='dogfight'?[['Aircraft down',n],['Score',m.score]]:[['Saved',n]]
  finish(rank,rank?medalNames[rank]+' medal':fresh?'New personal best':'Run over',rows,80+n*25+rank*80,60+n*18+rank*90,rank>0)
 }
 return {begin,stop,retry,update,down,street,roof,
  get active(){return !!run},get kind(){return run?.kind},get done(){return !!run?.done},get goal(){return goalPoint},
  get fighting(){return !!run&&!run.done&&syn.alive().length>0||!!run&&!run.done&&syn.shots>0},get fast(){return run?.kind==='trial'&&trials[run.id].fast},
  get title(){return !run?'':run.kind==='story'?story[run.id].title:run.kind==='trial'?trials[run.id].title:modes[run.kind].title},
  stats:()=>run?{kind:run.kind,id:run.id,step:run.step,kills:run.kills,saved:run.saved,job:run.job,clock:run.clock,hp:run.hp,done:run.done,time:run.time,props:run.props.map(p=>({state:p.state,done:p.done,bomb:p.bomb,p:p.node.position.toArray(),safe:p.safe?.toArray()})),units:syn.alive().map(u=>({kind:u.kind,hp:u.hp,p:u.pos.toArray()}))}:null}
}
