import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
// The Obsidian Syndicate's machines: drones, gunships, walkers, siege robots
// and Viktor Hale's own suit. All parts are procedural and share one material.
const V=T.Vector3,{sin,cos,PI,max,min,abs,hypot,random}=Math
const UP=new V(0,1,0),DOWN=new V(0,-1,0)
const BLACK=0x15161a,COAL=0x25272d,STEEL=0x4a4e57,RED=0x8e1416,GLOW='glow',HOT='hot'
const tone=c=>c===GLOW?[2.6,.22,.12]:c===HOT?[3.2,1.5,.7]:new T.Color(c).toArray()
function bake(list){
 return mergeGeometries(list.map(([g,c,x=0,y=0,z=0,rx=0,ry=0,rz=0])=>{
  g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv')
  g.applyMatrix4(new T.Matrix4().compose(new V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new V(1,1,1)))
  const n=g.attributes.position.count,rgb=tone(c),a=new Float32Array(n*3)
  for(let i=0;i<n;i++)a.set(rgb,i*3)
  g.setAttribute('color',new T.BufferAttribute(a,3));return g
 }))
}
const box=(w,h,d)=>new T.BoxGeometry(w,h,d)
// A tapered plate: top width/depth differ from the bottom.
const wedge=(w,h,d,tw=.6,td=.6)=>{const g=box(w,h,d),p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>0){p.setX(i,p.getX(i)*tw);p.setZ(i,p.getZ(i)*td)}g.computeVertexNormals();return g}
const tube=(a,b,h,n=10)=>new T.CylinderGeometry(a,b,h,n)
const ball=(r,d=1)=>new T.IcosahedronGeometry(r,d)

export const specs={
 drone:{hp:62,radius:1.35,mid:0,speed:36,name:'Drone',air:true,xp:1},
 gunship:{hp:430,radius:4.4,mid:0,speed:27,name:'Gunship',air:true,xp:3},
 mech:{hp:380,radius:2.1,mid:2.9,tall:5.2,speed:6.4,name:'Walker',xp:3},
 colossus:{hp:3000,radius:6.8,mid:22,tall:38,speed:5,name:'Siege robot',xp:12},
 hale:{hp:2600,radius:1.9,mid:1.9,speed:52,name:'Viktor Hale',air:true,xp:20}
}

export function syndicate(scene,o){
 const group=new T.Group();group.name='Obsidian Syndicate';scene.add(group)
 const mat=new T.MeshStandardMaterial({vertexColors:true,metalness:.66,roughness:.34})
 mat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vColor.rgb*smoothstep(1.,2.,max(vColor.r,vColor.g));')}
 mat.customProgramCacheKey=()=>'syndicate'
 const cache={}
 const shape=(k,make)=>cache[k]??=bake(make())
 const mesh=(k,make,parent,x=0,y=0,z=0)=>{const m=new T.Mesh(shape(k,make),mat);m.castShadow=true;m.position.set(x,y,z);parent.add(m);return m}

 function drone(root){
  mesh('drone',()=>[[wedge(1.1,.42,1.7,.55,.6),BLACK],[wedge(.8,.2,1.2,.7,.7),RED,0,.26,.1],[ball(.21),GLOW,0,-.02,-.86],[box(2.5,.09,.26),STEEL,0,.05,.1],
   [box(.1,.12,1),COAL,.32,-.3,-.35],[box(.1,.12,1),COAL,-.32,-.3,-.35],...[1,-1].flatMap(s=>[[new T.TorusGeometry(.5,.07,6,18),COAL,s*1.35,.08,.1,PI/2],[tube(.13,.13,.26),STEEL,s*1.35,.08,.1],[box(.06,.5,.5),RED,s*.42,.35,.7]])],root)
  return {rotors:[1,-1].map(s=>mesh('blade',()=>[[box(.9,.02,.08),HOT],[box(.08,.02,.9),STEEL]],root,s*1.35,.12,.1))}
 }
 function gunship(root){
  mesh('gunship',()=>[[wedge(2.2,1.9,7.4,.6,.8),BLACK],[wedge(1.7,1,2.4,.5,.6),COAL,0,1,-1.4],[box(1.25,.3,.1),GLOW,0,.72,-3.02,-.35],[box(8.4,.24,1.5),COAL,0,.35,.4],
   [box(1.7,.12,7.6),RED,0,-.98,0],[wedge(.7,1.2,5.4,.6,.8),BLACK,0,.35,6],[wedge(.2,2.1,1.5,.8,.5),RED,0,1.4,8.1],[box(3,.16,.8),STEEL,0,.55,8],
   ...[1,-1].flatMap(s=>[[tube(.42,.42,1.9,8),STEEL,s*2.5,-.2,.1,PI/2],[tube(.3,.3,.05,8),GLOW,s*2.5,-.2,-.88,PI/2],[box(.1,.2,2.2),HOT,s*1.02,-.2,1.2]])],root)
  const pods=[1,-1].map(s=>{const g=new T.Group();g.position.set(s*4.5,.4,.4);root.add(g)
   mesh('pod',()=>[[tube(1.42,1.3,.9,14),COAL],[tube(1.15,1.05,.95,14),BLACK],[tube(1.02,1.02,.05,14),GLOW,0,-.5]],g)
   return {g,rotor:mesh('fan',()=>[[box(2.2,.04,.2),STEEL],[box(.2,.04,2.2),STEEL]],g,0,.5,0)}})
  const gun=new T.Group();gun.position.set(0,-1.05,-2.2);root.add(gun)
  mesh('turret',()=>[[ball(.45),COAL],[tube(.09,.09,1.9,8),STEEL,.16,-.1,-1.1,PI/2],[tube(.09,.09,1.9,8),STEEL,-.16,-.1,-1.1,PI/2]],gun)
  return {pods,gun}
 }
 // One frame for every walking machine. `big` adds the siege robot's towers.
 function walker(root,k,big){
  root.scale.setScalar(k)
  const hips=new T.Group();hips.position.y=2.5;root.add(hips)
  const torso=new T.Group();torso.position.y=.35;hips.add(torso)
  mesh('hips',()=>[[wedge(1.3,.6,1,.8,.8),COAL],[box(.5,.7,1.1),BLACK]],hips)
  mesh(big?'torsoB':'torsoA',()=>[[wedge(1.5,1.7,1.3,1.38,1.1),BLACK,0,.95,0],[wedge(1.3,.9,.4,1.1,.8),RED,0,1.25,-.68],[ball(.3,2),GLOW,0,1.1,-.93],[new T.TorusGeometry(.37,.06,6,18),STEEL,0,1.1,-.9],
   [wedge(.6,.5,.7,.7,.7),COAL,0,2.05,-.2],[box(.48,.1,.08),GLOW,0,2.08,-.54],[box(1.1,1.1,.5),COAL,0,1.1,.85],
   ...(big?[1,-1].flatMap(s=>[[wedge(.7,1.7,.7,.4,.5),BLACK,s*.75,2.4,.7,.2],[box(.1,1.1,.1),GLOW,s*.75,2.4,.32,.2],[box(.09,.6,.05),HOT,s*.42,.45,-.74]]):[[tube(.05,.05,1.2,6),STEEL,.5,2.4,.6]])],torso)
  const arms=[1,-1].map(s=>{const g=new T.Group();g.position.set(s*1.25,1.45,0);torso.add(g)
   mesh('arm'+s,()=>[[wedge(.9,.75,1.05,.7,.8),RED,s*.12,.1,0],[tube(.2,.24,.9,8),STEEL,s*.1,-.55,0],[wedge(.55,.6,1.9,.9,.9),BLACK,s*.12,-1.1,-.5],[tube(.17,.2,.8,8),COAL,s*.12,-1.08,-1.7,PI/2],[tube(.12,.12,.06,8),GLOW,s*.12,-1.08,-2.1,PI/2]],g);return g})
  const legs=[1,-1].map(s=>{const g=new T.Group();g.position.set(s*.62,0,0);hips.add(g)
   mesh('thigh',()=>[[wedge(.55,1.35,.7,1.15,1.1),COAL,0,-.6,-.1],[box(.6,.5,.12),RED,0,-.45,-.5]],g)
   const knee=new T.Group();knee.position.set(0,-1.2,-.15);g.add(knee)
   mesh('shin',()=>[[ball(.3),STEEL],[wedge(.75,1.25,.8,.7,.7),BLACK,0,-.62,.05],[box(.95,.22,1.4),COAL,0,-1.2,-.15],[box(.08,.6,.05),GLOW,0,-.55,-.34]],knee);return {g,knee}})
  return {hips,torso,arms,legs}
 }
 function hale(root){
  const body=new T.Group();body.position.y=1.9;root.add(body);root.scale.setScalar(1.12)
  mesh('haleBody',()=>[[wedge(.62,.9,.42,1.7,1.25),BLACK,0,.2,0],[wedge(.95,.46,.18,.9,.7),RED,0,.42,-.27],[new T.OctahedronGeometry(.13),HOT,0,.38,-.4],[wedge(.55,.34,.36,1.1,1.1),COAL,0,-.42,0],
   [wedge(.3,.4,.36,.75,.8),BLACK,0,.92,-.02],[box(.24,.045,.03),GLOW,0,.93,-.19],[wedge(.07,.42,.3,.2,.2),RED,0,1.2,.05,.25],
   ...[1,-1].flatMap(s=>[[wedge(.5,.34,.52,.6,.7),RED,s*.62,.62,0,0,0,-s*.25],[box(.05,1.5,.32),BLACK,s*.36,.3,.5,.45,s*.4,-s*.35],[box(.03,1.2,.05),GLOW,s*.4,.3,.38,.45,s*.4,-s*.35]])],body)
  const arms=[1,-1].map(s=>{const g=new T.Group();g.position.set(s*.68,.55,0);body.add(g)
   mesh('haleArm',()=>[[tube(.13,.11,.55,8),COAL,0,-.32,0],[wedge(.26,.62,.3,1.3,1.2),BLACK,0,-.85,-.02],[box(.28,.3,.05),RED,0,-.82,-.18],[ball(.09),HOT,0,-1.2,0]],g);return g})
  const legs=[1,-1].map(s=>{const g=new T.Group();g.position.set(s*.22,-.55,0);body.add(g)
   mesh('haleLeg',()=>[[wedge(.26,.62,.32,1.2,1.15),COAL,0,-.32,0],[wedge(.3,.72,.34,.8,.8),BLACK,0,-.98,.02],[box(.18,.4,.05),RED,0,-.92,-.17],[tube(.09,.13,.08,8),HOT,0,-1.38,.03]],g);return g})
  return {body,arms,legs}
 }
 const build={drone,gunship,hale,mech:r=>walker(r,1,false),colossus:r=>walker(r,7.2,true)}

 // ---- shots ----
 const boltGeo=new T.CapsuleGeometry(.09,1.5,3,6).rotateX(PI/2),boltMat=new T.MeshBasicMaterial({color:new T.Color(3,.5,.22),toneMapped:false})
 const mslGeo=bake([[tube(.11,.13,1.1,8),STEEL,0,0,0,PI/2],[new T.ConeGeometry(.11,.35,8),RED,0,0,-.7,-PI/2],[ball(.13),HOT,0,0,.62]])
 const rayMat=new T.MeshBasicMaterial({color:new T.Color(3,.35,.2),transparent:true,opacity:.85,toneMapped:false,depthWrite:false,blending:T.AdditiveBlending})
 const rayGeo=tube(1,1,1,10).rotateX(PI/2)
 const shots=[],units=[],pool={}
 let kills=0,difficulty=1,clock=0,objective=null,score=0,onKill=null,lastAlert=-9
 function getShot(kind){
  let s=shots.find(x=>!x.on&&x.kind===kind)
  if(!s){s={kind,mesh:new T.Mesh(kind==='bolt'?boltGeo:mslGeo,kind==='bolt'?boltMat:mat),d:new V()};group.add(s.mesh);shots.push(s)}
  s.on=s.mesh.visible=true;s.age=0;return s
 }
 const mid=u=>new V(u.pos.x,u.pos.y+u.spec.mid*1,u.pos.z)
 function goal(u,lead=0){
  const g=u.job==='objective'&&objective?objective.p.clone():o.eye()
  return lead?g.addScaledVector(o.vel,lead):g
 }
 function shoot(u,from,at,{speed=95,damage=6,spread=.02,size=1}={}){
  const s=getShot('bolt');s.mesh.scale.setScalar(size);s.p=s.mesh.position.copy(from)
  s.d.copy(at).sub(from);const len=max(1,s.d.length());s.d.divideScalar(len)
  s.d.x+=(random()-.5)*spread*2;s.d.y+=(random()-.5)*spread*2;s.d.z+=(random()-.5)*spread*2;s.d.normalize()
  s.speed=speed;s.damage=damage*difficulty;s.toObjective=u.job==='objective'&&!!objective
  // The world is static for the short life of a bolt: one trace covers it all.
  const h=o.trace(from.clone(),s.d.clone(),420,.05,true,true);s.reach=h?h.distance:420;s.n=h?.normal;s.travel=0
  s.mesh.lookAt(from.clone().sub(s.d).add(s.d.clone().multiplyScalar(2)));o.fx.flash(from,0xff4a22,.8*size,.07)
  if(clock-lastShot>.06&&from.distanceToSquared(o.pos)<220**2){lastShot=clock;o.sound.combat('hostile')}
 }
 let lastShot=0
 function missile(u,from,push){
  const s=getShot('missile');s.p=s.mesh.position.copy(from);s.d.copy(push).normalize();s.speed=24;s.damage=14*difficulty;s.reach=1e9;s.travel=0;s.life=7
  s.toObjective=u.job==='objective'&&!!objective
  if(!s.toObjective&&clock-lastAlert>3){lastAlert=clock;o.alert?.('missile')}
 }
 function end(s,p,boom){
  s.on=s.mesh.visible=false
  if(!boom)return
  if(s.kind==='missile'){o.fx.hit(p,s.n??UP,1.3);o.fx.flash(p,0xffa04a,3.4,.13);o.breakAt(p,4.2,s.d.clone(),true,'syndicate');o.sound.impact(false,'salvo')}
  else o.fx.hit(p,s.n??UP,.3)
 }
 function fly(dt){
  const eye=o.eye()
  for(const s of shots){
   if(!s.on)continue
   s.age+=dt
   if(s.kind==='missile'){
    s.speed=min(78,s.speed+52*dt)
    const to=(s.toObjective&&objective?objective.p.clone():eye.clone()).sub(s.p).normalize()
    if(s.age>.35)s.d.lerp(to,min(1,dt*(s.age>4.5?.4:2.3))).normalize()
    s.tick=(s.tick??0)-dt
    if(s.tick<=0){s.tick=.05;const h=o.trace(s.p.clone(),s.d.clone(),s.speed*.06+1,.1,true,true);s.reach=h?s.travel+h.distance:1e9;s.n=h?.normal;o.fx.flash(s.p.clone().addScaledVector(s.d,-1),0xff8a4a,.8,.16)}
    if(s.age>s.life){end(s,s.p.clone(),true);continue}
   }
   const len=s.speed*dt,to=(s.toObjective&&objective?objective.p:eye).clone().sub(s.p)
   const along=T.MathUtils.clamp(to.dot(s.d),0,len),miss=s.p.clone().addScaledVector(s.d,along).distanceTo(s.toObjective&&objective?objective.p:eye)
   if(miss<(s.toObjective?objective.radius:s.kind==='missile'?1.7:1)&&s.travel+along<=s.reach){
    if(s.toObjective)objective.hit(s.damage);else if(o.hurt(s.damage,s.d.clone())>0)o.sound.impact()
    end(s,s.p.clone().addScaledVector(s.d,along),true);continue
   }
   s.travel+=len
   if(s.travel>=s.reach){end(s,s.p.clone().addScaledVector(s.d,len-(s.travel-s.reach)),s.reach<419);continue}
   s.p.addScaledVector(s.d,len);s.mesh.lookAt(s.p.clone().sub(s.d))
  }
 }

 function spawn(kind,p,opt={}){
  const spec=specs[kind]
  let u=(pool[kind]??=[]).find(x=>x.free)
  if(!u){const root=new T.Group();group.add(root);u={kind,spec,root,rig:build[kind](root),beam:null};pool[kind].push(u)}
  const hp=Math.round(spec.hp*(opt.health??1)*(kind==='hale'?1:.6+.4*difficulty))
  Object.assign(u,{free:false,pos:p.clone(),vel:new V(),hp,maxHP:hp,height:spec.tall??0,radius:spec.radius,ground:!spec.air,yaw:random()*6,pitch:0,roll:0,hold:0,age:0,
   job:opt.job??'pilot',gun:1.2+random()*2.5,rocket:4+random()*4,burst:0,gap:0,side:random()<.5?-1:1,range:0,dying:0,steer:0,lift:0,wind:0,phase:0,dash:0,laser:0,named:opt.name??spec.name,boss:opt.boss??(kind==='colossus'||kind==='hale'),stride:random()*6,step:0,scan:random()*.3,flash:0,avoid:0})
  u.root.visible=true;u.root.rotation.set(0,u.yaw,0);u.root.position.copy(p);units.push(u);return u
 }
 function clear(){for(const u of units){u.free=true;u.root.visible=false;if(u.beam)u.beam.visible=false}units.length=0;for(const s of shots)s.on=s.mesh.visible=false;kills=0;objective=null}
 function turn(u,want,rate,dt){const a=Math.atan2(sin(want-u.yaw),cos(want-u.yaw));u.yaw+=T.MathUtils.clamp(a,-rate*dt,rate*dt);return a}
 const face=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z)
 function support(p){const h=o.trace(new V(p.x,p.y+7,p.z),DOWN,40,0,true,true);return h?h.point.y:o.ground(p.x,p.z)}
 const clearShot=(from,to)=>{const d=to.clone().sub(from),l=d.length();return !o.trace(from.clone(),d.divideScalar(l),max(.1,l-3),.1,true,true)}
 function laser(u,from,at,width){
  u.beam??=(()=>{const m=new T.Mesh(rayGeo,rayMat);m.frustumCulled=false;group.add(m);return m})()
  const len=from.distanceTo(at);u.beam.visible=true;u.beam.position.copy(from).lerp(at,.5);u.beam.scale.set(width,width,len);u.beam.lookAt(at)
 }

 function flyer(u,dt,hard){
  const g=goal(u),to=g.clone().sub(u.pos),d=to.length(),flat=hypot(to.x,to.z)||1
  const drone=u.kind==='drone',boss=u.kind==='hale'
  const want=drone?34:boss?26:78,far=d>want*3.4
  const speed=u.spec.speed*(far?1.9:1)*(1+.12*(difficulty-1))
  const goalV=new V()
  if(far)goalV.copy(to).normalize().multiplyScalar(min(speed*1.5,max(speed,d*.6)))
  else{
   goalV.set(-to.z/flat*u.side,0,to.x/flat*u.side).multiplyScalar(speed*(drone?.26+.3*min(1.2,difficulty):.62))
   goalV.addScaledVector(to,(d-want)/d*.9);goalV.y+=sin(u.age*(drone?1.5:.7)+u.stride)*(drone?9:4)
  }
  const height=g.y+(drone?6+4*sin(u.stride):boss?3:16)
  goalV.y+=T.MathUtils.clamp((height-u.pos.y)*.8,-speed,speed)
  if((u.scan-=dt)<=0){
   u.scan=.22+random()*.1
   const v=u.vel.clone(),l=v.length()
   const h=l>3&&o.trace(u.pos.clone(),v.divideScalar(l),l*.9+u.radius*2,u.radius*.6,true,true)
   if(h){u.avoid=.7;u.away=h.normal.clone();if(random()<.4)u.side*=-1}
   u.floor=o.ground(u.pos.x,u.pos.z)
  }
  if((u.avoid-=dt)>0)goalV.addScaledVector(u.away,speed*.8).y+=speed*.9
  const low=(u.floor??0)+(drone?5:boss?4:14);if(u.pos.y<low)goalV.y=max(goalV.y,(low-u.pos.y)*4)
  for(const w of units)if(w!==u&&w.spec.air&&w.hp>0){const q=u.pos.clone().sub(w.pos),l=q.length();if(l<u.radius+w.radius+4)goalV.addScaledVector(q,12/max(1,l))}
  if(u.dash>0){
   u.dash-=dt;goalV.copy(u.dashDir).multiplyScalar(118)
   if(u.pos.distanceTo(o.pos)<4.2&&!u.dashHit){u.dashHit=true;if(o.hurt(17*difficulty,u.dashDir.clone())>0){o.fx.wave(o.eye(),5);o.kick?.(.16)}}
  }
  u.vel.lerp(goalV,1-Math.exp(-dt*(u.dash>0?9:drone?2.6:1.7)))
  if(!hard)u.pos.addScaledVector(u.vel,dt)
  const off=turn(u,face(u.pos,g),drone?5:boss?6:1.7,dt)
  const side=u.vel.x*cos(u.yaw)-u.vel.z*sin(u.yaw),ahead=-(u.vel.x*sin(u.yaw)+u.vel.z*cos(u.yaw))
  u.roll=T.MathUtils.damp(u.roll,T.MathUtils.clamp(-side*.013,-.6,.6),4,dt);u.pitch=T.MathUtils.damp(u.pitch,T.MathUtils.clamp(-ahead*.012,-.5,.5),4,dt)
  if(hard||o.dead())return
  const facing=abs(off)<.5&&d<(drone?130:boss?160:230)
  if(boss){hunter(u,dt,d,g);return}
  if((u.gun-=dt)<=0&&facing){
   if(attackers()<3+difficulty*2&&clearShot(u.pos,g)){u.burst=drone?3:8;u.gap=0;u.gun=(drone?2.6:3.8)/min(1.8,difficulty)+random()*1.8}else u.gun=.5
  }
  if(u.burst>0&&(u.gap-=dt)<=0){
   u.burst--;u.gap=drone?.13:.085
   const from=mid(u).add(new V(-sin(u.yaw)*1.4,drone?-.2:-1.3,-cos(u.yaw)*1.4).multiplyScalar(drone?1:1.6))
   shoot(u,from,goal(u,d/110*.75),{speed:drone?92:125,damage:drone?5:4.5,spread:.022})
  }
  if(!drone&&(u.rocket-=dt)<=0&&facing){u.rocket=(8.5+random()*3)/min(1.6,difficulty);for(const s of [1,-1])missile(u,mid(u).add(new V(cos(u.yaw)*2.6*s,-.4,-sin(u.yaw)*2.6*s)),new V(-sin(u.yaw)+cos(u.yaw)*s*.5,.35,-cos(u.yaw)-sin(u.yaw)*s*.5))}
 }
 const attackers=()=>units.filter(u=>u.burst>0||u.wind>0).length
 // Viktor Hale: rush, beam and salvo. Each third of his armour adds pressure.
 function hunter(u,dt,d,g){
  const stage=u.hp>u.maxHP*.66?0:u.hp>u.maxHP*.33?1:2
  if(stage>u.phase){u.phase=stage;u.gun=1.2;o.alert?.('stage',stage);o.fx.wave(mid(u),16);for(let i=0;i<2+stage*2;i++)spawn('drone',u.pos.clone().add(new V((i%2?1:-1)*(9+i*3),8+i*2,-6)))}
  if(u.laser>0){
   u.laser-=dt;u.lead.lerp(g,1-Math.exp(-dt*2.2))
   const from=mid(u).addScaledVector(new V(-sin(u.yaw),0,-cos(u.yaw)),.9),dir=u.lead.clone().sub(from).normalize()
   const live=u.laser<1.25,h=o.trace(from.clone(),dir.clone(),260,.05,true,true),stop=h?.distance??260
   laser(u,from,from.clone().addScaledVector(dir,stop),live?.2+.05*sin(clock*50):.025)
   if(live){
    const t=g.clone().sub(from),along=t.dot(dir)
    if(along>0&&along<stop&&t.addScaledVector(dir,-along).length()<1.15)o.hurt(9*difficulty,dir)
    if(h&&(u.gap-=dt)<=0){u.gap=.14;o.breakAt(h.point,4.6,dir,true,'syndicate');o.fx.hit(h.point,h.normal,.9)}
   }
   if(u.laser<=0)u.beam.visible=false
   return
  }
  if(u.burst>0&&(u.gap-=dt)<=0){u.burst--;u.gap=.1;const s=u.burst%2?1:-1;shoot(u,mid(u).add(new V(cos(u.yaw)*.9*s,.2,-sin(u.yaw)*.9*s)),goal(u,d/130*.8),{speed:130,damage:6,spread:.018,size:1.3})}
  if((u.gun-=dt)>0||u.dash>0)return
  u.step++;u.gun=(2.9-.55*stage)+random()*.6
  const move=['burst','dash','salvo','burst','beam','dash'][u.step%6]
  if(move==='dash'&&d<120){u.dashDir=goal(u,.25).sub(mid(u)).normalize();u.dash=min(1.1,d/100+.25);u.dashHit=false;o.fx.flash(mid(u),0xff3a1a,3,.2);o.alert?.('dash')}
  else if(move==='salvo')for(let i=0;i<4+stage;i++)missile(u,mid(u),new V((i-2)*.5,1.1,random()-.5))
  else if(move==='beam'&&clearShot(mid(u),g)){u.laser=2.1;u.lead=g.clone();u.gun=3.6}
  else u.burst=9+stage*3
 }
 function stomper(u,dt,hard){
  const big=u.kind==='colossus',g=goal(u),d=hypot(g.x-u.pos.x,g.z-u.pos.z),want=big?46:27
  const off=turn(u,face(u.pos,g),big?.35:1.6,dt),go=hard||u.wind>0?0:d>want?1:d<want*.45?-.6:0
  const v=go*u.spec.speed*(big?1:1+.1*difficulty)*(abs(off)<.9?1:.2)
  u.speed=T.MathUtils.damp(u.speed??0,v,3,dt)
  const nx=u.pos.x-sin(u.yaw)*u.speed*dt,nz=u.pos.z-cos(u.yaw)*u.speed*dt
  if((u.scan-=dt)<=0){
   u.scan=big?.5:.16
   if(!big&&abs(u.speed)>.5){const s=Math.sign(u.speed),h=o.trace(new V(u.pos.x,u.pos.y+2.4,u.pos.z),new V(-sin(u.yaw)*s,0,-cos(u.yaw)*s),3.4,1,false,true);u.block=!!h}
   u.floor=support(u.pos);if(o.ground(nx,nz)<=-4.5&&!big)u.block=true
  }
  if(u.block&&!big){u.yaw+=u.side*dt*1.5;u.speed*=.8}
  else{u.pos.x=nx;u.pos.z=nz}
  const y=big?o.ground(u.pos.x,u.pos.z):u.floor??u.pos.y
  if(u.pos.y>y+.05){u.fall=(u.fall??0)+24*dt;u.pos.y=max(y,u.pos.y-u.fall*dt);if(u.pos.y===y){u.fall=0;o.fx.wave(u.pos.clone(),big?26:7);o.sound.impact(true);o.kick?.(big?.2:.06)}}else u.pos.y=y
  const before=Math.floor(u.stride/PI);u.stride+=abs(u.speed)*dt*(big?.21:1.25)
  if(big&&Math.floor(u.stride/PI)!==before){
   // Every step of the siege robot breaks the street and what it walks into.
   const s=before%2?1:-1,f=u.pos.clone().add(new V(cos(u.yaw)*4.5*s-sin(u.yaw)*6,1,-sin(u.yaw)*4.5*s-cos(u.yaw)*6))
   o.breakAt(f,7,DOWN.clone(),true,'syndicate');o.breakAt(f.clone().setY(17),13,new V(-sin(u.yaw),0,-cos(u.yaw)),true,'syndicate')
   o.fx.wave(f,18);o.sound.impact(true);const near=f.distanceTo(o.pos);o.kick?.(min(.2,7/max(20,near)));if(near<13)o.hurt(12*difficulty,UP)
  }
  if(hard||o.dead())return
  const away=mid(u).distanceTo(g)
  if(big){
   if(u.laser>0){
    u.laser-=dt;u.lead.lerp(g,1-Math.exp(-dt*1.25))
    const from=core(u),dir=u.lead.clone().sub(from).normalize(),live=u.laser<1.7,h=o.trace(from.clone(),dir.clone(),420,.1,true,true),stop=h?.distance??420
    laser(u,from,from.clone().addScaledVector(dir,stop),live?.75+.15*sin(clock*40):.06)
    if(live){const t=g.clone().sub(from),along=t.dot(dir);if(along>0&&along<stop+3&&t.addScaledVector(dir,-along).length()<1.7){if(u.job==='objective'&&objective)objective.hit(12*dt);else o.hurt(12*difficulty,dir)}
     if(h&&(u.gap-=dt)<=0){u.gap=.13;o.breakAt(h.point,8,dir,true,'syndicate');o.fx.hit(h.point,h.normal,1.4)}}
    if(u.laser<=0)u.beam.visible=false
   }else if((u.gun-=dt)<=0&&abs(off)<.8&&away<380){
    u.gun=6.5+random()*2;u.step++
    if(u.step%2)for(let i=0;i<6;i++)missile(u,core(u).add(new V((i-2.5)*1.8,13,0)),new V((i-2.5)*.3,1.2,-.2))
    else{u.laser=3.1;u.lead=g.clone();o.alert?.('beam')}
   }
   return
  }
  if(u.wind>0){
   u.wind-=dt;const from=muzzle(u);if((u.gap-=dt)<=0){u.gap=.09;o.fx.flash(from,0xff5a22,1+1.4*(1-u.wind/.75),.1)}
   if(u.wind<=0)for(const k of [0,1])shoot(u,muzzle(u,k),goal(u,away/150*.7),{speed:150,damage:9,spread:.01,size:1.9})
  }else if((u.gun-=dt)<=0&&abs(off)<.6&&away<170){if(clearShot(mid(u).setY(u.pos.y+3.6),g)&&attackers()<3+difficulty){u.wind=.75;u.gap=0}u.gun=3/min(1.8,difficulty)+random()*1.6}
  if(away<6.5&&(u.rocket-=dt)<=0){u.rocket=2.6;o.fx.wave(u.pos.clone(),8);o.sound.impact(true);o.hurt(11*difficulty,g.clone().sub(u.pos).normalize())}
 }
 const core=u=>{const k=7.2;return new V(u.pos.x-sin(u.yaw)*1.05*k,u.pos.y+3.95*k,u.pos.z-cos(u.yaw)*1.05*k)}
 const muzzle=(u,s=0)=>{const x=(s?-1:1)*1.37,z=-2.1;return new V(u.pos.x+x*cos(u.yaw)+z*sin(u.yaw),u.pos.y+3.2,u.pos.z-x*sin(u.yaw)+z*cos(u.yaw))}

 function animate(u,dt){
  const r=u.rig,a=u.age
  u.root.position.copy(u.pos);u.root.rotation.set(u.pitch,u.yaw,u.roll,'YXZ')
  if(u.kind==='drone')r.rotors.forEach((m,i)=>m.rotation.y+=dt*(i?-31:31))
  else if(u.kind==='gunship'){for(const p of r.pods){p.rotor.rotation.y+=dt*34;p.g.rotation.x=-u.pitch*.8}const g=goal(u).sub(u.pos);r.gun.rotation.set(T.MathUtils.clamp(Math.atan2(g.y,hypot(g.x,g.z)),-1.2,.3),0,0)}
  else if(u.kind==='hale'){
   const fast=min(1,u.vel.length()/60),aim=u.burst>0||u.laser>0?1:0
   r.body.rotation.x=-.9*fast*(u.dash>0?1.25:.7);u.pose=T.MathUtils.damp(u.pose??0,aim,9,dt)
   r.arms.forEach((g,i)=>g.rotation.set(1.5*u.pose-.5*fast+.06*sin(a*2),0,(i?-1:1)*(.22+.1*sin(a*1.7))))
   r.legs.forEach((g,i)=>g.rotation.set(-.12-.3*fast+.05*sin(a*2+i),0,(i?-1:1)*.08))
   if((u.puff=(u.puff??0)-dt)<=0){u.puff=.06;o.fx.flash(mid(u).add(new V(0,-1.9,0)),0xff3a18,.9,.1)}
  }else{
   const w=min(1,abs(u.speed??0)/(u.spec.speed*.6))
   r.legs.forEach(({g,knee},i)=>{const p=u.stride+i*PI;g.rotation.x=sin(p)*.5*w+.28;knee.rotation.x=-.42-max(0,cos(p))*.75*w})
   r.hips.position.y=2.42+.1*abs(cos(u.stride))*w
   r.torso.rotation.set(.02,sin(u.stride)*.06*w,0);const gy=goal(u).y-u.pos.y-u.spec.mid
   r.arms.forEach(g=>g.rotation.x=T.MathUtils.damp(g.rotation.x,T.MathUtils.clamp(gy/60,-.35,.8)+(u.wind>0?.08:0),6,dt))
  }
 }
 function die(u,d){
  u.hp=0;u.dying=.001;kills++;if(u.beam)u.beam.visible=false;u.spin=(random()-.5)*6;u.vel.multiplyScalar(.6).addScaledVector(d??UP,6)
  const c=mid(u);o.fx.flash(c,0xffb060,u.radius*3,.2);o.fx.hit(c,UP,min(3,1+u.radius*.35));o.debris?.hit(c,UP,min(2,.7+u.radius*.2));o.sound.impact(true)
  onKill?.(u)
 }
 function wreck(u,dt){
  u.dying+=dt
  if(u.spec.air){
   u.vel.y-=26*dt;u.pos.addScaledVector(u.vel,dt);u.roll+=u.spin*dt;u.pitch+=u.spin*.4*dt
   if((u.gap-=dt)<=0){u.gap=.07;o.fx.flash(u.pos.clone(),0xff7a30,u.radius*1.2,.2)}
   const floor=o.ground(u.pos.x,u.pos.z),h=o.trace(u.pos.clone().addScaledVector(u.vel,-dt),u.vel.clone().normalize(),u.vel.length()*dt+1,.2,true,true)
   if(h||u.pos.y<floor+.5||u.dying>7){o.fx.hit(u.pos.clone(),UP,2);o.fx.flash(u.pos.clone(),0xffa040,u.radius*3,.16);o.debris?.hit(u.pos.clone(),UP,1.2);if(h)o.breakAt(h.point,u.kind==='gunship'?8:3,u.vel.clone().normalize(),true,'syndicate');o.sound.impact(u.kind!=='drone');return true}
  }else{
   const k=min(1,u.dying/(u.boss?2.4:.9));u.pitch=1.5*k*k
   if(k>=1&&!u.fallen){u.fallen=true;const len=u.spec.tall;for(let i=1;i<=(u.boss?4:1);i++)o.breakAt(u.pos.clone().add(new V(sin(u.yaw)*len*i/(u.boss?4.4:2),2,cos(u.yaw)*len*i/(u.boss?4.4:2))),u.boss?11:3,DOWN.clone(),true,'syndicate');o.kick?.(u.boss?.26:.07);o.sound.impact(true);o.fx.wave(u.pos.clone(),u.boss?40:8)}
   if(u.dying>(u.boss?6:2.6))return true
  }
  return false
 }
 function update(dt){
  clock+=dt
  for(let i=units.length-1;i>=0;i--){
   const u=units[i];u.age+=dt
   if(u.dying){if(wreck(u,dt)){u.free=true;u.root.visible=false;units.splice(i,1);continue}u.root.position.copy(u.pos);u.root.rotation.set(u.pitch,u.yaw,u.roll,'YXZ');continue}
   const hard=u.hold>0;if(hard){u.hold-=dt;u.vel.multiplyScalar(Math.exp(-dt*5));u.burst=0;u.wind=0;if(u.laser>0){u.laser=0;u.beam.visible=false}}
   if(u.spec.air)flyer(u,dt,hard);else stomper(u,dt,hard)
   animate(u,dt)
  }
  fly(dt)
 }
 const alive=()=>units.filter(u=>u.hp>0)
 // Machines on legs are capsules, aircraft are spheres.
 function nearest(u,p){return u.height?new V(u.pos.x,T.MathUtils.clamp(p.y,u.pos.y+u.radius,u.pos.y+u.height-u.radius*.6),u.pos.z):mid(u)}
 function ray(origin,dir,limit,r=0){
  let hit=null
  for(const u of units){
   if(u.hp<=0)continue
   const centers=u.height?Array.from({length:u.boss?6:3},(_,i,n=u.boss?5:2)=>new V(u.pos.x,u.pos.y+u.radius*.6+(u.height-u.radius*1.2)*i/n,u.pos.z)):[mid(u)]
   for(const c of centers){
    const d=c.clone().sub(origin),a=d.dot(dir),R=u.radius*(u.height?.82:1)+r;if(a<0||a-R>limit)continue
    const q=R*R-(d.lengthSq()-a*a);if(q<0)continue
    const distance=max(0,a-Math.sqrt(q));if(distance>limit)continue
    limit=distance;const point=origin.clone().addScaledVector(dir,distance);hit={unit:u,machine:true,distance,point,normal:point.clone().sub(c).normalize()}
   }
  }
  return hit
 }
 function wound(u,amount,d,p){
  if(u.hp<=0||!(amount>0))return
  u.hp-=amount;score+=amount;if(p)o.fx.flash(p,0xffc070,.9+u.radius*.12,.08)
  if(!u.boss&&d)u.vel.addScaledVector(d,min(9,amount*.06))
  if(u.hp<=0)die(u,d)
 }
 function damage(p,r,d,contact=null,steady=false){
  let n=0
  for(const u of alive()){
   const gap=max(0,nearest(u,p).distanceTo(p)-u.radius);if(contact?.unit!==u&&gap>r)continue
   let amount=min(260,r*r*1.65)*(contact?.unit===u?1:max(.25,1-.75*gap/r))*(steady?.28:1)
   if(u.kind==='colossus'&&core(u).distanceTo(p)<5.5)amount*=2.4
   wound(u,amount,d,p);n++
  }
  return n
 }
 function target(p,dir,len,cone=.8){
  let best=null,score=1e9
  for(const u of alive()){const c=nearest(u,p),d=c.clone().sub(p),l=d.length();if(l>len+u.radius)continue;const a=d.dot(dir)/max(.01,l);if(a<cone)continue;const s=l*(1.6-a);if(s<score){score=s;best=c}}
  return best
 }
 // The machine closest to the sight line, if the line passes near enough.
 function aim(p,dir,len){
  let best=null,score=1
  for(const u of alive()){const c=nearest(u,p),d=c.clone().sub(p),l=d.length();if(l>len||l<1)continue;const off=Math.acos(T.MathUtils.clamp(d.dot(dir)/l,-1,1)),slack=.055+min(.12,u.radius*1.1/l);if(off/slack<score){score=off/slack;best=c}}
  return best
 }
 return {aim,spawn,clear,update,ray,damage,wound,target,units,alive,mid,core,
  near:(p,r)=>alive().filter(u=>nearest(u,p).distanceTo(p)<r+u.radius),
  protect(p,radius,hit){objective=p?{p:p.clone(),radius,hit}:null},
  set difficulty(n){difficulty=n},get difficulty(){return difficulty},set onKill(f){onKill=f},get kills(){return kills},
  get incoming(){return shots.some(s=>s.on&&s.kind==='missile'&&!s.toObjective)},get shots(){return shots.filter(s=>s.on).length}}
}
