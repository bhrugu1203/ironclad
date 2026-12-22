import * as T from 'three'

// Every suit shares the same basic kit (flight, pulses, beams, rockets, melee,
// guard). The signature power below belongs to one suit only.
const V=T.Vector3,up=new V(0,1,0),down=new V(0,-1,0)
const clamp=T.MathUtils.clamp,smooth=T.MathUtils.smoothstep,TAU=Math.PI*2

// [name, cooldown in seconds, what it does] in suit order.
export const signatures=[
 ['Furnace Breath',9,'A roaring cone of fire that keeps burning while you turn.'],
 ['Lightspeed Break',7,'Warp 130 m ahead and cut through everything on the line.'],
 ['Earthbreaker',11,'Split the street. Everyone within 32 m is thrown into the air.'],
 ['Feather Storm',10,'Fourteen wing blades hunt down separate targets.'],
 ['Orbital Lance',15,'Call a beam down from orbit onto your reticle.'],
 ['Undertow',12,'Spin enemies around you in a whirlpool, then hurl them out.'],
 ['Vanish',18,'Turn invisible for 8 s. Your next hit lands three times as hard.'],
 ['Talon Dive',8,'Lock a target and hit it like a falling hawk.'],
 ['Breach Charge',10,'An unstoppable charge that smashes through walls.'],
 ['Skyfall Aurora',13,'Rain shards of light over a whole block.'],
 ['Thousand Cuts',12,'Blink between six enemies, one cut each. Repairs your armor.'],
 ['Pulse Cascade',11,'Four shock waves, each one wider than the last.'],
 ['Fortress Mode',17,'Six seconds untouchable. Every hit you take is thrown back.'],
 ['Absolute Zero',16,'Freeze everyone within 40 m solid for 5 s.'],
 ['Chain Storm',9,'Lightning jumps between up to eight enemies.'],
 ['Cyclone',14,'Send a tornado down the street.'],
 ['Gravity Well',14,'Open a dark star that drags enemies in, then collapses.'],
 ['Solar Overload',18,'Release the whole core in one nova. Stronger by day.'],
 ['Sonic Lance',10,'A wall of sound that stuns everything for 60 m ahead.'],
 ['Knockout',8,'One punch. That is all it takes.'],
 ['Meteor Strike',15,'Six burning meteors land around your reticle.'],
 ['Drone Wing',19,'Three falcon drones fight beside you for 12 s.'],
 ['Mirror Image',15,'Three decoys draw every attack, then explode.'],
 ['Still Time',20,'The world slows to a crawl for 5 s. You do not.'],
 ['Life Drain',14,'Tear energy out of five enemies and into your armor.'],
 ['Guardian Light',22,'Restore all armor and push every enemy away.'],
 ['Full Broadside',20,'Every weapon on the suit, fired at once.']
]

const ringGeo=new T.RingGeometry(.84,1,72),ballGeo=new T.SphereGeometry(1,32,20)
const tubeGeo=new T.CylinderGeometry(1,1,1,16,1,true).rotateX(Math.PI/2)
const bladeGeo=new T.ConeGeometry(.09,1.15,4).rotateX(Math.PI/2)
const iceGeo=new T.IcosahedronGeometry(1,0),rockGeo=new T.DodecahedronGeometry(1,0)
let dot
function softDot(){
 if(dot)return dot
 const c=document.createElement('canvas');c.width=c.height=64
 const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32)
 r.addColorStop(0,'#fff');r.addColorStop(.3,'#ffffffb0');r.addColorStop(1,'#fff0')
 g.fillStyle=r;g.fillRect(0,0,64,64)
 return dot=new T.CanvasTexture(c)
}
const glow=(color,opacity=.8)=>new T.MeshBasicMaterial({color,opacity,transparent:true,blending:T.AdditiveBlending,
 depthWrite:false,side:T.DoubleSide,toneMapped:false,fog:false})
// Bright at the silhouette, almost clear in the middle.
const rim=(color,strength=1,base=.06)=>new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
 uniforms:{ink:{value:new T.Color(color)},strength:{value:strength},base:{value:base}},
 vertexShader:'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
 fragmentShader:'uniform vec3 ink;uniform float strength,base;varying vec3 n,v;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.4);gl_FragColor=vec4(ink*(f+base)*strength,1.);}'})

export function signaturePowers(o){
 const {scene,camera,hero,pos,vel,heading,eye,trace,fx,sound,actions,city,debris,breakAt,alarm,notify,gauge,pilot,kick}=o
 const incidents=actions.incidents,shown=[],jobs=[],shots=[]
 let suit=0,kit=null,cool=0,active=0,tempo=1,rail=null,ghosted=null,count=0
 const dmg=()=>kit.damage
 const world=()=>({invasion:o.invasion(),deck:o.deck(),syn:o.syndicate?.()})

 // ---- short-lived visuals ----
 function show(node,life,tick){
   scene.add(node);shown.push({node,life,age:0,tick});tick?.(0,0);return node
 }
 function dispose(node){
   scene.remove(node)
   node.traverse(x=>{if(x.material&&!x.userData.keep)x.material.dispose();if(x.userData.own)x.geometry.dispose()})
 }
 function mesh(geo,mat){const m=new T.Mesh(geo,mat);m.frustumCulled=false;m.renderOrder=6;return m}
 function ring(p,from,to,life,color,axis=up,opacity=.85){
   const m=mesh(ringGeo,glow(color,opacity))
   m.position.copy(p);m.quaternion.setFromUnitVectors(new V(0,0,1),axis)
   return show(m,life,t=>{m.scale.setScalar(from+(to-from)*(1-(1-t)**2.4));m.material.opacity=opacity*(1-t)**1.3})
 }
 function dome(r,life,color,where,grow=.12,strength=1.3){
   const m=mesh(ballGeo,rim(color,strength))
   return show(m,life,t=>{
     m.position.copy(typeof where==='function'?where():where)
     m.scale.setScalar(Math.max(.01,r*(grow?smooth(t,0,grow):1)))
     m.material.uniforms.strength.value=strength*(1-smooth(t,.75,1))
   })
 }
 function span(m,a,b,w){
   const d=b.clone().sub(a),l=Math.max(.01,d.length())
   m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(new V(0,0,1),d.multiplyScalar(1/l));m.scale.set(w,w,l)
 }
 function ray(a,b,w,life,color){
   const g=new T.Group(),core=mesh(tubeGeo,glow(0xffffff,.95)),shell=mesh(tubeGeo,glow(color,.55))
   g.add(core,shell);g.life=1
   return show(g,life,t=>{
     const A=typeof a==='function'?a():a,B=typeof b==='function'?b():b
     const k=(1-smooth(t,.55,1))*(1+.16*Math.sin(t*life*90))
     span(core,A,B,w*.36*k+.002);span(shell,A,B,w*k+.002)
   })
 }
 function lightning(a,b,color,life=.24){
   const n=8,last=a.clone(),d=b.clone().sub(a),size=Math.min(2.6,d.length()*.09)
   for(let i=1;i<=n;i++){
     const p=a.clone().addScaledVector(d,i/n)
     if(i<n)p.add(new V(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(size*2))
     ray(last.clone(),p.clone(),.085,life,color);last.copy(p)
   }
 }
 // CPU particles: born(i,p,v) seeds one, drift(p,v,dt,age) moves it.
 function cloud(n,size,life,color,born,drift,opacity=.9){
   const geo=new T.BufferGeometry(),a=new Float32Array(n*3),ps=[]
   for(let i=0;i<n;i++){const p=new V(),v=new V();born(i,p,v);ps.push([p,v]);p.toArray(a,i*3)}
   geo.setAttribute('position',new T.BufferAttribute(a,3))
   const m=new T.Points(geo,new T.PointsMaterial({color,size,map:softDot(),transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}))
   m.frustumCulled=false;m.userData.own=true;m.renderOrder=7
   return show(m,life,(t,dt)=>{
     for(let i=0;i<n;i++){const [p,v]=ps[i];if(drift)drift(p,v,dt,t,i);else p.addScaledVector(v,dt);p.toArray(a,i*3)}
     geo.attributes.position.needsUpdate=true;m.material.opacity=opacity*(1-smooth(t,.55,1))
   })
 }
 const sphere=(r=1)=>new V().randomDirection().multiplyScalar(r)
 // A frozen copy of the current pose, drawn as light.
 function hologram(color,strength=1.5,base=.16){
   hero.root.updateWorldMatrix(true,true)
   const g=new T.Group(),mat=rim(color,strength,base),inv=hero.root.matrixWorld.clone().invert()
   mat.side=T.FrontSide
   hero.root.traverseVisible(x=>{
     if(!x.isMesh||x.isInstancedMesh||x.isSkinnedMesh||Array.isArray(x.material)||x.material.blending===T.AdditiveBlending)return
     const m=mesh(x.geometry,mat);m.matrixAutoUpdate=false;m.matrix.multiplyMatrices(inv,x.matrixWorld);g.add(m)
   })
   g.position.copy(hero.root.position);g.quaternion.copy(hero.root.quaternion);g.mat=mat
   return g
 }
 function ghost(on){
   if(!on){
     if(ghosted){for(const [m,old] of ghosted.list)m.material=old;ghosted.mat.dispose();ghosted=null}
     return
   }
   ghost(false)
   const mat=rim(kit.color,.5,.03),list=[]
   mat.side=T.FrontSide
   hero.root.traverse(x=>{if(x.isMesh&&!x.isInstancedMesh&&!Array.isArray(x.material)&&x.material.blending!==T.AdditiveBlending){list.push([x,x.material]);x.material=mat}})
   ghosted={mat,list}
 }

 // ---- time ----
 const after=(t,run)=>jobs.push({at:t,age:0,run})
 // Runs step(age,dt) every tick; end() fires once.
 const during=(life,step,end)=>jobs.push({life,age:0,step,end})
 const every=(gap,run)=>{let left=0;return (age,dt)=>{left-=dt;while(left<=0){left+=gap;run(age)}}}

 // ---- enemies in every mode, behind one interface ----
 function foes(center,r=60){
   const list=incidents.near(center,r).map(e=>({
     get p(){return incidents.center(e)},get alive(){return e.hp>0&&e.used},key:e,size:e.boss?1.7:1,
     hit:(n,d,type='shock')=>incidents.damage(e,n*dmg(),d??incidents.center(e).sub(center),type),
     hold:(s,solid)=>incidents.hold(e,s,solid),shove:(v,steer)=>incidents.shove(e,v,steer)
   }))
   const {invasion,deck}=world()
   if(invasion.active)for(const u of invasion.units)if(u.hp>0&&u.pos.distanceTo(center)<r+u.radius)list.push({
     get p(){return middle(u)},get alive(){return u.hp>0},key:u,size:u.kind==='capital'?12:2,
     hit:(n,d)=>invasion.damage(middle(u),clamp(n*dmg()*.09,1.5,14),d,{unit:u}),
     hold:s=>{u.hold=Math.max(u.hold||0,s)},shove:v=>{if(u.kind!=='capital')u.pos.addScaledVector(v,.12)}
   })
   if(deck?.active)for(const f of deck.stats().enemies){
     const p=new V().fromArray(f.aim)
     if(p.distanceTo(center)<r)list.push({get p(){return p.clone()},alive:true,key:p,size:1,hit:(n,d)=>deck.damage(p,1.2,d),hold(){},shove(){}})
   }
   const {syn}=world()
   if(syn)for(const u of syn.near(center,r))list.push({
     get p(){return syn.mid(u)},get alive(){return u.hp>0},key:u,size:Math.max(1,u.radius*.7),
     hit:(n,d)=>syn.wound(u,n*dmg()*1.15,d,syn.mid(u)),
     hold:s=>{if(!u.boss)u.hold=Math.max(u.hold,s)},shove:v=>{if(!u.boss)u.vel.addScaledVector(v,.5)}
   })
   return list.sort((a,b)=>a.p.distanceToSquared(center)-b.p.distanceToSquared(center))
 }
 const middle=u=>u.pos.clone().addScaledVector(up,u.ground?u.height*.5:0)
 const ahead=(list,dot,from=eye())=>list.filter(f=>f.p.sub(from).normalize().dot(heading)>dot)
 function blast(p,r,amount,type='shock',wreck=r*.45,dir=down){
   if(incidents.active)incidents.area(p,r,amount*dmg(),dir.clone(),type)
   if(wreck>0){
     // Close to the pilot, lift the blast so it breaks walls but leaves a street to stand on.
     const q=p.clone(),floor=groundAt(q,wreck+3)
     if(floor&&q.distanceTo(pos)<wreck+7)q.y=Math.max(q.y,floor.y+wreck*.86)
     if(breakAt(q,wreck,dir.clone()))debris.hit(p,up,Math.min(2,.5+wreck*.12),wreck>6)
   }
   const {invasion,deck,syn}=world()
   if(syn&&r>wreck)for(const u of syn.near(p,r))syn.wound(u,amount*dmg()*.9,dir.clone(),syn.mid(u))
   if(invasion.active&&r>wreck)invasion.damage(p,r*.7,dir.clone())
   if(deck?.active&&r>wreck)deck.damage(p,r*.7,dir.clone())
 }
 function aimPoint(range){
   const d=camera.getWorldDirection(new V()),h=trace(camera.position.clone().addScaledVector(d,1),d,range,0,true)
   const p=h?.point.clone()??camera.position.clone().addScaledVector(d,range)
   return {p,hit:h}
 }
 const groundAt=(p,l=400)=>trace(p.clone().addScaledVector(up,1),down,l,0,true)?.point.clone()
 // Prefer the enemy nearest to the reticle. Fall back to whatever it points at.
 function mark(range,cone=.8){
   const f=ahead(foes(eye(),range),cone).sort((a,b)=>score(b)-score(a))[0]
   return f?{p:f.p,foe:f}:{p:aimPoint(range).p,foe:null}
 }
 const score=f=>{const d=f.p.sub(eye()),l=d.length();return d.multiplyScalar(1/Math.max(.1,l)).dot(heading)-l*.002}
 const boom=(big=true)=>sound.impact(big)
 const palms=()=>hero.palms.map(x=>x.getWorldPosition(new V()))
 const chest=()=>eye().addScaledVector(heading,.35).addScaledVector(up,.18)
 function missile(from,v,target,point,amount,r,geo,color,speed=60){
   const m=mesh(geo,glow(color,.95));m.position.copy(from);scene.add(m)
   shots.push({m,v,target,point,amount,r,speed,age:0})
 }
 // Travel without passing through walls.
 function clear(from,dir,len){
   const h=trace(from,dir,len,.55,true)
   return h?Math.max(0,h.distance-1.2):len
 }

 const cast=[
 // 0 Firstborn
 ()=>{
   const burn=every(.11,()=>{
     for(const f of ahead(foes(eye(),36),.8))f.hit(17,heading.clone(),'flame')
   }),wreck=every(.34,()=>{
     const h=trace(eye(),heading,34,.4,true);if(h){breakAt(h.point,4.6,heading.clone(),true);fx.hit(h.point,h.normal??up,.9,true)}
   })
   sound.combat('charge')
   during(1.9,(t,dt)=>{burn(t,dt);wreck(t,dt);kick(.03,.05)})
   for(let i=0;i<9;i++)after(i*.2,()=>{
     sound.impact(false,'flame')
     const from=chest(),d=heading.clone()
     for(const [n,size,color] of [[70,2.3,0xff5a12],[34,1.2,0xffd27a]])cloud(n,size,.62,color,(k,p,v)=>{
       p.copy(from);v.copy(d).multiplyScalar(30+34*Math.random()).add(sphere(9.5*Math.random()))
     },(p,v,dt)=>{p.addScaledVector(v,dt);v.multiplyScalar(1-dt*1.2);v.y+=dt*6},.55)
   })
 },
 // 1 Redshift
 ()=>{
   const a=eye(),d=heading.clone(),len=clear(a,d,130),b=a.clone().addScaledVector(d,len)
   const line=foes(a.clone().addScaledVector(d,len*.5),len*.5+8)
   ray(a,b,.9,.7,kit.color);ring(a,1,13,.55,kit.color,d)
   for(let i=1;i<6;i++)ring(a.clone().addScaledVector(d,len*i/6),.5,5+i,.5,kit.color,d,.5)
   pos.addScaledVector(d,len);vel.copy(d).multiplyScalar(kit.boost);pilot.flying=true
   for(const f of line){
     const q=f.p.sub(a),along=clamp(q.dot(d),0,len)
     if(q.addScaledVector(d,-along).length()<5.5+f.size){f.hit(155,d,'ram');lightning(f.p.addScaledVector(up,2),f.p,kit.color)}
   }
   boom();kick(.24,.7)
 },
 // 2 Landslide
 ()=>{
   const c=groundAt(pos,70)
   if(!c){notify('Get closer to the ground',1.3);return false}
   if(pos.y-c.y>3)ray(eye(),c,1.1,.4,kit.color)
   actions.protect(.6);boom();kick(.36,.8)
   blast(c.clone().addScaledVector(up,.4),7,30,'slam',7)
   city.gust(c,34);alarm(c,70)
   for(let i=0;i<4;i++)after(i*.1,()=>ring(c.clone().addScaledVector(up,.25+i*.1),2,34-i*3,.85,i%2?0xffd9a0:kit.color))
   for(const f of foes(c,32))after(f.p.distanceTo(c)/46,()=>{
     if(!f.alive)return
     f.hit(95,up.clone(),'slam');f.shove(new V(0,13,0));fx.hit(f.p,up,.7)
   })
   for(let i=0;i<30;i++){
     const m=mesh(rockGeo,new T.MeshStandardMaterial({color:0x5b564f,roughness:.95})),a=Math.random()*TAU,r=3+Math.random()*22
     const v=new V(Math.cos(a)*3,10+Math.random()*9,Math.sin(a)*3),s=.2+Math.random()*.7,start=c.clone().add(new V(Math.cos(a)*r,-1,Math.sin(a)*r))
     after(r/46,()=>{m.position.copy(start);m.scale.setScalar(s);m.castShadow=true
       show(m,1.7,(t,dt)=>{m.position.addScaledVector(v,dt);v.y-=22*dt;m.rotation.x+=dt*4;m.rotation.z+=dt*3;m.scale.setScalar(s*(1-smooth(t,.8,1)))})})
   }
 },
 // 3 Nightjar
 ()=>{
   const list=foes(eye(),90),side=new V(Math.cos(pilot.yaw),0,-Math.sin(pilot.yaw)),aim=aimPoint(160).p
   sound.combat('cascade')
   for(let i=0;i<14;i++)after(i*.035,()=>{
     const s=i%2?1:-1,from=eye().addScaledVector(side,s*(.6+i*.06)).addScaledVector(up,.35)
     const v=side.clone().multiplyScalar(s*(12+i)).addScaledVector(up,7+i*.5).addScaledVector(heading,8)
     missile(from,v,list.length?list[i%list.length]:null,aim.clone().add(sphere(5)),46,1.7,bladeGeo,kit.color,74)
   })
 },
 // 4 Zenith
 ()=>{
   const {p}=mark(520,.94),c=groundAt(p)??p,sky=c.clone().addScaledVector(up,900)
   sound.combat('charge')
   for(let i=0;i<4;i++)after(i*.24,()=>ring(c.clone().addScaledVector(up,.3),16-i*3,3,.5,kit.color))
   ray(sky,c,.16,1,kit.color)
   after(.95,()=>{
     ray(sky,c,5.4,1.9,kit.color);boom();kick(.3,.75);alarm(c,80)
     blast(c.clone(),17,150,'shock',12);ring(c.clone().addScaledVector(up,.4),3,40,1,0xffffff)
     const tick=every(.2,()=>{blast(c.clone(),11,34,'chest',5);ring(c.clone().addScaledVector(up,.4),2,20,.5,kit.color);kick(.1,.1)})
     during(1.5,tick)
   })
 },
 // 5 Riptide
 ()=>{
   actions.protect(.8);sound.combat('field')
   const seeds=[]
   cloud(420,1.05,3.2,0x36c8ff,(i,p)=>{seeds[i]=[Math.random()*TAU,3+Math.random()*19,Math.random()*5];p.copy(eye())},(p,v,dt,t,i)=>{
     const s=seeds[i];s[0]+=dt*(26/s[1]+2.4);p.copy(pos).add(new V(Math.cos(s[0])*s[1],s[2]*(1.2-s[1]/22)+.2,Math.sin(s[0])*s[1]))
   })
   for(let i=0;i<8;i++)after(i*.36,()=>ring(pos.clone().addScaledVector(up,.35),22,3,.8,i%2?0xbdf5ff:0x159fe0))
   const hurt=every(.25,()=>{for(const f of foes(eye(),27))f.hit(12,up.clone(),'beam')})
   during(2.9,(t,dt)=>{
     hurt(t,dt)
     for(const f of foes(eye(),27)){
       const d=f.p.sub(eye());d.y=0;const l=d.length()||1;d.multiplyScalar(1/l)
       f.hold(.12);f.shove(new V(-d.z,0,d.x).multiplyScalar(17).addScaledVector(d,(6-l)*2.2).multiplyScalar(Math.min(1,dt*9)),true)
     }
   },()=>{
     const c=eye();boom();kick(.24,.5);ring(pos.clone().addScaledVector(up,.5),3,34,.9,0x7fe6ff)
     blast(c,27,85,'shock',5)
     cloud(240,1.5,.9,0x8eeaff,(i,p,v)=>{p.copy(c);v.copy(sphere(30));v.y=Math.abs(v.y)*.5},(p,v,dt)=>{p.addScaledVector(v,dt);v.y-=20*dt})
   })
 },
 // 6 Smokeglass
 ()=>{
   ghost(true);actions.cloak(8);incidents.lose(pos.clone(),8);sound.combat('unlink');dome(3.4,.6,kit.color,eye)
   cloud(90,1.7,1,0x9fb3c9,(i,p,v)=>{p.copy(eye()).add(sphere(.7));v.copy(sphere(5))},null,.35)
   const reveal=()=>{
     if(!ghosted)return
     ghost(false);actions.cloak(0);incidents.lose(null,0);incidents.empower(1);dome(3,.4,kit.color,eye);sound.combat('link')
   }
   incidents.empower(3,at=>{ring(at,.5,7,.4,0xffffff);boom(false);kick(.16,.3);after(.01,reveal)})
   during(8,()=>{if(!ghosted)return;if(Math.random()<.12)fx.flash(eye().add(sphere(.8)),kit.color,.3,.1)},reveal)
 },
 // 7 Skyrend
 ()=>{
   const {p,foe}=mark(120,.72),from=pos.clone(),end=p.clone().addScaledVector(up,foe?-.6:.4)
   const d=end.clone().sub(from),len=d.length();d.normalize()
   if(len<2)end.copy(from)
   else end.copy(from).addScaledVector(d,foe?Math.max(0,len-1):clear(eye(),d,len))
   actions.protect(1);sound.combat('lift');ray(eye(),end.clone().addScaledVector(up,1),.35,.5,kit.color)
   pilot.flying=true
   rail={from,to:end,age:0,life:clamp(len/210,.14,.55),arc:Math.min(9,len*.12),end:()=>{
     const c=eye();boom();kick(.26,.5);ring(c,1,16,.6,kit.color);ring(c,1,11,.5,0xffffff,heading.clone())
     if(foe?.alive)foe.hit(150,d,'ram')
     blast(c,10,90,'slam',5);vel.set(0,9,0)
     for(let i=0;i<3;i++){const s=new V(i-1,.8,0).applyAxisAngle(up,pilot.yaw);ray(c.clone().addScaledVector(s,3.4),c.clone().addScaledVector(s,-3.4),.16,.34,kit.color)}
   }}
 },
 // 8 Gatecrasher
 ()=>{
   const d=heading.clone();if(d.y<0&&pos.y<6)d.y=0;d.normalize()
   const hit=new Set();actions.protect(1.5);sound.combat('charge');pilot.flying=true
   const shell=mesh(ballGeo,rim(kit.color,1.8));show(shell,1,()=>{shell.position.copy(eye()).addScaledVector(d,1);shell.scale.set(2.1,2.1,2.1)})
   const smash=every(.07,()=>{
     const p=eye().addScaledVector(d,3)
     if(breakAt(p,6.4,d.clone()))debris.hit(p,d.clone().negate(),1.1)
     ring(p,1,5.5,.35,kit.color,d,.6);kick(.13,.08)
     for(const f of foes(p,6))if(!hit.has(f.key)){hit.add(f.key);f.hit(120,d,'ram');f.shove(d.clone().multiplyScalar(14));boom(false)}
   })
   during(.95,(t,dt)=>{vel.copy(d).multiplyScalar(88);smash(t,dt)},()=>{
     const p=eye().addScaledVector(d,3);vel.multiplyScalar(.12);boom();kick(.34,.7);fx.wave(p,16);ring(p,2,20,.7,0xffffff,d);blast(p,15,115,'slam',10,d)
   })
 },
 // 9 Borealis
 ()=>{
   const {p}=mark(260,.9),c=groundAt(p)??p;sound.combat('field');alarm(c,50)
   for(let i=0;i<3;i++){
     const geo=new T.PlaneGeometry(46,17,40,1),m=mesh(geo,glow([0x43ffb0,0x55b7ff,0xc27cff][i],.3)),a=geo.attributes.position,base=a.array.slice()
     m.userData.own=true;m.position.copy(c).add(new V(0,34+i*3,(i-1)*7));m.rotation.y=i*.7
     show(m,3.9,(t,dt)=>{for(let k=0;k<a.count;k++)a.array[k*3+2]=Math.sin(base[k*3]*.17+t*9+i*2)*4.5;a.needsUpdate=true;m.material.opacity=.34*smooth(t,0,.15)*(1-smooth(t,.75,1))})
   }
   for(let i=0;i<34;i++)after(.35+i*.085,()=>{
     const list=foes(c,20),a=Math.random()*TAU,r=Math.sqrt(Math.random())*18
     const q=i%3===0&&list.length?list[i%list.length].p:c.clone().add(new V(Math.cos(a)*r,0,Math.sin(a)*r))
     const color=[0x6bffc4,0x7ccbff,0xd19cff][i%3]
     ray(q.clone().addScaledVector(up,36),q,.2,.26,color);ring(q.clone().addScaledVector(up,.3),.4,4.4,.4,color)
     blast(q,4.4,40,'salvo',i%4?0:2.6);if(i%4===0)sound.impact(false,'salvo')
   })
 },
 // 10 Oathblade
 ()=>{
   const list=foes(eye(),48).slice(0,6),home=pos.clone();actions.heal(25)
   const slash=(p,a)=>{for(const k of [-1,1]){const d=new V(Math.cos(a),k*.8,Math.sin(a)).multiplyScalar(2.3);ray(p.clone().add(d),p.clone().sub(d),.09,.26,kit.color)}ring(p,.3,3.6,.3,0xffffff,heading.clone(),.6)}
   if(!list.length){
     const spin=every(.09,t=>{const a=t*21;slash(eye().add(new V(Math.cos(a)*3.4,0,Math.sin(a)*3.4)),a);sound.combat('cross')})
     during(.9,spin,()=>blast(eye().addScaledVector(heading,3),8,60,'shock',4));return
   }
   actions.protect(list.length*.17+.4)
   list.forEach((f,i)=>after(i*.17,()=>{
     if(!f.alive)return
     const p=f.p,d=p.clone().sub(eye());d.y=0;d.normalize()
     const g=hologram(kit.color,1.1,.05);show(g,.34,t=>{g.mat.uniforms.strength.value=1.1*(1-t)})
     const spot=p.clone().addScaledVector(d,-1.7).addScaledVector(up,-.95),way=spot.clone().sub(pos),l=way.length()
     if(l>.1)pos.addScaledVector(way.multiplyScalar(1/l),clear(eye(),way,l)<l-1.3?0:l)
     pilot.flying=true;vel.setScalar(0);f.hit(105,d,'cross');slash(p,i*1.3);sound.combat('cross');kick(.07,.12)
   }))
   after(list.length*.17+.06,()=>{pos.copy(home);vel.setScalar(0);ring(eye(),4,.4,.3,kit.color)})
 },
 // 11 Overpulse
 ()=>{for(let i=0;i<4;i++)after(i*.36,()=>{
   const c=eye(),r=11+i*6.5;fx.wave(c,r);ring(pos.clone().addScaledVector(up,.4),1,r,.6,kit.color);dome(r,.42,kit.color,c,.8,.9)
   blast(c,r,48,'shock',i===3?9:0);boom(i===3);kick(.12+i*.05,.25)
 })},
 // 12 Keepstone
 ()=>{
   let stored=0;sound.combat('field')
   const wall=dome(1.95,6,kit.color,eye,.05,.42)
   for(let i=0;i<6;i++){
     const m=mesh(new T.CylinderGeometry(.34,.34,.05,6).rotateX(Math.PI/2),glow(kit.color,.3));m.userData.own=true
     show(m,6,t=>{const a=i/6*TAU+t*9;m.position.copy(eye()).add(new V(Math.cos(a)*2.2,Math.sin(t*20+i)*.25,Math.sin(a)*2.2));m.lookAt(eye());m.material.opacity=.3*(1-smooth(t,.9,1))})
   }
   actions.protect(6,amount=>{
     stored=Math.min(160,stored+amount*3);sound.combat('parry');wall.material.uniforms.base.value=.8
     after(.12,()=>{wall.material.uniforms.base.value=.06})
     const f=foes(eye(),75)[0];if(f){ray(eye(),f.p,.2,.25,kit.color);f.hit(24+amount*3,null,'beam')}
   })
   after(6,()=>{const c=eye();ring(pos.clone().addScaledVector(up,.4),2,20,.7,kit.color);blast(c,18,45+stored,'shock',5);boom();kick(.2,.35)})
 },
 // 13 Coldsnap
 ()=>{
   const c=eye();dome(40,1.1,0x9fe8ff,c,.7,.9);ring(pos.clone().addScaledVector(up,.35),1,40,.9,0xd8f7ff);sound.combat('orb');boom();kick(.14,.5)
   cloud(420,.6,2.6,0xdff8ff,(i,p,v)=>{p.copy(c).add(sphere(5+Math.random()*30));v.copy(sphere(1.4));v.y-=1.2},null,.8)
   for(const f of foes(c,40)){
     f.hit(24,null,'shock');f.hold(5,true)
     const ice=mesh(iceGeo,rim(0xaeeeff,1.05,.22)),turn=Math.random()*3,s=f.size
     show(ice,5,t=>{ice.position.copy(f.p);ice.rotation.y=turn;ice.scale.set(1.05*s,1.55*s,1.05*s).multiplyScalar(f.alive?smooth(t,0,.03):1-Math.min(1,t*6));if(!f.alive)ice.visible=false})
     after(5,()=>{if(f.alive){fx.shatter(f.p,up);f.hit(30,null,'shock')}})
   }
 },
 // 14 Arcflash
 ()=>{
   let from=palms()[0],pool=foes(eye(),62),n=0;sound.combat('orb')
   if(!pool.length){
     const {p,hit}=aimPoint(90);lightning(from,p,kit.color,.4);lightning(palms()[1],p,kit.color,.4);if(hit)blast(p,6,60,'shock',5);boom();return
   }
   while(pool.length&&n<8){
     pool.sort((a,b)=>a.p.distanceToSquared(from)-b.p.distanceToSquared(from))
     const f=pool.shift(),a=from.clone();if(n&&f.p.distanceTo(a)>34)break
     after(n*.075,()=>{const p=f.p;for(let k=0;k<2;k++)lightning(a,p,k?0xffffff:kit.color,.3);if(f.alive){f.hit(92,p.clone().sub(a),'shock');f.hold(.9)}ring(p,.3,4,.3,kit.color);fx.flash(p,kit.color,2.4,.16);sound.impact(false);kick(.07,.16)})
     from=f.p;n++
   }
 },
 // 15 Tailwind
 ()=>{
   const d=heading.clone();d.y=0;d.normalize()
   const c=groundAt(eye().addScaledVector(d,9),260)??eye().addScaledVector(d,9);sound.combat('lift')
   const g=new T.Group();for(let i=0;i<13;i++){const m=mesh(ringGeo,glow(i%2?0xffffff:kit.color,.23));m.rotation.x=Math.PI/2;m.position.y=i*1.7;g.add(m)}
   show(g,5.2,t=>{g.position.copy(c);g.children.forEach((m,i)=>{const k=smooth(t,0,.08)*(1-smooth(t,.88,1));m.scale.setScalar((1.3+i*.52)*(1+.12*Math.sin(t*60+i))*k+.001);m.position.x=Math.sin(t*21+i*.5)*i*.13;m.position.z=Math.cos(t*19+i*.5)*i*.13})})
   const seeds=[];cloud(460,.9,5.2,0xd6eef5,(i,p)=>{seeds[i]=[Math.random()*TAU,Math.random()*22];p.copy(c)},(p,v,dt,t,i)=>{const s=seeds[i];s[0]+=dt*(13-s[1]*.3);s[1]=(s[1]+dt*7)%22;const r=1.2+s[1]*.33;p.set(c.x+Math.cos(s[0])*r,c.y+s[1],c.z+Math.sin(s[0])*r)},.5)
   const hurt=every(.3,()=>{for(const f of foes(c.clone().addScaledVector(up,4),12))f.hit(19,up.clone(),'beam');city.gust(c,13);breakAt(c.clone().addScaledVector(up,2),2.2,d.clone(),true);kick(.03,0)})
   during(5,(t,dt)=>{
     hurt(t,dt)
     // Lean toward the nearest enemy so the storm chases instead of drifting off.
     const prey=foes(c,45).find(f=>f.p.distanceTo(c)>5)
     if(prey){const q=prey.p.sub(c).setY(0).normalize();d.lerp(q,Math.min(1,dt*1.6)).setY(0).normalize()}
     const h=trace(c.clone().addScaledVector(up,2.5),d,13*dt+1.5,.6,true)
     if(h&&!h.ground&&h.normal)d.reflect(h.normal).setY(0).normalize()
     c.addScaledVector(d,13*dt);const y=groundAt(c.clone().addScaledVector(up,3),40);if(y)c.y+=(y.y-c.y)*Math.min(1,dt*6)
     for(const f of foes(c.clone().addScaledVector(up,4),14)){
       const q=f.p.sub(c),y=q.y;q.y=0;const l=q.length()||1;q.multiplyScalar(1/l)
       f.hold(.15);f.shove(new V(-q.z*15-q.x*(l-3)*3,y<8?17:-2,q.x*15-q.z*(l-3)*3).multiplyScalar(Math.min(1,dt*7)),true)
     }
   },()=>{for(const f of foes(c.clone().addScaledVector(up,5),15))f.hit(60,sphere(),'throw')})
 },
 // 16 Midnight Toll
 ()=>{
   const m=mark(70,.8),c=m.p.clone().addScaledVector(up,m.foe?4:3);sound.combat('field')
   const core=mesh(ballGeo,new T.MeshBasicMaterial({color:0}));show(core,3.4,t=>{core.position.copy(c);core.scale.setScalar(1.7*smooth(t,0,.12)*(1-smooth(t,.95,1))+.01)})
   dome(2.2,3.4,0xa86bff,c,.12,2.2)
   for(let i=0;i<3;i++){const r=mesh(ringGeo,glow([0xb47cff,0xff8ad8,0x7d8bff][i],.7));show(r,3.4,t=>{r.position.copy(c);r.rotation.set(1.2+i*.5,t*(9+i*3),i);r.scale.setScalar((3.2+i*.9)*smooth(t,0,.12)*(1-smooth(t,.94,1))+.01)})}
   cloud(300,.7,3.4,0xc49bff,(i,p)=>{p.copy(c).add(sphere(9+Math.random()*18))},(p,v,dt)=>{v.copy(c).sub(p);const l=v.length();if(l<1.4)p.copy(c).add(sphere(24));else p.addScaledVector(v.multiplyScalar(1/l),dt*(8+90/l))})
   const hurt=every(.3,()=>{for(const f of foes(c,34))f.hit(9,null,'beam')})
   during(3.3,(t,dt)=>{hurt(t,dt);for(const f of foes(c,34)){const d=c.clone().sub(f.p),l=d.length();f.hold(.12);f.shove(d.multiplyScalar(1/(l||1)).multiplyScalar(Math.min(26,l*5)).multiplyScalar(Math.min(1,dt*10)),true)}},()=>{
     boom();kick(.3,.6);dome(15,.6,0xb98cff,c,.6,1.8);ring(c,1,26,.7,0xffffff);blast(c,14,145,'shock',10)
   })
 },
 // 17 Sunforge
 ()=>{
   sound.combat('charge');actions.protect(1.4)
   const sun=mesh(ballGeo,rim(0xffd36b,1.6,.35));show(sun,1,t=>{sun.position.copy(eye());sun.scale.setScalar(.15+1.05*t*t)})
   cloud(200,.6,1,0xffb03a,(i,p)=>{p.copy(eye()).add(sphere(7+Math.random()*7))},(p,v,dt)=>p.lerp(eye(),Math.min(1,dt*4)))
   after(1,()=>{
     const c=eye(),k=pilot.dusk?1:1.3;pilot.power=1;boom();kick(.4,1);dome(36,1,0xffb83d,c,.45,2.2);dome(20,.7,0xfff3c4,c,.4,2)
     ring(pos.clone().addScaledVector(up,.4),2,44,1.1,0xffcf66);blast(c,17,120*k,'shock',13);blast(c,36,95*k,'shock',0)
     cloud(380,1.6,1.3,0xff8a1f,(i,p,v)=>{p.copy(c);v.copy(sphere(18+Math.random()*30))},(p,v,dt)=>{p.addScaledVector(v,dt);v.multiplyScalar(1-dt*1.6)})
   })
 },
 // 18 Deepglide
 ()=>{
   const a=eye(),d=heading.clone();sound.combat('uppercut');boom();kick(.2,.25)
   for(let i=0;i<9;i++)after(i*.045,()=>ring(a.clone().addScaledVector(d,2+i*7),.6+i*.4,3+i*2.3,.5,i%2?0xffffff:kit.color,d,.7))
   for(const f of ahead(foes(a,62),.82))after(f.p.distanceTo(a)/150,()=>{if(f.alive){f.hit(64,d,'shock');f.shove(d.clone().multiplyScalar(9));f.hold(3);ring(f.p.addScaledVector(up,1.2),.9,.5,3,kit.color)}})
   const h=trace(a,d,62,.3,true);if(h)after(h.distance/150,()=>blast(h.point.clone(),7,20,'shock',5.5,d))
 },
 // 19 Haymaker
 ()=>{
   const d=heading.clone(),reach=24;sound.combat('charge')
   const fist=mesh(ballGeo,glow(kit.color,.7));show(fist,.34,t=>{fist.position.copy(palms()[1]);fist.scale.setScalar(.1+.24*t)})
   after(.34,()=>{
     const a=eye(),p=a.clone().addScaledVector(d,Math.min(9,trace(a,d,9,.4,true)?.distance??9));boom();sound.combat('uppercut');kick(.42,.9,.09)
     vel.addScaledVector(d,14);fx.wave(p,14)
     for(let i=0;i<5;i++)after(i*.03,()=>ring(a.clone().addScaledVector(d,2+i*4.5),.5,5+i*2.4,.5,i%2?0xffffff:kit.color,d))
     for(const f of ahead(foes(a,reach),.55)){f.hit(340,d,'ram');f.shove(d.clone().multiplyScalar(26).addScaledVector(up,6))}
     if(breakAt(p,12.5,d.clone()))debris.hit(p,d.clone().negate(),2,true)
   })
 },
 // 20 Starfall
 ()=>{
   const c=mark(300,.9).p,list=foes(c,22);sound.combat('charge');alarm(c,60)
   for(let i=0;i<6;i++)after(.1+i*.27,()=>{
     const a=i*2.4,q=(i<list.length&&list[i].alive?list[i].p:c.clone().add(new V(Math.cos(a)*(i?11:0),0,Math.sin(a)*(i?11:0)))),g=groundAt(q,60)??q
     const from=g.clone().add(new V(-46,120,30)),m=mesh(rockGeo,new T.MeshBasicMaterial({color:0xffa14a})),halo=mesh(ballGeo,rim(0xff5a1c,2.4,.5));halo.scale.setScalar(1.9);m.add(halo)
     ring(g.clone().addScaledVector(up,.35),9,2,.75,0xff7a2e)
     show(m,.75,t=>{m.position.lerpVectors(from,g,t*t);m.scale.setScalar(1.7);m.rotation.x=t*9;fx.flash(m.position.clone(),0xff7a22,4.5,.3)})
     after(.75,()=>{boom();kick(.22,.35);ring(g.clone().addScaledVector(up,.4),1,15,.6,0xffc06b);dome(8,.4,0xff7a2e,g,.5,1.6);blast(g,9.5,96,'slam',8)})
   })
 },
 // 21 Falconer
 ()=>{
   sound.combat('link')
   for(let i=0;i<3;i++){
     const g=new T.Group(),mat=new T.MeshStandardMaterial({color:0x2a3340,metalness:.8,roughness:.3}),body=new T.Mesh(bladeGeo,mat);body.scale.set(2.2,1.6,.9)
     g.add(body);for(const s of [-1,1]){const w=new T.Mesh(bladeGeo,mat);w.position.set(s*.42,0,-.1);w.rotation.set(0,s*2.2,0);w.scale.set(1,1,.8);g.add(w)}
     const jet=mesh(ballGeo,glow(kit.color,.9));jet.position.z=-.5;jet.scale.setScalar(.075);g.add(jet);g.position.copy(eye())
     let wait=.4+i*.17
     show(g,12,(t,dt)=>{
       const a=t*17+i*TAU/3,want=eye().add(new V(Math.cos(a)*3.1,1.3+.35*Math.sin(a*2),Math.sin(a)*3.1)),d=want.clone().sub(g.position)
       g.position.addScaledVector(d,Math.min(1,dt*7));if((wait-=dt)>0)return
       const f=foes(eye(),75).find(x=>!trace(g.position,x.p.sub(g.position).normalize(),Math.max(0,x.p.distanceTo(g.position)-1.2),.03))
       wait=f?.42:.2;if(!f)return
       const p=f.p;g.lookAt(p);ray(g.position.clone(),p,.1,.14,kit.color);f.hit(21,p.clone().sub(g.position),'pulse');fx.hit(p,up,.2);sound.shot(true,i%2,8)
     })
   }
 },
 // 22 Kaleido
 ()=>{
   sound.combat('unlink');const spots=[]
   for(let i=0;i<3;i++){
     const a=pilot.yaw+[-.95,-.33,.62][i],d=new V(-Math.sin(a),0,-Math.cos(a)),l=clear(eye(),d,8),p=pos.clone().addScaledVector(d,l)
     const g=hologram([0xff62c4,0x5fe8ff,0xffe45f][i]),from=pos.clone();spots.push(p)
     show(g,6,t=>{g.position.lerpVectors(from,p,smooth(t,0,.06));g.position.y+=Math.sin(t*20+i)*.08;g.mat.uniforms.strength.value=1.4+.4*Math.sin(t*90+i)})
     after(6,()=>{const c=p.clone().addScaledVector(up,1);boom(false);kick(.12,.25);dome(9,.5,[0xff62c4,0x5fe8ff,0xffe45f][i],c,.5,1.8);blast(c,11,115,'shock',4)})
   }
   incidents.lose(spots,6,true);actions.cloak(6)
 },
 // 23 Stillwater
 ()=>{
   tempo=.14;incidents.pace(.14);sound.combat('orb');dome(70,1.3,0xbfe9ff,eye().clone(),.7,.8)
   for(let i=0;i<5;i++)after(i,()=>{ring(eye(),1,14,.8,0xd6f1ff,up,.35);sound.latch?.(i)})
   cloud(260,.28,5,0xe6f8ff,(i,p,v)=>{p.copy(eye()).add(sphere(3+Math.random()*24));v.copy(sphere(.3))},null,.7)
   during(5,()=>{},()=>{tempo=1;incidents.pace(1);ring(eye(),16,1,.4,0xffffff);sound.combat('link')})
 },
 // 24 Bloodmoon
 ()=>{
   const list=foes(eye(),40).slice(0,5);if(!list.length){notify('No enemies within 40 m',1.3);return false}
   sound.combat('absorb')
   for(const f of list)ray(()=>f.alive?f.p:chest(),()=>chest(),.2,2.6,0xff2440)
   const sip=every(.2,()=>{let n=0;for(const f of list)if(f.alive&&f.p.distanceTo(eye())<55){f.hit(15,null,'beam');f.hold(.22);n++;ring(f.p,1.6,.2,.3,0xff3048,heading.clone(),.6)}actions.heal(n*1.7)})
   during(2.6,sip,()=>{dome(3,.5,0xff4058,eye);for(const f of list)if(f.alive)f.hit(45,null,'shock');boom(false)})
 },
 // 25 Second Dawn
 ()=>{
   actions.heal(100);actions.protect(2.6);pilot.power=1;sound.combat('field');boom(false);kick(.12,.8)
   const c=eye();ray(()=>pos.clone(),()=>pos.clone().addScaledVector(up,120),.34,1.6,0xffe9a8);dome(24,1,0xffe6a0,c,.6,1.4);dome(2.3,2.6,0xfff3cf,eye,.1,1)
   for(let i=0;i<3;i++)after(i*.12,()=>ring(pos.clone().addScaledVector(up,.4),1,26,.8,0xffe9a8))
   cloud(170,.7,2.3,0xfff0c0,(i,p,v)=>{p.copy(c).add(sphere(3));v.set(Math.random()-.5,2+Math.random()*4,Math.random()-.5)})
   for(const f of foes(c,26)){const d=f.p.sub(c).normalize();f.hit(42,d,'shock');f.shove(d.multiplyScalar(17).addScaledVector(up,4));f.hold(1.2)}
 },
 // 26 Ironclad Prime
 ()=>{
   const list=foes(eye(),110),side=new V(Math.cos(pilot.yaw),0,-Math.sin(pilot.yaw)),aim=aimPoint(220).p;actions.protect(.7);sound.combat('charge')
   for(let i=0;i<18;i++)after(.25+i*.07,()=>{
     const s=i%2?1:-1,from=eye().addScaledVector(side,s*.45).addScaledVector(up,.4),v=side.clone().multiplyScalar(s*(5+i%5*3)).addScaledVector(up,13).addScaledVector(heading,12)
     missile(from,v,list.length?list[i%list.length]:null,aim.clone().add(sphere(7)),58,4.6,bladeGeo,i%3?kit.color:0xffd07a,66);if(i%3===0)sound.combat('salvo')
   })
   after(.35,()=>{
     let end=aim;const track=()=>end
     ray(chest,track,.85,1.7,kit.color);for(const k of [0,1])ray(()=>palms()[k],track,.22,1.7,0xffd07a)
     const burn=every(.12,()=>{const h=actions.aimTrace(eye(),heading,240,.5,true);end=h?.point.clone()??eye().addScaledVector(heading,240)
       if(h?.enemy)incidents.damage(h.enemy,30*dmg(),heading.clone(),'chest',end);if(h)blast(end.clone(),4.5,20,'beam',4,heading);kick(.07,.08)})
     during(1.7,burn,()=>{const c=eye();boom();kick(.34,.6);fx.wave(c,24);ring(pos.clone().addScaledVector(up,.4),2,28,.8,kit.color);blast(c,24,95,'shock',7)})
   })
 }]

 function fire(){
   if(!kit||actions.dead||actions.holding)return false
   if(cool>0){notify(signatures[suit][0]+'   '+cool.toFixed(1)+' s',.8);return false}
   if(!actions.startAction('shock'))return false
   kit=pilot.kit
   if(cast[suit]()===false)return false
   count++;cool=signatures[suit][1];active=.6;notify(signatures[suit][0].toUpperCase(),1.5)
   return true
 }
 function flyShots(dt){
   for(let i=shots.length-1;i>=0;i--){
     const s=shots[i];if(!s)continue
     s.age+=dt
     const goal=s.target?.alive?s.target.p:s.point,to=goal.clone().sub(s.m.position),l=to.length()
     if(s.age>.22){s.v.lerp(to.multiplyScalar(s.speed/Math.max(.1,l)),Math.min(1,dt*(5+s.age*9)))}
     const step=s.v.length()*dt,dir=s.v.clone().normalize(),h=s.age>.22?trace(s.m.position,dir,step,.08,true):null
     s.m.position.addScaledVector(s.v,dt);s.m.quaternion.setFromUnitVectors(new V(0,0,1),dir)
     fx.flash(s.m.position.clone(),kit.color,.4,.13)
     if(s.age>.22&&(l<step+1.1||h)||s.age>4){
       const p=h&&l>step+1.1?h.point.clone():goal.clone()
       if(s.target?.alive&&l<step+1.1)s.target.hit(s.amount,dir,'salvo')
       else blast(p,s.r+1,s.amount*.6,'salvo',s.r)
       if(s.r>3&&incidents.active)incidents.area(p,s.r,s.amount*.4*dmg(),dir,'salvo')
       ring(p,.3,s.r+1.4,.3,kit.color);fx.hit(p,up,.5);sound.impact(false,'salvo');kick(.05,.05)
       scene.remove(s.m);s.m.material.dispose();shots.splice(i,1)
     }
   }
 }
 function update(dt){
   cool=Math.max(0,cool-dt);active=Math.max(0,active-dt)
   if(rail){
     rail.age+=dt;const t=Math.min(1,rail.age/rail.life)
     pos.lerpVectors(rail.from,rail.to,t*t*(3-2*t));pos.y+=Math.sin(Math.PI*t)*rail.arc*.3;vel.setScalar(0)
     if(t>=1){const end=rail.end;rail=null;end()}
   }
   for(const j of [...jobs]){
     if(!jobs.includes(j))continue
     j.age+=dt
     if(j.run){if(j.age>=j.at){jobs.splice(jobs.indexOf(j),1);j.run()}}
     else{j.step(j.age,dt);if(j.age>=j.life&&jobs.includes(j)){jobs.splice(jobs.indexOf(j),1);j.end?.()}}
   }
   flyShots(dt)
   for(let i=shown.length-1;i>=0;i--){
     const s=shown[i];if(!s)continue
     s.age+=dt
     if(s.age>=s.life){shown.splice(i,1);dispose(s.node)}else s.tick?.(s.age/s.life,dt)
   }
   gauge?.(cool,active>0||jobs.length>0)
 }
 function clearAll(fresh=true){
   jobs.length=0;rail=null;ghost(false)
   for(const s of shown)dispose(s.node)
   for(const s of shots){scene.remove(s.m);s.m.material.dispose()}
   shown.length=shots.length=0;tempo=1;active=0
   incidents.pace(1);incidents.lose(null,0);incidents.empower(1);actions.cloak(0);actions.protect(0)
   if(fresh)cool=0
   gauge?.(cool,false)
 }
 function select(n,k){clearAll();suit=n;kit=k}
 return {fire,update,clear:clearAll,select,get tempo(){return tempo},get cooldown(){return cool},
   stats:()=>({suit,name:signatures[suit][0],cool,count,jobs:jobs.length,shown:shown.length,shots:shots.length,cloaked:!!ghosted,tempo})}
}
