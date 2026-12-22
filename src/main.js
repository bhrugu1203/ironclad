import {recovery as makeRecoveryMap} from './nyc/recovery.js'
import {LIMITS,inCore} from './nyc/map.js'
import {decodeMap,newYork} from './nyc/city.js'
import {radar} from './nyc/radar.js'
import {touch33} from './touch33.js'
import {carrier33} from './carrier33.js'
import {deck33} from './deck33.js'
import {invasion33} from './invasion33.js'
import {gamepad32} from './gamepad32.js'
import {makeOptions,readOptions} from './settings32.js'
import {arcs} from './arc31.js'
import {works} from './hydro30.js'
import {mountExpand,mountView} from './sl/controls.js'
import {makeManual} from './manual.js'
import * as T from 'three'
import {createHero} from './hero.js'
import {runway as deck,runwayIntact} from './runway.js'
import {createBuildings} from './buildings.js'
import {harbor} from './harbor.js'
import {createCity} from './city.js'
import {makeView} from './view.js'
import {makeCourse} from './course.js'
import {effects} from './effects.js'
import {equipment} from './modules22.js'
import {audio} from './sound.js'
import {terrain} from './terrain.js'
import {makePier} from './pier25.js'
import {makeRain} from './street.js'
import {aftermath} from './aftermath.js'

import {createStats} from './stats.js'
import {flightMoves} from './stunts.js'
import {maneuvers} from './aero.js'
import {assemblyDuration,latches} from './assembly.js'
import {prepare19} from './assets19.js'
import {hangar} from './hangar.js'
import {createCrowd} from './pedestrians.js'
const V=T.Vector3,clamp=T.MathUtils.clamp,by=id=>document.getElementById(id)
const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-dt*k))
const up=new V(0,1,0),down=new V(0,-1,0)
const SKY=12000
const canvas=by('game')
import {suits} from './suits.js'
import {pilotActions} from './pilot-actions.js'
import {signaturePowers,signatures} from './powers.js'
import {keyboard} from './controls.js'
import {makeCareer,price} from './career.js'
import {makePanels} from './panels.js'
import {makeMissions} from './missions.js'
import {syndicate} from './syndicate.js'
import {makeOra,tips} from './ora.js'
import {photoMode} from './photo.js'
import {frontier,DOCK} from './frontier.js'
import {where} from './nyc/radar.js'
by('tipLine').textContent=tips[Math.floor(Math.random()*tips.length)]
async function launch(){
 const model=readOptions()
 const [view,chart]=await Promise.all([makeView(canvas,model.video),decodeMap(),prepare19()])
 const {scene,camera}=view
 const city=createCity(scene),blocks=createBuildings(scene,city.lots),hero=createHero(scene)
 view.weather.city(city,blocks)
 const nyc=newYork(scene,chart);view.chart(nyc,LIMITS)
 const chartDial=radar(nyc,by('hud'))
 // Sustained straight boost climbs past Mach 1. The streets cap it.
 let rush=0,rushTime=0,sonic=false
 const port=harbor(scene)
 const works30=works(scene)
 const land=terrain(scene,city)
 scene.userData.ground=land.ground
 scene.userData.walks=city.walks
 // Build the ride meshes while road textures decode. Crossing the northern
 // district boundary during boost should only switch visibility.
 const rain=makeRain(scene,city)
 const pier=makePier(scene)
 view.primePark(pier)
 scene.userData.rain=await rain
 pier.paint(city)
 const fx=effects(scene,hero),sound=audio(),course=makeCourse(scene)
 sound.prepare()
 // Start the audio graph on a real gesture while the button is still down.
 // Direct keyboard/gamepad actions retain the normal init path.
 by('menu').addEventListener('pointerdown',()=>sound.init(),{once:true,passive:true})
 const debris=aftermath(scene,land,blocks,sound,city)
 // Falling towers shake the camera, scatter the crowd and flatten squads.
 Object.assign(nyc.wreck.events,{
   collapse(p,w,phase){
     scene.userData.onCollapse?.(p,w,phase)
     const d=Math.max(1,p.distanceTo(pos))
     shake=Math.max(shake,Math.min(.24,(phase==='release'?9:16)/d))
     if(phase!=='release'&&actions.incidents.active)actions.incidents.area(p,Math.min(38,10+w*.5),120,up,'slam')
   },
   impact(p,r){debris.hit(p,up,1.5);if(p.distanceToSquared(pos)<500**2)sound.impact(true);alarm(p,r+20)},
   tally(area,n){blocks.stats.area+=area;blocks.stats.collapses+=n}})
 const crowd=createCrowd(scene,city),aero=maneuvers(scene,sound),bay=hangar(scene,hero,suits)
 function alarm(p,r){pier.alarm(p,r);return crowd.alarm(p,r)}
 scene.userData.alarm=alarm
 let lighting=null
 function setLighting(value){
   lighting=value
   scene.userData.workshopSunset=value!==false
   const sunset=lighting??launchAssist
   view.sunset(sunset)
   const label=lighting==null?'Auto':sunset?'Sunset':'Day'
   by('lightMode').querySelector('span').textContent=label
   by('lightMode').setAttribute('aria-label','City light · '+label)
   by('lightMode').title='City light [N] · '+label+' · Auto selects sunset at the launch deck'
   by('lightMode').classList.toggle('evening',!!lighting)
   if(mode==='play')notify(sunset?'Sunset':'Daylight',1.14)
   if(mode==='pause')view.render(time,pos,0,0,vel)
 }
 let suitTime=-1,latchIndex=0
 function suitUp(){
   if(mode!=='home'||bay.isOverview)return
   sound.init()
   suitTime=0;latchIndex=0
 }
 function lockSuit(){
   suitTime=-1;hero.assembly.close()
 }
 let zoom=0,zoomTarget=0,displayYaw=2.76,grab=null,poseFlash=0
 const stepping=DEBUG&&location.hash==='#capture'
 const layout=keyboard()
 const keys=new Set(),pressed=(...k)=>k.some(c=>keys.has(c))
 const home=new V(0,78,324),pos=home.clone(),vel=new V()
 let mode='home',time=0,suit=0,yaw=0,pitch=-.066,turn=0,bank=0,flying=true,landed=false
 let lmb=false,rmb=false,boost=0,aim=0,fire=0,shotDelay=0,hand=0,shockCD=0,power=1,lockedOut=false
 let shake=0,glare=0,notice=0,hints=0,kit=suits[0],ramDelay=0,hitCount=0
 let since=0,frameCount=0,scale=1,shakeTime=0,lastfps=60
 let wingCarry=false
 let deckLoad=0,launchAssist=false,tracking=0,opening=0,launchChase=0,launchAge=5
 const launchTip='Hold W + Shift   /   Lean and launch',jumpTip='Take off with Space, then tap U'
 const padLaunch='Left stick ↑ + RB   /   Lean and launch',psLaunch=padLaunch.replace('RB','R1')
 const padJump='Take off with A, then LB + LT',psJump='Take off with ✕, then L1 + L2'
 const edge=frontier(scene,nyc);let submerged=false
 let missions,syn,skipUnits=false
 let touch,carrier,deckFight,invasion,encounterVisible=false
 const hintFor=(keys,ps,xbox)=>touch?.enabled?(keys===launchTip?'Push the stick fully forward to launch':'Tap Lift, then Moves'): document.body.dataset.input==='gamepad'?document.body.dataset.pad==='ps'?ps:xbox:keys
 let practiceStart=false,padOpen=true,nextPadCheck=0
 let brace=0,braceTimer=0,preload=0,lastGust=-20
 let winding=false,queuedShot=false,orbit=0,orbitHold=0,ramTargetCD=0
 let hoverView=0,camDist=5.3,offset=.8,wasBoost=false,diving=false
 let glideAge=2,glidePose=0,glideSide=1,glidePrep=0,rollPulse=false,scuff=0,rollView=0
 let landing=0,braking=0,lastSpeed=0,strafe=0,kneel=0,dropView=2,impactAge=2,flare=0,plantView=0
 let rupture=null,ruptureCD=0,stutter=0,sprint=0,gripTravel=0
 const heading=new V(),lateral=new V()
 const gear=equipment({scene,hero,pos,vel,eye,camera,trace,heading,notify,fx,sound,
   recharge:inc=>{power=Math.min(1,power+inc)}})
 const externalFight=()=>!!(missions?.fighting||deckFight?.active||invasion?.active&&!invasion.won)
 const actions=pilotActions({externalFight,externalRay:(...args)=>deckFight?.ray(...args),
  externalAim:(...args)=>syn.alive().length?syn.aim(...args):null,
  externalTarget:(...args)=>missions?.active?syn.target(...args):invasion?.target(...args),scene,camera,fx,land,trace,sound,notify,alarm:scene.userData.alarm,interceptHit:gear.intercept,
  city,hero,pos,vel,heading,lateral,eye,pressed,breakAt,debris,
  rebound:()=>flying&&!diving&&aero.spring(pos,vel,direction(yaw,0),true),
   kick:(amount,light,hold=0)=>{shake=Math.max(shake,amount);glare=Math.max(glare,light);stutter=Math.max(stutter,hold)},
  knocked:()=>{
   setText(document.querySelector('[data-key=KeyR]'),layout.label('KeyR'))
    missions.down()
    by('retry').firstElementChild.textContent=missions.active?'Retry mission':invasion.active?'Retry invasion':actions.incidents.active?'Retry patrol':'Retry encounter'
    document.body.classList.add('knocked');powers.clear(false);gear.clear();clearKeys()
    flying=false;landed=true;diving=false;vel.setScalar(0)
    if(document.pointerLockElement===canvas)document.exitPointerLock()
  }})
 const stats=createStats({pos,vel,city,actions,blocks,enabled:!stepping,click:()=>sound.click()})
 const acro=flightMoves(sound)
 let boostLift=0,flightAngle=0,roofTone=0
 function overview(on){
   if(mode!=='home')return
   if(on)lockSuit()
   if(on&&zoomTarget)inspect()
   document.body.classList.toggle('overview',on);bay.overview(on)
   gallery.setView(on?'list':'grid')
   by('gallery').title=on?'Back to menu [G]':'Hangar [G]'
   document.querySelector('.picker').setAttribute('aria-label',on?'Select armor':'Equipped armor')
   // G can follow a pause-menu click before the browser blurs its hidden
   // button. Keep Enter on the visible hangar controls in that same frame.
   if(on)by('gallery').focus({preventScroll:true})
   else if(document.activeElement?.matches('#next,#prev,#gallery'))document.activeElement.blur()
 }
 const shade=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{driveLight:{value:new T.Color()},ports:{value:new T.Vector4()}},
   vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 v;

     uniform vec3 driveLight;
     uniform vec4 ports;
     float pool(vec2 p){
       float a=dot(p,p);
       return exp(-34.*a)+.62*exp(-154.*a);
     }
     void main(){
       vec2 p=v-.5;
       float rim=1.-smoothstep(.14,.5,length(p));
       float beam=pool(p-ports.xy)+pool(p-ports.zw);
       vec3 wash=driveLight*beam;
       float light=clamp(dot(wash,vec3(.3,.55,.15)),0.,1.);
       gl_FragColor=vec4(vec3(.005,.01,.025)+wash,rim*light*.72);
     }`
 }))
 scene.add(shade);shade.rotation.x=-Math.PI*.5
 function contact(){
   const hit=trace(pos.clone().addScaledVector(up,.17),down,7.1,0,true)
   shade.visible=!!hit
   if(!hit)return
   shade.position.copy(hit.point).addScaledVector(hit.normal,.032)
   const d=Math.max(0,hit.distance-.17)
   // Project both ports onto the already traced contact surface. This
   // reacts to the actual boot spacing under preload and near the street.
   const fade=1-T.MathUtils.smoothstep(d,.32,4.6)
   const start=opening>0?T.MathUtils.smoothstep(opening,.72,.95):0
   const power=fade*(flying?.56+1.24*start:Math.min(.95,preload*8+.082*tracking*sprint*T.MathUtils.smoothstep(deck.spawnZ-pos.z,12,23)))
   const glow=shade.material.uniforms.driveLight.value,ports=shade.material.uniforms.ports.value
   shade.scale.set(1.37+d*.51+power*.77,1.14+d*.49+power*.86,1)
   shade.quaternion.setFromUnitVectors(new V(0,0,1),hit.normal)
   glow.setRGB(0,0,0)
   if(power>.001){
     glow.setHex(suit===0&&flying&&boost<.4&&opening<.8?0xffab45:kit.color)
     if(!suit)glow.lerp(new T.Color(0x20edff),Math.max(start,Math.min(1,preload*9)))
     glow.multiplyScalar(power)
     shade.updateWorldMatrix(true,false)
     for(let i=0;i<2;i++){
       const point=shade.worldToLocal(hero.feet[i].getWorldPosition(new V()))
       ports.setComponent(i*2,point.x);ports.setComponent(i*2+1,point.y)
     }
   }
   shade.visible=power>.001
 }
 const direction=(a,b)=>new V(-Math.sin(a)*Math.cos(b),Math.sin(b),-Math.cos(a)*Math.cos(b))
 function eye(){return pos.clone().addScaledVector(up,1.03)}
 function notify(text,seconds=2){by('status').textContent=text;notice=seconds}
 function setSuit(n,init=false){
   if(mode!=='home')return
   lockSuit()
   if(!init){sound.init();sound.click();poseFlash=1}
   suit=(n+suits.length)%suits.length;kit=suits[suit]
   powers.select(suit,kit)
   hero.setSuit(suit);bay.select(suit);fx.tint(suit?kit.color:null,kit);sound.suit(suit)
   if(by('boostStat')){
     by('boostStat').textContent=Math.round(kit.boost*3.6)
     by('forceStat').textContent=kit.damage.toFixed(2)
     by('timeStat').textContent=(1/kit.charge).toFixed(1)
   }
   lockLabel()
   by('suitName').textContent=by('suitHud').textContent=kit.title.toUpperCase()
   by('suitLabel').textContent=String(suit+1).padStart(2,'0')+' / '+suits.length
   by('spec').textContent=kit.spec+' · Power: '+signatures[suit][0]
   const [power,,effect]=signatures[suit]
   by('powerInfo').querySelector('dt').textContent=power
   by('powerInfo').querySelector('dd').textContent=effect
   by('signature').setAttribute('aria-label','Signature power · '+power)
   const detail=by('driveInfo')
   if(detail){
     detail.hidden=!kit.tip
     detail.querySelector('dt').textContent=kit.spec
     detail.querySelector('dd').textContent=kit.tip||''
   }
 }
 function lockLabel(){
   const el=by('suitLock');el.hidden=career.owns(suit);el.textContent=el.hidden?'':'Free flight only. License: '+price(suit).toLocaleString('en-US')+' credits'
 }
 function trace(o,d,max,r=0,terrain=false,body=false,skipInvasion=false){
   let hit=blocks.ray(o,d,max,r)
   hit=works30.ray(o,d,hit?.distance??max,r)??hit
   const road=city.ray?.(o,d,hit?.distance??max,r,body)
   if(road&&(!hit||road.distance<hit.distance))hit=road
   const tower=nyc.ray(o,d,hit?.distance??max,r)
   if(tower&&(!hit||tower.distance<hit.distance))hit=tower
   if(o.y>9000)hit=edge.ray(o,d,hit?.distance??max,r)??hit
   const vessel=port.ray(o,d,hit?.distance??max,r)
   if(vessel&&(!hit||vessel.distance<hit.distance))hit=vessel
   const ride=pier.ray(o,d,hit?.distance??max,r)
   if(ride&&(!hit||ride.distance<hit.distance))hit=ride
   const span=hit?.distance??max
   if(carrier&&o.y+r+span*Math.max(0,d.y)>=carrier.root.position.y-165)
     hit=carrier.ray(o,d,span,r)??hit
   hit=carrier?.rubbleRay?.(o,d,hit?.distance??max,r)??hit
   if(!skipInvasion&&invasion?.active)hit=invasion.ray(o,d,hit?.distance??max,r,body)??hit
   if(!body&&!skipInvasion&&!skipUnits&&missions?.active)hit=syn.ray(o,d,hit?.distance??max,r)??hit
   if(terrain&&d.y<-.0001){
     const wet=o.y<-5.05&&nyc.isWater(o.x,o.z)
     const end=Math.min(hit?.distance??max,((wet?-60:-10.2)+r-o.y)/d.y+.01)
     let start=Math.max(0,(r-o.y)/d.y)
     if(start<=end){
       const floorAt=t=>wet?edge.bed(o.x+d.x*t,o.z+d.z*t):land.ground(o.x+d.x*t,o.z+d.z*t)
       let at=start
       while(at<end&&o.y+d.y*at>floorAt(at)+r+.0001)at=Math.min(end,at+.45)
       if(o.y+d.y*at<=floorAt(at)+r+.0001){
         let lo=Math.max(start,at-.45)
         for(let i=0;i<9;i++){const b=(lo+at)*.5;if(o.y+d.y*b>floorAt(b)+r)lo=b;else at=b}
         hit={distance:at,point:o.clone().addScaledVector(d,at),normal:up.clone(),ground:true}
       }
     }
   }
   return hit
 }
 const projectiles=arcs(scene,actions.aimTrace,(hit,axis,scale)=>{
   const target=hit.point,n=hit.normal??up
   fx.wave(target,7);fx.hit(target,n,1.3);fx.flash(target,0xffac41,1.6,.105)
   actions.incidents.area(target,6,54*scale,axis,'pulse')
   if(breakAt(target,8.75*scale,axis))debris.hit(target,n,1.1)
   sound.impact(false,'salvo')
   shake=Math.max(shake,.062*Math.min(1,45/Math.max(1,pos.distanceTo(target))))
 })
 carrier=carrier33(scene,{notify,ground:land.ground,lots:city.lots,roof:(o,d,l)=>blocks.ray(o,d,l),
   collapse:(p,r,d,lot)=>{
     const n=blocks.damage(p,r,d,{id:lot.id},true)
     if(n){hitCount+=n;view.shadow();debris.hit(p,up,1.3)}
     return n
   },
   surface:(p,r,d)=>{
     const n=land.damage(p,r)+city.damage(p,r,d)
     if(n){hitCount+=n;view.shadow()}
     return n
   },
   impact:(p,r,d)=>{debris.hit(p,up,2);if(p.distanceToSquared(pos)<640**2)sound.impact(true)},
   spark:(p,s)=>fx.flash(p,0xff9638,s,.15)})
 deckFight=deck33(scene,carrier,{notify,dead:()=>actions.dead,
   hurt:(n,from,d)=>actions.hurt(n,d??pos.clone().sub(from).normalize()),
   sound:name=>sound.combat(name),spark:(p,c)=>fx.flash(p,c,1,.1)})
 invasion=invasion33(scene,{camera,notify,ground:land.ground,quality:()=>model.video.preset,
   phone:()=>touch?.enabled??false,
   block:(o,d,l,r)=>blocks.ray(o,d,l,r),
   support:(o,d,l)=>blocks.ray(o,d,l,0)??city.ray(o,d,l,0,true),
   impact:p=>{if(p.distanceToSquared(pos)<430**2)sound.impact(true)},
   wall:(o,d,l,r)=>trace(o,d,l,r,true,true,true),
   hurt:(n,d)=>actions.hurt(n,d),crater:(p,r,d)=>breakAt(p,r,d,true,'invasion'),
   touchdown:(p,d)=>{city.roadCut(p,5.6);city.damage(p,5.4,d);alarm(p,36)},
   boom:(p,n,s)=>debris.hit(p,n,s),cue:name=>sound.combat(name)})
 const powers=signaturePowers({scene,camera,hero,pos,vel,heading,eye,trace,fx,sound,actions,city,debris,breakAt,alarm,notify,
   invasion:()=>invasion,deck:()=>deckFight,
   gauge:(cool,on)=>{const el=by('signature');el.classList.toggle('hot',on);el.classList.toggle('ready',cool<=0);setText(el.lastElementChild,cool>0?cool.toFixed(1):layout.label('Signature'))},
   kick:(amount,light,hold=0)=>{shake=Math.max(shake,amount);glare=Math.max(glare,Math.min(.8,light));stutter=Math.max(stutter,hold)},
   pilot:{get yaw(){return yaw},get kit(){return kit},get dusk(){return view.dusk},set power(n){power=n;lockedOut=false},
     set flying(on){flying=on;if(on){landed=diving=false;launchAssist=false;preload=0}}}})
 function breakAt(p,r,d,continuous=false,source='',contact=null){
   alarm(p,27+r)
   const extra=(source==='carrier'?0:carrier.damage(p,r,d))+
     (source==='invasion'||!invasion.active?0:invasion.damage(p,r,d,contact))+
     (deckFight.active?deckFight.damage(p,r,d):0)+
     (source!=='syndicate'&&missions?.active?syn.damage(p,r,d,contact,continuous):0)
   const objects=works30.damage(p,r)+city.damage(p,r,d)+port.damage(p,r,d)+pier.damage(p,r)
   const surface=(objects>0&&r<8&&p.y>.08)?0:land.damage(p,r)
   const n=blocks.damage(p,r,d,null,continuous)+nyc.damage(p,r,d)+objects+surface
   if(n){hitCount+=n;view.shadow()}
   return n+extra
 }
 // Full boost is not passive: the armour goes through the wall. False means
 // the wall held, and the caller has to slide or stop.
 function ram(hit,v,speed){
   if(boost<=.5||!flying||diving||speed<=62||-v.dot(hit.normal)<=.35||!(hit.owner||hit.building)||power<=.06)return false
   const p=hit.point.clone()
   if(!breakAt(p,5.4,v.clone(),true))return false
   vel.multiplyScalar(.93);power=Math.max(0,power-.012)
   if(ramDelay<=0){
     debris.breach(p,v);fx.wave(p,6);sound.impact(true,'breach')
     shake=Math.max(shake,.15);glare=Math.max(glare,.22);ramDelay=.16
     if(actions.incidents.active)actions.incidents.area(p,8,60*kit.damage,v,'slam')
   }
   return true
 }
 function clearMotion(){
   powers.clear(false);acro.reset();boostLift=flightAngle=roofTone=0;rush=rushTime=0;sonic=false
   wingCarry=false;launchAssist=false;tracking=opening=0
   preload=brace=braceTimer=0;lastGust=-20;sprint=stutter=orbit=orbitHold=ramTargetCD=0;winding=queuedShot=false
   pos.copy(home);vel.set(0,0,0);yaw=0;pitch=-.066;turn=0;bank=0;boost=0
   flying=true;landed=false;diving=false
   deckLoad=0;launchChase=0;launchAge=5;scene.userData.sunAdapt=0
   aim=fire=glare=shake=ramDelay=0
   glideAge=2;glidePrep=glidePose=rollView=scuff=0;glideSide=1;rollPulse=false
   landing=braking=lastSpeed=strafe=kneel=flare=plantView=0;dropView=impactAge=2
   aero.reset();hoverView=0;wasBoost=false;fx.clear();notice=0;by('status').textContent=''
 }
 function reset(jump=true,patrol=actions.incidents.active,invade=invasion.active){
   if(invasion.active)invasion.reset()
   encounterVisible=false;document.body.classList.remove('encounter33')
   stats.flush()
   powers.clear();projectiles.clear();actions.reset();gear.clear(true);clearMotion()
   power=1;lockedOut=false;shotDelay=shockCD=ruptureCD=0;rupture=null
   if(jump){
     if(invade){
       actions.clear();course.clear();invasion.start()
       hints=0;pos.set(-35,153,262);yaw=.222;pitch=-.045;camDist=6;offset=.58
       heading.copy(direction(yaw,pitch));lateral.set(Math.cos(yaw),0,-Math.sin(yaw))
     }else if(course.active)course.start(pos)
     else if(patrol){streetStart();pitch=-.075;actions.start(yaw)}
     else startFreeFlight()
   }
   if(lighting==null&&view.dusk&&!launchAssist)view.sunset(false)
   stats.anchor();view.shadow()
 }
 function checkPad(){
   nextPadCheck=time+1
   padOpen=runwayIntact(blocks)
   return padOpen
 }
 function deckFloor(){
   if(!checkPad())return null
   const floor=blocks.ray(new V(deck.x,deck.top+2,deck.spawnZ),down,2.4)
   return floor&&!floor.moving&&floor.normal.y>=.85?floor.point:null
 }
 function startFreeFlight(){
   if(practiceStart)return streetStart()
   const floor=deckFloor()
   if(floor)return startOnDeck(floor)
   // Keep the player's destruction when restarting without Restore city.
   streetStart()
   notify('Launch deck damaged   /   Starting at street level',3.3)
 }
 // This shortcut moves the pilot, never the world. Keep the current suit,
 // patrol health, cooldowns, battery, gate progress and all damage intact.
 function recallTower(){
   if(actions.busy||rupture)return notify(actions.holding?'Release the vehicle first':'Finish your move first',1.2)
   const floor=deckFloor()
   if(!floor)return notify('Launch deck damaged   /   Pause and restore city to rebuild',3.3)
   stats.flush();clearKeys();gear.clear();clearMotion()
   startOnDeck(floor)
   stats.anchor()
   // Discontinuous travel must not score a gate crossed by the teleport.
   if(course.active)course.update(0,eye(),camera)
 }
 function startOnDeck(floor){
   deckLoad=0;launchAssist=true;tracking=1;hints=0;by('hints').style.opacity=0
   pos.copy(floor);pos.y+=.018
   vel.setScalar(0);yaw=0;pitch=.025;turn=bank=0
   flying=false;landed=true;camDist=3.21;offset=0
   heading.copy(direction(yaw,pitch));lateral.set(1,0,0)
   camera.fov=55;view.shadow()
   if(lighting==null&&!view.dusk)view.sunset(true)
   notify(hintFor(launchTip,psLaunch,padLaunch),3.4)
 }
 function streetStart(){
   launchAssist=false;tracking=opening=0
   pos.set(0,.021,320);yaw=-.575;pitch=.166;flying=false;landed=true
   heading.copy(direction(yaw,pitch));lateral.set(Math.cos(yaw),0,-Math.sin(yaw))
   camDist=4.26;offset=.82;view.shadow()
 }
 function clearKeys(){touch?.clear();layout.forget();layout.forget();deckLoad=0;gear.release(true);preload=0;keys.clear();lmb=rmb=winding=queuedShot=false}
 function requestLock(){
   if(stepping||touch?.enabled||document.body.dataset.input==='gamepad')return
   if(document.pointerLockElement!==canvas){
     try{canvas.requestPointerLock?.()?.catch?.(()=>{})}catch{}
   }
 }
 function play(route=false,renew=false,patrol=false,practice=false,invade=invasion.active){
   if(mode==='boot')return
   manual.hide()
   sound.init();sound.click()
   clearKeys()
   if(mode==='home'){
     lockSuit();overview(false);scene.add(hero.root);camera.clearViewOffset();camera.fov=61
     hero.setSuit(suit)
     document.body.classList.remove('inspecting')
     scene.userData.speedLines=0;by('flash').style.opacity=0
     hero.root.visible=true;grab=null
   }
   if(route||patrol||invade)practiceStart=false
   else if(mode==='home'||renew&&practice)practiceStart=practice
   if(mode==='home'||patrol)hints=12
   if(renew){carrier.reset();deckFight.reset();works30.reset();blocks.reset();nyc.reset();city.reset();port.reset();pier.reset();land.reset();debris.reset();crowd.reset();hitCount=0;padOpen=true;course.clear();reset(true,patrol||actions.incidents.active,invade)}
   if(route){actions.clear();reset(false);course.start(pos)}
   else if(patrol&&!actions.incidents.active){course.clear();streetStart();pitch=-.075;actions.start(yaw)}
   else if(mode==='home'&&!renew)startFreeFlight()
   if(mode==='home')setLighting(lighting)
   const arrived=mode==='home'
   mode='play';document.body.dataset.mode=mode;stats.anchor()
   if(arrived&&!stepping&&!route&&!patrol&&!renew&&!practice&&!career.flag('taught'))ora.teach(()=>career.flag('taught',true))
   if(document.activeElement instanceof HTMLElement)document.activeElement.blur()
   if(!actions.dead)requestLock()
 }
 function pause(){
   if(mode!=='play')return
   if(pier.riding)leaveRide()
   mode='pause';document.body.dataset.mode=mode;clearKeys();stats.flush()
   if(document.pointerLockElement===canvas)document.exitPointerLock()
   by('meridian').disabled=carrier.falling||carrier.wrecked||actions.dead
   by('meridian').querySelector('small').textContent=carrier.falling||carrier.wrecked?'Skyport down':'Visit the skyport'
   by('restart').querySelector('span').textContent=missions.active?'Restart mission':invasion.active?'Restart invasion':'Restore city'
   by('start').firstElementChild.textContent='Resume'
   by('start').querySelector('small').textContent='Continue playing'
   career.save()
   by('course').querySelector('small').textContent=missions.active?'Back to the open city':course.active?'Leave the course':'Race the clock'
   by('course').querySelector('span').textContent=missions.active?'Leave mission':course.active?'Free flight':'Gate run'
   sound.update(false,0,0,false)
 }
 function menu(){
   if(pier.riding)leaveRide()
   missions.stop();panels.close();career.save()
   clearKeys();course.clear();actions.clear();reset(false)
   mode='home';document.body.dataset.mode=mode
   manual.hide()
   by('start').firstElementChild.textContent='Free flight'
   by('start').querySelector('small').textContent='Explore the city'
   by('course').querySelector('small').textContent='Race the clock'
   by('course').querySelector('span').textContent='Gate run'
   scene.userData.speedLines=0;by('flash').style.opacity=0
   bay.scene.add(hero.root);hero.root.visible=true
   by('zoom').lastElementChild.textContent='Inspect suit'
   zoom=zoomTarget=0;displayYaw=2.76
   sound.update(false,0,0,false)
 }
 let panels=null
 const career=makeCareer({enabled:!stepping,stats,changed:()=>{panels?.refresh();if(mode==='home')lockLabel()},toast(title,note,kind){
   const el=document.createElement('div'),b=document.createElement('b'),s=document.createElement('span');b.textContent=title;s.textContent=note;el.append(b,s)
   by('toasts').append(el);setTimeout(()=>el.remove(),4700);if(kind&&mode==='play')sound.trick?.('clear')
 }})
 const ora=makeOra({el:by('ora'),label:c=>layout.label(c)})
 syn=syndicate(scene,{pos,vel,eye,fx,sound,debris,breakAt,ground:land.ground,
   trace:(o,d,l,r,t)=>trace(o,d,l,r,t,false,true),hurt:(n,d)=>actions.hurt(n,d),dead:()=>actions.dead,
   kick:n=>{shake=Math.max(shake,n)},
   alert:(what,n)=>{
     if(what==='stage')ora.say(n===1?'You scratched it. Send everything.':'Enough. No more glass between us.',{level:3,who:'VIKTOR HALE'})
     else ora.cue(what,{gap:what==='missile'?14:18,level:2})
   }})
 missions=makeMissions({scene,camera,pos,vel,eye,trace:(o,d,l,r,t)=>trace(o,d,l,r,t,false,true),ground:land.ground,breakAt,fx,sound,notify,actions,course,syn,ora,career,
   yaw:()=>yaw,suit:()=>suit,place,debrief:r=>{pause();sound.click();panels.result(r)}})
 function place({p,face,ground=false,dusk}){
   stats.flush();clearKeys();gear.clear();clearMotion()
   pos.fromArray(p);const d=new V(...face).sub(pos)
   yaw=Math.atan2(-d.x,-d.z);pitch=ground?.05:clamp(Math.atan2(d.y,Math.hypot(d.x,d.z)),-.35,.2);flying=!ground;landed=ground;camDist=5;offset=.8;power=1;lockedOut=false
   heading.copy(direction(yaw,pitch));lateral.set(Math.cos(yaw),0,-Math.sin(yaw))
   hints=0;stats.anchor();view.shadow()
   if(lighting==null&&dusk!==undefined)view.sunset(dusk)
 }
 // Scoring modes need a licensed suit. Every suit can be flown freely.
 function licensed(){
   if(stepping||career.owns(suit))return true
   if(mode!=='home')menu()
   panels.show('garage','suit');return false
 }
 function startMission(kind,id=0){
   if(kind===null)return retryMission()
   if(!licensed())return
   missions.stop(true);actions.clear();course.clear()
   play(false,true,false,false,false);missions.begin(kind,id)
 }
 function retryMission(){play(false,true,false,false,false);missions.retry()}
 function openPhoto(){
   if(mode!=='play'||actions.dead||pier.riding)return
   clearKeys();mode='photo';document.body.dataset.mode=mode;photo.open()
   if(document.pointerLockElement===canvas)document.exitPointerLock()
   sound.update(false,0,0,false)
 }
 const photo=photoMode({camera,canvas,anchor:pos,floor:(x,z)=>submerged?edge.bed(x,z):land.ground(x,z),render:()=>view.render(time,pos,0,0,vel),
   done(){mode='play';document.body.dataset.mode=mode;clearKeys();stats.anchor();requestLock()}})
 panels=makePanels({career,suit:()=>suit,launch:startMission,click:()=>sound.click(),
   before:()=>{if(mode==='play')pause();clearKeys()},menu,rotate:a=>{displayYaw+=a},
   resume:()=>{missions.stop();play(false,true,false,false,false)},
   repainted(quiet){if(quiet)return setSuitStats();hero.repaint();fx.tint(suit?kit.color:null,kit);setSuitStats()}})
 function setSuitStats(){by('boostStat').textContent=Math.round(kit.boost*3.6);by('forceStat').textContent=kit.damage.toFixed(2);by('timeStat').textContent=(1/kit.charge).toFixed(1);lockLabel()}
 panels.refresh()
 let wasRain=false,wasSnow=false,usedPower=false,wasHigh=false,wasDeep=false,placeName='',placeWait=8,gatesSeen=0
 // ORA watches the flight and comments on what changes.
 function chatter(dt){
   const speed=vel.length(),hp=actions.stats().hp,busy=missions.active||actions.incidents.active||invasion.active||!!actions.state.action&&actions.state.action!=='idle'
   ora.update(dt,{flying,speed,alt:pos.y,firing:lmb||rmb||queuedShot,power:usedPower,slam:diving,busy});usedPower=false
   career.update(dt,Math.max(0,-5-pos.y-.9))
   if(course.passed>gatesSeen){career.count('gates',course.passed-gatesSeen);gatesSeen=course.passed}
   if(actions.dead||ora.teaching)return
   const air=view.weather.state;if(air.rain>.6!==wasRain){wasRain=!wasRain;if(wasRain)ora.cue('rain',{gap:240})}
   if(air.snow>.6!==wasSnow){wasSnow=!wasSnow;if(wasSnow)ora.cue('snow',{gap:240})}
   if(hp<17)ora.cue('critical',{gap:18,level:3});else if(hp<34)ora.cue('hurt',{gap:40,level:2})
   if(lockedOut)ora.cue('empty',{gap:70});else if(power<.19&&boost>.4)ora.cue('boost',{gap:90})
   if(sonic)ora.cue('mach',{gap:120})
   if(pos.y>2000&&pos.y<6000&&!busy)ora.cue('high',{gap:400})
   if(pos.y>9000&&!wasHigh){wasHigh=true;ora.cue('orbit',{gap:60,level:2})}else if(pos.y<4000&&wasHigh){wasHigh=false;ora.cue('back',{gap:60})}
   const deep=submerged;if(deep!==wasDeep){wasDeep=deep;ora.cue(deep?'dive':'surface',{gap:45})}
   if((placeWait-=dt)<=0&&!busy){
     placeWait=3;const w=where(pos.x,pos.z,!!land.ground.isWater?.(pos.x,pos.z)),name=w.area||w.borough
     if(name&&name!==placeName){placeName=name;if(speed>12)ora.cue('place',{gap:75,level:0,arg:name})}
   }
 }
 {const fell=scene.userData.onCollapse;scene.userData.onCollapse=(p,w,phase)=>{fell?.(p,w,phase);if(phase==='release'&&mode==='play')ora.cue('wreck',{gap:35})}}
 const chartUI=makeRecoveryMap({scene,camera,pos,nyc,career,hud:by("hud"),pause,resume:()=>play(),layout,sound,ora})
 const manual=makeManual({mode:()=>mode,pause,play,click:()=>sound.click(),alive:()=>!actions.dead})
 const gallery=mountView(by('gallery').parentNode,{onChange:({view})=>{overview(view==='list');sound.click()}})
 const fullscreen=mountExpand(by('full').parentNode,{onChange:async({expanded})=>{
   try{
     if(expanded)await document.documentElement.requestFullscreen()
     else await document.exitFullscreen()
   }catch{syncFullscreen()}
 }})
 function syncFullscreen(){fullscreen.setExpanded(!!document.fullscreenElement)}
 document.addEventListener('fullscreenchange',syncFullscreen)
 syncFullscreen()
 function mute(){
   const enabled=sound.toggle()
   syncMute(enabled);options.saveMute(!enabled)
 }
 function syncMute(enabled){
   by('sound').setAttribute('aria-pressed',String(enabled))
   by('sound').title=enabled?'Mute sound [M]':'Enable sound [M]'
   by('waves').setAttribute('d',enabled?'M15 8q4 4 0 8m3-11q7 7 0 14':'M16 9l6 6m0-6-6 6')
 }
 by('start').onclick=()=>play()
 by('pier').onclick=()=>{if(mode==='home'){play();visitPier()}}
 function freeRoam(){return !actions.dead&&!course.active&&!actions.incidents.active&&!invasion.active&&!missions.active}
 function visitMeridian(){
   if(missions.active)return notify('Finish the mission first',1.6)
   if(carrier.falling||carrier.wrecked||actions.dead)return notify('Skyport down   /   Restore city',1.8)
   if(actions.busy||rupture)return notify('Finish your move first',1.2)
   stats.flush();clearKeys();gear.clear();clearMotion()
   const safe=carrier.deckAt(0,12)
   pos.copy(carrier.world(new V(0,safe?.035:12,12)))
   flying=!safe;landed=safe;pitch=-.08;camDist=5;offset=.55
   heading.copy(direction(yaw,pitch));lateral.set(1,0,0)
   hints=0;stats.anchor();view.shadow()
   if(lighting==null)view.sunset(false)
   if(course.active)course.update(0,eye(),camera)
 }
 by('meridian').onclick=()=>{play();visitMeridian()}
 by('invasion').onclick=()=>{if(licensed()){missions.stop();play(false,true,false,false,true)}}
 function visitPier(){
   if(!freeRoam())return notify('Coney Pier   /   Switch to Free flight',2.1)
   if(actions.busy||rupture)return notify('Finish your move first',1.2)
   stats.flush();clearKeys();gear.clear();clearMotion()
   pier.stop();pos.set(-208,4.15,-987);pitch=.034;camDist=5;offset=.41
   heading.copy(direction(yaw,pitch));lateral.set(1,0,0)
   hints=0;stats.anchor();view.shadow()
 }
 const prompt=by('ride'),rideChoice=by('rideChoice')
 function rideInfo(){
   const pick=!pier.riding&&freeRoam()&&pier.offer(pos)
   const label=pier.riding?pier.name+'   /   Exit ride':pick?'Ride '+pier.title(pick):''
   rideChoice.hidden=!pick||!pier.atGate(pos)
   prompt.hidden=!label
   if(label&&prompt.lastElementChild.textContent!==label)prompt.lastElementChild.textContent=label
 }
 function board(){
   if(!freeRoam()||actions.busy||rupture||!pier.start(pier.offer(pos)))return
   stats.flush();clearKeys();gear.clear();clearMotion();stats.anchor()
   pier.seat(0,camera);pos.copy(camera.position);stats.anchor()
   hero.root.visible=shade.visible=false
   document.body.classList.add('riding')
   by('flash').style.opacity=0;scene.userData.speedLines=0
   rideInfo();sound.click();view.shadow()
 }
 function leaveRide(){
   const [x,z]=pier.gate(pier.riding)
   pier.stop();clearKeys();clearMotion()
   camera.up.copy(up);camera.fov=61
   hero.root.visible=true;document.body.classList.remove('riding')
   pos.set(x,2.4,z)
   heading.copy(direction(yaw,pitch));lateral.set(1,0,0)
   camDist=4;offset=.48;pitch=.1
   rideInfo();stats.anchor();sound.click();view.shadow()
 }
 by('patrol').onclick=()=>{if(licensed()){missions.stop();play(false,false,true)}}
 by('retry').onclick=()=>missions.active?retryMission():play(false,true)
 by('story').onclick=()=>panels.show('board')
 by('course').onclick=()=>{if(missions.active){missions.stop();play()}else if(course.active){course.clear();play()}else play(true)}
 by('restart').onclick=()=>{if(missions.active){const m=missions.stats();startMission(m.kind,m.id)}else play(false,true)}
 by('next').onclick=()=>setSuit(suit+1);by('prev').onclick=()=>setSuit(suit-1)
 by('hangar').onclick=menu
 function inspect(){
   if(mode!=='home')return
   if(bay.isOverview)overview(false)
   zoomTarget=1-zoomTarget;by('zoom').lastElementChild.textContent=zoomTarget?'Full suit':'Inspect suit'
   document.body.classList.toggle('inspecting',!!zoomTarget)
 }
 by('zoom').onclick=inspect
 by('assemble').onclick=suitUp
 by('inspect').ondblclick=e=>{if(!bay.isOverview||bay.pick(e.clientX,e.clientY,camera)<0)inspect()}
 by('inspect').onpointerdown=e=>{grab=e.clientX;gripTravel=0;e.currentTarget.setPointerCapture(e.pointerId)}
 by('inspect').onpointermove=e=>{if(grab!==null){gripTravel+=Math.abs(e.clientX-grab);displayYaw+=(e.clientX-grab)*.012;grab=e.clientX}}
 by('inspect').onpointerup=e=>{
   if(grab===null||gripTravel>5||mode!=='home')return
   if(!bay.isOverview)return
   const n=bay.pick(e.clientX,e.clientY,camera)
   if(n>=0&&suit!==n)setSuit(n)
 }
 by('inspect').onlostpointercapture=()=>grab=null
 by('lightMode').onclick=()=>{setLighting(lighting==null?true:lighting?false:null);sound.click()}
 function confirmSuit(){
   if(mode!=='home'||!bay.isOverview)return
   overview(false);sound.click();by('start').focus({preventScroll:true})
 }
 by('equipArmor').onclick=confirmSuit
 function changeWeather(){
   const w=view.weather
   const name=w.next(mode!=='play')
   const caption=w.label==='Auto'?'Weather':w.label
   const ui=by('weatherMode')
   ui.dataset.weather=name
   ui.querySelector('span').textContent=caption
   ui.title='Weather [O] · '+w.label
   ui.setAttribute('aria-label','Weather · '+w.label)
   if(mode==='play')notify('Weather · '+w.label,1.4)
   if(mode==='pause')view.render(time,pos,0,0,vel)
   sound.click()
 }
 by('weatherMode').onclick=changeWeather
 by('sound').onclick=mute
 document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&mode==='play'&&!actions.dead)pause()})
 addEventListener('blur',()=>{clearKeys();pause()})
 addEventListener('contextmenu',e=>e.preventDefault())
 addEventListener('keydown',e=>{
   if(chartUI.visible){
     if(e.code===layout.key('Chart')&&!e.repeat)document.querySelector('#airChart [data-close]').click()
     return
   }
   let k=mode==='play'&&!actions.dead&&!pier.riding&&!options.visible&&!stats.open&&!panels.open&&!by('guide').open?layout.press(e):e.code
   if(photo.key(e,true))return
   if(panels.open)return
   if(options.visible){if(k==='Escape'){e.preventDefault();options.close()}return}
   if(k==='Comma'&&!stats.open&&!by('guide').open&&!e.repeat&&!e.ctrlKey&&!e.metaKey){
     e.preventDefault();options.open();return
   }
   if(k==='F3'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
     e.preventDefault()
     if(!e.repeat){meter.hidden=!meter.hidden;options.saveMeter(!meter.hidden);meter.textContent='FPS';frames=msTotal=0}
     return
   }
   if(stats.open)return
   if(['AltLeft','AltRight','Space','ArrowDown','ArrowUp','ArrowRight','ArrowLeft','Tab'].includes(k)&&mode==='play')e.preventDefault()
   if(e.repeat)return
   if(by('guide').open){
     if(k==='KeyH'||k==='Escape'){e.preventDefault();manual.dismiss(k==='KeyH')}
     return
   }
   if(pier.riding&&k!=='KeyM'&&k!=='KeyN'&&k!=='KeyO'){
     if(k==='Enter'||k==='Escape'){e.preventDefault();leaveRide()}
     else if(k==='KeyP')pause()
     return
   }
   if(k==='KeyH'){manual.open();return}
   if(k==='KeyM'){mute();return}
   if(k==='KeyO'){if(!e.repeat)changeWeather();return}
   if(k==='KeyN'){if(mode==='play')setLighting(!view.dusk);else by('lightMode').click();return}
   if(mode==='home'&&k==='KeyY'){suitUp();return}
   if(mode==='home'&&(k==='KeyG'||k==='Escape'&&bay.isOverview)){overview(!bay.isOverview);return}
   if(mode==='home'&&bay.isOverview){
     if(/^Digit[1-9]$/.test(k)){setSuit(Number(k.slice(-1))-1);return}
     if(k==='ArrowLeft'||k==='ArrowRight'){
       e.preventDefault();setSuit(suit+(k==='ArrowRight'?1:-1));return
     }
     if(k==='Enter'&&(!document.activeElement?.matches('button')||document.activeElement.matches('#next,#prev,#gallery'))){
       e.preventDefault();confirmSuit();return
     }
   }
   if(mode!=='play'){
     if(k==='Enter'&&document.activeElement.tagName!=='BUTTON')play()
     if(mode==='pause'&&k==='KeyP')play()
     return
   }
   if(actions.dead){
     if(k==='KeyR'||k==='Enter')by('retry').click()
     else if(k==='Escape'||k==='KeyP')pause()
     return
   }
   if(k==='Digit7'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){visitMeridian();return}
   if(k==='KeyG'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){visitPier();return}
   if(k==='KeyY'&&freeRoam()&&pier.cycle(pos)){rideInfo();sound.click();return}
   if(k==='Enter'){board();return}
   if((k==='KeyI'||k==='Home')&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
     e.preventDefault();recallTower();return
   }
   keys.add(k)
   if(k==='Chart'){keys.delete(k);if(freeRoam())chartUI.open();else notify('Map available in free flight',1.6);return}
   if(k==='Photo'){keys.delete(k);openPhoto();return}
   if(k==='Signature'){powers.fire();usedPower=true;return}
   if(k==='Digit5'){gear.shield();return}
   if(k==='Digit6'){
     if(!actions.holding&&!actions.busy&&!diving&&!acro.name&&gear.attach()){
        if(!flying&&landed){fx.wash(pos,kit.color,.55,false);pos.y+=.045;vel.y=Math.max(vel.y,5)}
        flying=true;landed=launchAssist=false;preload=0
     }
     return
   }
   if(k==='Space'&&!flying&&landed)preload=.001
   if(['KeyJ','KeyK','KeyL','KeyT','Digit1','Digit2','Digit3','Digit4','Tab'].includes(k))actions.input(k,yaw,landed&&!flying)
   if(actions.state.action==='sweep'&&k!=='KeyR'&&k!=='KeyP'&&k!=='Escape'&&k!=='KeyH'&&k!=='KeyM')return
   if(actions.state.action==='backroll'&&(k==='KeyV'||k==='KeyF'))return
   if(k==='KeyV'&&landed&&!flying){
     const vault=pressed('KeyS')&&!actions.busy&&aero.spring(pos,vel,direction(yaw,0))
     flying=true;landed=false
     if(vault){pos.y+=.008;preload=0}
     else{vel.y=6;vel.addScaledVector(direction(yaw,0),12);pos.y+=.09}
   }
   if(flying&&!diving){
     if(k==='Space')acro.arm()
     const sign=+pressed('KeyD')-pressed('KeyA')
     if(!actions.busy&&!aero.busy&&(k==='KeyU'||k==='KeyV'&&sign)){
       if(!acro.begin(k,sign,vel,yaw,pos.y)&&acro.ceiling)notify('Too close to the flight ceiling',1.25)
       return
     }
     if(!acro.name)aero.key(k,pos,vel,heading,lateral)
   }
   if(k==='KeyU'&&!flying&&!manual.pinned)notify(hintFor(jumpTip,psJump,padJump),1.25)
   if(k==='KeyR'){if(missions.active)retryMission();else if(invasion.active)play(false,true);else reset();return}
   if(k==='KeyX'&&ruptureCD<=0&&actions.startAction('fracture')){
     rupture={age:0,stage:0}
     ruptureCD=6
     sound.click()
   }
   if(k==='KeyE'&&flying){
      if(actions.holding)actions.input(k,yaw)
      else if(shockCD<=0&&actions.state.action!=='airdrop'){diving=true;vel.y=-62}
    }
   if(k==='Escape'||k==='KeyP')pause()
   if(k==='KeyF'){
     diving=false
     flying=!flying
     if(flying){if(landed)depart(0);landed=false;vel.y=Math.max(vel.y,11);pos.y+=.12}
   }
   if(k==='KeyQ'&&shockCD<=0&&actions.startAction('shock')){
     const center=eye(),r=17*kit.damage
     if(breakAt(center,r,up.clone()))debris.hit(center,up,1.3,true)
     if(actions.incidents.active)actions.incidents.area(center,r,55*kit.damage,up,'shock')
     fx.wave(center,r);sound.impact(true)
     shake=.25;glare=.8;shockCD=3.6
   }
 })
 addEventListener('keyup',e=>{
   if(photo.key(e,false))return
   const k=layout.release(e)
   if(pad.down(k)||touch?.down(k)||layout.held(k))return
   keys.delete(k);if(k==='Digit6')gear.release()
 })
 addEventListener('mousemove',e=>lookMove(e.movementX,e.movementY))
 function lookMove(mx,my){
   if(mode!=='play'||actions.dead)return
   if(pier.riding){pier.look(clamp(mx,-160,160),clamp(my,-160,160));return}
   const k=(rmb?.00132:.00206)*(model.controls.mouse??1)
   if(model.controls.invertMouse)my=-my
   const dx=clamp(mx,-160,160)
   yaw-=dx*k;turn=clamp(turn-dx*.009,-.7,.7)
   pitch=clamp(pitch-my*k,-1.43,1.43)
 }
 function shootButton(button,down){
   if(down&&(mode!=='play'||actions.dead||pier.riding))return
   if(button===0){lmb=down;if(down&&actions.canFire)queuedShot=true}
   if(button===2)rmb=down
 }
 canvas.addEventListener('mousedown',e=>{
   if(mode!=='play'||actions.dead||pier.riding)return
   requestLock();shootButton(e.button,true)
 })
 addEventListener('mouseup',e=>{if(e.button===0)lmb=false;if(e.button===2)rmb=false})
 function depart(forward){
   boostLift=.22;vel.y=20
   if(forward)vel.addScaledVector(direction(yaw,0),forward*6.2)
   fx.wash(pos,kit.color,1,false);shake=Math.max(shake,.081)
   glare=Math.max(glare,.094)
 }
 function wallKick(side){
   if(!acro.rebound(vel,side))return
   aero.collide();braceTimer=.095
   fx.flash(eye(),kit.color,2.1,.12)
   shake=Math.max(shake,.083)
 }
 function motion(dt){
   if(actions.dead){
     const y=land.ground(pos.x,pos.z)+.021
     if(pos.y>y+.01){
       vel.y=Math.max(-48,vel.y-31*dt)
       const h=trace(eye(),down,1.05-vel.y*dt,.1,true)
       if(h){pos.y=Math.max(h.point.y+.024,y);vel.y=0}
       else pos.y=Math.max(y,pos.y+vel.y*dt)
     }
     return
   }
   const priorAir=flying||!landed,fall=vel.y,approachSpeed=Math.hypot(vel.x,vel.z)
   let side=touch.side||pad.side||(+pressed('KeyD')-pressed('KeyA')),forward=touch.forward||pad.forward||(+pressed('KeyW')-pressed('KeyS'))
   acro.update(dt,flying&&!diving)
   if(acro.name&&actions.busy)acro.cancel()
   if(acro.near)wallKick(side)
   const climb=+pressed('Space')-pressed('KeyC','ControlLeft')
   const look=+pressed('ArrowLeft')-pressed('ArrowRight')
   yaw+=look*dt*1.96+aero.reversal(dt)
   pitch=clamp(pitch+(+pressed('ArrowUp')-pressed('ArrowDown'))*dt*1.46,-1.43,1.43)
   // The approach pad and the tunnel share a centerline. Arm on foot,
   // including after flying in from the river or landing on the open pad.
   const onDeck=!flying&&Math.abs(pos.x-deck.x)<4.4&&pos.z<=deck.apron&&pos.z>deck.exit&&Math.abs(pos.y-deck.top-.17)<.22
   if(onDeck&&hitCount&&time>=nextPadCheck)checkPad()
   if(!onDeck||Math.cos(yaw)<.68||!padOpen)launchAssist=false
   else if(!launchAssist&&landed&&pos.z>deck.lift&&Math.cos(yaw)>.86&&checkPad()){
     launchAssist=true;hints=0
     notify(hintFor(launchTip,psLaunch,padLaunch),3.4)
   }
   // Straight sprint pulls a slightly off-axis landing onto the centerline.
   // Strafing, aiming and manual turns keep full control.
   const runIn=launchAssist&&landed&&forward>.1&&Math.cos(yaw)>.86&&pressed('ShiftLeft','ShiftRight')&&!actions.busy&&!rmb&&!lmb&&Math.abs(side)<.25&&!look
   // Load against planted boots. Cancelling either key cancels the impulse.
   if(!runIn||climb!==0)deckLoad=0
   if(runIn&&climb===0){
     deckLoad=Math.min(1,deckLoad+dt/.43)
     forward=0
     const center=clamp(Math.atan2(pos.x-deck.x,5),-.45,.45)
     yaw+=Math.atan2(Math.sin(center-yaw),Math.cos(center-yaw))*(1-Math.exp(-dt*12))
     pitch=damp(pitch,.025,7,dt)
     if(deckLoad>=1){
       flying=true;landed=launchAssist=false;preload=deckLoad=0
       forward=1;opening=1;launchAge=0
       vel.copy(direction(yaw,.125)).multiplyScalar(Math.min(kit.boost,54))
       pos.y+=.045
       aero.ignition(pos,heading,vel,suit?kit.color:null)
       notify('Airborne',.78)
     }
   }
   heading.copy(direction(yaw,pitch));lateral.set(Math.cos(yaw),0,-Math.sin(yaw))
   if(flying)preload=0
   const rolling=actions.state.action==='backroll'
   if(rolling&&!rollPulse&&actions.state.phase>.079){
     rollPulse=true
     fx.flash(eye(),kit.color,3.8,.12);shake=Math.max(shake,.047)
   }
   if(!rolling)rollPulse=false
   if((climb>0||preload>0)&&!flying&&!rolling){
     preload+=dt
     if(preload>=.115||!landed&&preload<.02){
       const pushed=landed&&!launchAssist
       actions.startAction('launch');flying=true;landed=false;vel.y=10;preload=0
       if(pushed)depart(forward)
       if(vel.y>0)pos.y+=.035
     }
   }
   // Ranged attacks own the arms. Keep steering and the flight motor live.
   const fast=pressed('ShiftLeft','ShiftRight')&&(!actions.busy||actions.rangedFire)
   sprint=damp(sprint,+(!flying&&fast),10,dt)
   if(climb>0)diving=false
   const skid=pressed('AltLeft','AltRight')
   aero.update(dt,flying&&!diving,skid,vel)
   const burning=flying&&((fast&&!lockedOut&&!skid)||aero.dash)&&!diving
   if(!flying||diving||acro.name||actions.busy&&!actions.rangedFire) aero.levelBank(dt)
   else aero.steer(dt,burning&&!lmb,side||-look,-turn,vel.length())
   if(burning&&!forward&&!side&&!climb)forward=1
   aero.trim(dt,!forward&&!climb&&!side&&!burning&&!lmb&&!rmb&&!actions.busy,skid,vel,lateral,heading,flying&&!diving)
   if(!wasBoost&&burning&&!aero.dash&&opening<.6)aero.ignition(pos,heading,vel,suit?kit.color:null)
   wasBoost=burning
   const straight=burning&&forward>0&&!side&&!gear.latched&&!acro.name&&!actions.busy&&!invasion.active&&(!course.active||missions.active)
   rushTime=straight?rushTime+dt:0
   const headroom=2.2+5.2*T.MathUtils.smoothstep(pos.y-Math.max(0,land.ground(pos.x,pos.z)),90,420)
   rush=damp(rush,rushTime>1.4?1:0,rushTime>1.4?.75:2.6,dt)
   // A straight run settles into an efficient burn, so an emptied reactor can
   // still work back up to full speed.
   const settled=Math.max(rush,.85*T.MathUtils.smoothstep(rushTime,.1,1.2))
   power=clamp(power+(burning?-kit.charge*(1-.92*settled):.245)*dt,0,1)
   const mach=vel.length()/343
   if(!sonic&&mach>1){
     sonic=true;fx.wave(eye(),26);shake=Math.max(shake,.24);glare=Math.max(glare,.22)
     sound.impact(true);notify('Mach 1',1.6);alarm(pos,60)
   }else if(mach<.86)sonic=false
   if(suit===1&&flying&&!burning&&vel.length()>32)power=Math.min(1,power+.44*dt)
   if(power===0)lockedOut=true
   if(power>.4)lockedOut=false
   boost=damp(boost,+burning,burning?9:5,dt)
   turn=damp(turn,0,7,dt)
   bank=damp(bank,(turn-side*.39+look*.37)*(flying?1:.18),7,dt)
   let dest=direction(yaw,flying?pitch:0).multiplyScalar(forward).addScaledVector(lateral,side*.96)
   if(flying)dest.y+=climb*.93
   if(dest.lengthSq()>1)dest.normalize()
   const speed=flying?(burning?kit.boost*(1+(headroom-1)*rush):kit.cruise):(fast?kit.sprint:kit.run)*(forward<0?.72:1)
   dest.multiplyScalar(speed*(submerged?suit===5||suit===18?.8:.42:1))
   // Spread wings conserve forward speed. A turn, brake, landing or losing
   // forward input lets the pilot stop normally. No thrust is added at rest.
   wingCarry=false
   if(kit.carry&&flying&&!burning&&forward>0&&!climb&&!skid&&!diving&&!aero.busy&&!acro.name&&!gear.latched&&(!actions.busy||actions.rangedFire)){
     const extra=Math.min(kit.boost,vel.dot(heading))-kit.cruise
     if(extra>0){
       dest.addScaledVector(heading,extra*kit.carry)
       wingCarry=extra>3
     }
   }
   // Boosting down the launch tunnel holds the centre line, clear of the ribs.
   if(burning&&scene.userData.inTunnel&&Math.cos(yaw)>.8&&climb<=0){
     const high=pos.y-deck.top-2.6
     dest.x+=clamp((deck.x-pos.x)*5,-14,14)
     if(high>0)dest.y=Math.min(dest.y,-Math.min(16,high*7))
   }
   actions.move(dest,dt)
   if(gear.latched&&(!flying||diving||acro.name||actions.holding||actions.busy&&!actions.rangedFire))gear.release()
   if(diving)vel.set(0,-91,0)
   else if(flying){
     if(gear.latched){
       // Retain lateral momentum, allow steering around building corners.
       vel.lerp(dest,1-Math.exp(-dt*1.84))
       gear.pull(dt)
     }else if(!acro.move(dt,vel,dest)&&!aero.move(dt,vel,dest,burning)){
       if(boostLift>0&&climb>=0)dest.y=Math.max(dest.y,8.5*boostLift/.22)
       vel.lerp(dest,1-Math.exp(-dt*(burning?kit.throttle:dest.lengthSq()<.01?6.6:5.8)))
     }
   }
   else{
     vel.x=damp(vel.x,dest.x,15,dt);vel.z=damp(vel.z,dest.z,15,dt)
     vel.y=Math.max(-68,vel.y-34*dt)
   }
   boostLift=Math.max(0,boostLift-dt)
   landed=false
   const delta=vel.clone().multiplyScalar(dt)
   if(delta.lengthSq()>1e-10){
     let v=delta.clone().normalize(),len=delta.length(),impact
     // Three vertical samples keep the boots and torso out of intact floors.
     for(const y of [.39,.975,1.56]){
       const check=trace(pos.clone().addScaledVector(up,y),v,len+.004,.38,false,true)
       if(check&&(!impact||impact.distance>check.distance))impact=check
     }
     // Passive contact must never call breakAt or erase a load-bearing cell.
     // The capsule still slides along the tangent even with boost held.
     // Full boost is not passive: the armour goes through the wall.
     if(!impact)pos.add(delta)
     else if(ram(impact,v,len/dt))pos.addScaledVector(v,Math.max(0,impact.distance-.01))
     else{
       const moved=Math.max(0,impact.distance-.009)
       pos.addScaledVector(v,moved)
       if(impact.normal.y>.7&&vel.y<0){
         landed=true
         if(climb<0||!flying){flying=false;if(vel.y< -17){shake=.11;sound.impact()}}
       }
       const n=impact.normal,into=Math.min(0,vel.dot(n))
       vel.addScaledVector(n,-into)
       // Static friction on a rolling deck. Do not accumulate a sideways
       // component from gravity while the pilot has no movement input.
       if(impact.vessel&&landed&&!flying&&!side&&!forward&&vel.lengthSq()<.36)vel.setScalar(0)
       if(flying&&!diving&&into<0){
         acro.contact(n,vel,lateral,-into)
         if(acro.name&&Math.abs(n.y)>.39)acro.cancel()
         if(Math.abs(n.y)<.64){
           aero.collide()
           if(-into>8&&ramDelay<=0){
             if(impact.building)blocks.scuff?.(impact,-into,.38)
             fx.scuff(impact.point,v)
             sound.impact(false,'scrape')
             shake=Math.max(shake,Math.min(.11,-into*.0014))
             ramDelay=.37;braceTimer=.191
             vel.addScaledVector(n,Math.min(-into*.13,9))
           }
           wallKick(side)
         }
       }
       // A corner or a wall meeting a ceiling gives several contacts in one
       // frame. Resolve them in turn, then follow the crease between them.
       let left=dt*(1-Math.min(1,moved/len)),last=n
       for(let k=0;k<3&&left>1e-5;k++){
         const d=vel.clone(),speed=d.length(),travel=speed*left
         if(travel*travel<.000001)break
         d.divideScalar(speed)
         let edge=null
         for(const y of [.39,.975,1.56]){
           const hit=trace(pos.clone().addScaledVector(up,y),d,travel,.38,false,true)
           if(hit&&(!edge||hit.distance<edge.distance))edge=hit
         }
         const go=edge?Math.max(0,edge.distance-.008):travel
         pos.addScaledVector(d,go)
         if(!edge||ram(edge,d,speed))break
         left*=1-Math.min(1,go/travel)
         const m=edge.normal
         vel.addScaledVector(m,-Math.min(0,vel.dot(m)))
         if(vel.dot(last)<0){
           const crease=last.clone().cross(m)
           if(crease.lengthSq()<1e-4){vel.set(0,0,0);break}
           crease.normalize();vel.copy(crease.multiplyScalar(vel.dot(crease)))
         }
         last=m
       }
     }
   }
   // A resting boot can still be closer to a roof than the collision
   // margin while gravity moves it less than a millimetre per tick. Test
   // support directly, including the first frame of a backward step.
   if(!landed&&!flying&&!priorAir&&vel.y<=0&&vel.y> -1.05){
     const under=trace(pos.clone().addScaledVector(up,.39),down,.042,.38,false,true)
     if(under&&under.normal.y>.7){
       pos.y+=.029-under.distance
       vel.y=0;landed=true
     }
   }
   if(carrier.hover(pos,vel)||invasion.reject(pos,vel)){
     flying=true;landed=diving=false;preload=deckLoad=0
     if(acro.name)acro.cancel()
   }
   let floor=land.ground(pos.x,pos.z)
   if(diving&&(landed||pos.y<=floor+.03)){
     diving=false;vel.setScalar(0);pos.y=Math.max(floor+.08,pos.y)
     const p=eye(),r=12*kit.damage
     if(breakAt(p,r,down.clone()))debris.hit(p,up,1.7,true)
     actions.startAction('slam')
     if(actions.incidents.active)actions.incidents.area(p,r,100*kit.damage,down,'slam')
     fx.wave(p,r);fx.hit(p,up,2);sound.impact(true)
     shake=.32;glare=1;shockCD=3.6;flying=true
     floor=land.ground(pos.x,pos.z)
   }
   // Hold down, or fly steeply at the harbor, to go under. The bed takes over
   // as the floor until the suit is clear of the surface again.
   const wet=nyc.isWater(pos.x,pos.z)&&!scene.userData.flood?.open,wasUnder=submerged
   if(wet&&flying&&(pos.y<floor-.4||pos.y<floor+.6&&(climb<0||forward>0&&pitch<-.3))){
     floor=edge.bed(pos.x,pos.z);submerged=pos.y<-6.2
     if(!submerged&&climb>=0&&!(forward>0&&pitch<-.3))pos.y=damp(pos.y,-4.7,3,dt)
   }else if(submerged){submerged=false;if(!wet)pos.y=Math.max(pos.y,floor+.05)}
   if(submerged!==wasUnder){
     const top=pos.clone().setY(-4.95);fx.wave(top,5);fx.wash(top,0xbfeeee,1,false);sound.impact(false,'scrape')
     shake=Math.max(shake,.06);if(submerged){edge.burst(pos,34);vel.multiplyScalar(.55)}
   }
   scene.userData.submerged=submerged
   if(pos.y<=floor+.025){
     if(vel.y< -14&&city.ground(pos.x,pos.z)===0){shake=.09;sound.impact()}
     pos.y=floor+.021;vel.y=Math.max(0,vel.y)
     if(land.ground.isWater(pos.x,pos.z)||wet){pos.y=Math.max(pos.y,floor+.2);flying=true}
     else if(climb<=0||rolling||preload>0){flying=false;landed=true}
   }
   if(pos.y>SKY){pos.y=SKY;vel.y=Math.min(0,vel.y)}
   if(pos.x<LIMITS.x0+700||pos.x>LIMITS.x1-700||pos.z<LIMITS.z0+700||pos.z>LIMITS.z1-700){
     pos.x=clamp(pos.x,LIMITS.x0+700,LIMITS.x1-700);pos.z=clamp(pos.z,LIMITS.z0+700,LIMITS.z1-700)
     notify('City limits   /   '+layout.label('KeyR')+' to return',1.4)
   }
   aim=damp(aim,+rmb,13,dt)
   const raised=((lmb||rmb||queuedShot)&&actions.canFire)||(rupture&&rupture.age<.5)
   fire=damp(fire,raised?1:0,raised?42:9,dt)
   landing=damp(landing,0,6,dt)
   if(landed&&priorAir&&fall<-3){
     if(fall< -8)alarm(pos,clamp(11-fall*.61,16,42))
     if(suit===2&&fall< -17){
       fx.wave(pos,11);sound.combat('absorb')
       actions.incidents.area(pos,9,28,up)
       city.gust(pos,10)
     }
     landing=clamp(-fall*.06,0,1)
     boostLift=0
     if(!diving)fx.wash(pos,kit.color,.25+.71*landing,true)
   }
   // A shallow, fast arrival transfers momentum into a two-foot skid.
   // Pick the leading leg from lateral travel and keep it through recovery.
   const glideAllowed=actions.state.action==='idle'&&!lmb&&!rmb&&!diving
   if(priorAir&&landed&&!flying&&fall< -3&&approachSpeed>11&&glideAllowed){
     glideAge=0;glideSide=vel.dot(lateral)<-.7?-1:1
     shake=Math.max(shake,.063);alarm(pos,16)
   }
   let setup=0
   if(flying&&fall< -4&&approachSpeed>11&&glideAllowed){
     const dist=-fall*.345
     const floor=trace(eye(),down,dist+1.04,0,true)
     if(floor&&floor.normal.y>.65)setup=1-T.MathUtils.smoothstep(floor.distance-1.03,0,dist)
   }
   glidePrep=damp(glidePrep,setup,setup>glidePrep?22:14,dt)
   if(!glideAllowed||!landed||flying||climb>0)glideAge=2
   glideAge+=dt
   const driving=forward||side
   const skidWeight=1-T.MathUtils.smoothstep(glideAge,driving?.12:.31,driving?.339:.652)
   glidePose=damp(glidePose,skidWeight,skidWeight>glidePose?33:glideAllowed?18:35,dt)
   // C or free fall can end in a planted landing. No action lock: the
   // first run, flight or attack input releases the pose immediately.
   if(landed&&!flying&&priorAir&&fall<-17&&Math.hypot(vel.x,vel.z)<7&&actions.state.action==='idle'&&climb<=0){
     impactAge=0;shake=Math.max(shake,.095)
     fx.shatter(pos.clone().addScaledVector(up,.17),up)
   }
   impactAge+=dt
   const interrupt=!landed||flying||side||forward||climb>0||preload||actions.state.action!=='idle'||lmb||rmb
   if(interrupt)impactAge=2
   const plant=T.MathUtils.smoothstep(impactAge,0,.117)*(1-T.MathUtils.smoothstep(impactAge,.41,.921))
   kneel=interrupt?damp(kneel,0,32,dt):plant
   let reach=0
   if(flying&&!diving&&vel.y< -11&&Math.hypot(vel.x,vel.z)<7&&actions.state.action==='idle'){
     const dist=-vel.y*.37
     const ground=trace(eye(),down,dist+1.04,0,true)
     if(ground&&ground.normal.y>.65)reach=1-T.MathUtils.smoothstep(ground.distance-1.03,0,dist)
   }
   flare=damp(flare,reach,reach>flare?25:14,dt)
   const current=vel.length()
   braceTimer=Math.max(0,braceTimer-dt)
   const braced=braceTimer>0
   // The wings bleed speed in level flight. Do not interpret that drag
   // as an air brake while W is still held or the pilot pitches up.
   const trim=braced||wingCarry
   braking=damp(braking,trim?0:clamp((lastSpeed-current)/dt/160,0,1),trim?24:7,dt)
   strafe=damp(strafe,side,9,dt);lastSpeed=current
   shotDelay-=dt;ramDelay-=dt;shockCD-=dt;ramTargetCD-=dt
   if(burning&&actions.incidents.active&&ramTargetCD<=0&&current>33){
     const n=actions.incidents.area(eye(),2.15,78*kit.damage,heading,'ram')
     if(n){ramTargetCD=.23;fx.wave(eye(),3.2);sound.combat('hit');shake=.13}
   }
 }
 function pose(dt){
   hero.root.position.copy(pos);hero.root.rotation.y=yaw
   if(mode==='home'){
     hero.root.position.set(0,.028,0)
     hero.root.rotation.y=displayYaw+.045*Math.sin(time*.47)+.18*poseFlash
     if(suitTime>=0){
       suitTime+=dt
       while(latchIndex<latches.length&&suitTime>=latches[latchIndex])sound.latch(latchIndex++)
       if(suitTime>=assemblyDuration)lockSuit()
     }
     hero.update(dt,{time,suit,showcase:true,inspection:zoom,fly:1,assembly:suitTime})
     return
   }
   // Arm the wrist before emitting the bolt. Keep a short tap until contact.
   if((lmb||queuedShot)&&!rmb&&shotDelay<=0&&actions.canFire&&!winding&&mode==='play'){
     sound.prime(hand%2);actions.startAction('pulse');winding=queuedShot=true;shotDelay=.051
   }
   tracking=damp(tracking,+launchAssist,launchAssist?6:3.7,dt)
   opening=Math.max(0,opening-dt*1.52)
   launchAge=Math.min(5,launchAge+dt)
   const clearRun=flying&&vel.z< -16&&Math.abs(pos.x-deck.x)<4.4&&pos.y>deck.top&&pos.y<deck.top+8.9&&launchAge<2.6
   const funnel=clearRun?T.MathUtils.smoothstep(pos.z,deck.exit-5,deck.exit+61)*T.MathUtils.smoothstep(launchAge,.12,.362):0
   launchChase=damp(launchChase,funnel,funnel>launchChase?14:7.8,dt)
   const gate=deck.exit-pos.z
   const aperture=clearRun&&Math.cos(yaw)>.86?T.MathUtils.smoothstep(gate,-18,6)*(1-T.MathUtils.smoothstep(gate,8,55)):0
   scene.userData.inTunnel=Math.abs(pos.x-deck.x)<4.4&&pos.y>=deck.top-1&&pos.y<deck.top+8.9&&pos.z>deck.exit+10&&pos.z<deck.end
   scene.userData.sunAdapt=damp(scene.userData.sunAdapt||0,aperture,aperture>.05?17:6,dt)
   let contactSoon=braceTimer>0&&flying
   if(!contactSoon&&wasBoost&&vel.lengthSq()>32*32){
     const dir=vel.clone().normalize(),obstacle=blocks.ray(eye(),dir,vel.length()*.15+.48,.24)
     contactSoon=!!obstacle&&obstacle.normal.dot(dir)<-.28
   }
   brace=damp(brace,+contactSoon,contactSoon?25:10,dt)
   const run=clamp(Math.hypot(vel.x,vel.z)/7,0,1)
   const actualPitch=vel.length()>4?Math.asin(clamp(vel.y/vel.length(),-1,1)):pitch
   const ready=tracking*(1-T.MathUtils.smoothstep(vel.length(),.2,6)*(1-sprint))*(1-T.MathUtils.smoothstep(deck.spawnZ-pos.z,2,9))
   const windup=0
   const runwayBound=0
   const cover=tracking*(1-T.MathUtils.smoothstep(deck.spawnZ-pos.z,32,49))
   roofTone=cover
   const flatSpeed=Math.hypot(vel.x,vel.z)
   const ranged=['idle','pulse','beam','flame'].includes(actions.state.action)
   const freeFlight=flying&&!acro.name&&!aero.busy&&aero.drift<.15&&(!actions.busy||ranged)
   const freeLook=freeFlight&&flatSpeed>5
   const desiredYaw=freeLook?Math.atan2(-vel.dot(lateral),-vel.x*Math.sin(yaw)-vel.z*Math.cos(yaw)):0
   if(!flying||flatSpeed<1)flightAngle=0
   else flightAngle+=Math.atan2(Math.sin(desiredYaw-flightAngle),Math.cos(desiredYaw-flightAngle))*(1-Math.exp(-dt*12))
   flightAngle=Math.atan2(Math.sin(flightAngle),Math.cos(flightAngle))
   const circuit=acro.name==='Vertical loop',screw=acro.name==='Corkscrew'
   aero.front.move(dt,pos,heading)
   hero.update(dt,{time,transport:port.carry,deckLoad,deckAge:launchAge,kneel,flare,skate:glidePose,skateSide:glideSide,skatePrep:glidePrep,ready,windup,runwayBound,launchChase,
     glideWing:clearRun?T.MathUtils.smoothstep(launchAge,.04,.22)*(1-T.MathUtils.smoothstep(gate,8,66))*
       (1-.764*T.MathUtils.smoothstep(launchAge,.27,.54)*(1-T.MathUtils.smoothstep(gate,-64,-16))):0,
     cover,ignition:opening,chargeLift:Math.max(deckLoad*.62,Math.min(1,preload/.105)),arrest:aero.settle,brakeAge:aero.phase,carve:aero.carve,slip:aero.slip,surge:aero.front.gain,speed:vel.length(),
     shotDelay,winding,twinPulse:suit===11&&((winding?hand+1:hand)%3===0),shieldLife:gear.shieldLife,tetherTarget:gear.target,pathPitch:freeFlight&&ranged?actualPitch:undefined,sightPitch:pitch,
      pathYaw:flightAngle,loop:acro.loop,cork:acro.cork,wallKick:acro.kick,liftBurst:boostLift/.22,
     run:landed?run:0,fly:+flying,boost,bank,aim,fire,pitch:circuit||screw?0:fire>.1||['chest','salvo','beam','flame'].includes(actions.state.action)?pitch:actualPitch,suit,
     ...actions.state,breach:brace,grounded:landed,sprint,turn,vy:vel.y,hand:winding?hand%2:Math.max(0,hand-1)%2,
     strafe,brake:braking,land:Math.max(landing,preload*.36*8),drift:aero.drift,roll:aero.roll,flip:aero.flip,spring:aero.rebound,dive:+diving,vertical:clamp(vel.y/20,-1,1)})
   if(preload>0){
     for(const foot of hero.feet){
       const sole=foot.getWorldPosition(new V());sole.y+=.076
       fx.flash(sole,kit.color,.52+5.1*preload,.061)
     }
   }
   if(mode!=='home')contact()
   scuff-=dt
   if(glideAge<.32&&scuff<=0&&vel.lengthSq()>6){
     scuff=.042
     fx.scuff(hero.feet[glideSide>0?0:1].getWorldPosition(new V()),vel)
   }
 }
 function moveIsRanged(action){return ['pulse','beam','chest','salvo','flame','sweep','fracture','lift','carry','throw','airdrop'].includes(action)}
 let garageView=0
 function cameraFrame(dt){
   if(mode==='home'){
     zoom=damp(zoom,zoomTarget,8,dt);poseFlash=damp(poseFlash,0,5,dt)
     bay.update(camera,time,zoom,dt)
     // Slide the suit out from behind the garage panel.
     garageView=damp(garageView,+(by('garage').open&&innerWidth>900),9,dt)
     if(garageView>.002)camera.setViewOffset(innerWidth,innerHeight,innerWidth*.16*garageView,0,innerWidth,innerHeight)
     else if(camera.view?.enabled)camera.clearViewOffset()
     return
   }else{
     if(camera.view?.enabled){camera.clearViewOffset();garageView=0}
     const skill=actions.state,core=skill.action==='chest'?Math.sin(skill.phase*Math.PI):0
     const fight=skill.stance
     const sweepView=skill.action==='sweep'?T.MathUtils.smoothstep(skill.phase,.11,.38)*(1-T.MathUtils.smoothstep(skill.phase,.722,1)):0
     rollView=damp(rollView,skill.action==='backroll'?Math.sin(skill.phase*Math.PI):0,11,dt)
     if(skill.action==='airdrop')dropView=skill.phase*.94
     else dropView=Math.min(2,dropView+dt*(lmb||rmb||!flying||skill.action!=='idle'?3:1))
     const arch=T.MathUtils.smoothstep(dropView,.071,.572)*(1-T.MathUtils.smoothstep(dropView,1.035,1.54))
     const follow=T.MathUtils.smoothstep(dropView,.43,.814)
     if(['punch','cross','kick','uppercut','parry','block'].includes(skill.action))orbitHold=.52
     orbitHold-=dt
     const orbitWant=orbitHold>0&&!lmb&&!rmb&&!flying&&!moveIsRanged(skill.action)
     orbit=damp(orbit,+orbitWant,orbitWant?8:10,dt)
     const pushIn=tracking*sprint*T.MathUtils.smoothstep(deck.spawnZ-pos.z,8,31)
     const focusDrop=(1-fight)*(1-Math.max(aim,fire))*(1-orbit)*Math.max(kneel,.52*flare)
     plantView=damp(plantView,Math.max(0,focusDrop),focusDrop>plantView?10:13,dt)
     // Move into the over-shoulder view only after coasting to a stop.
     // Keep the entire visor-to-boots silhouette between the HUD corners.
     const idleAir=+(flying&&!diving&&!lmb&&!rmb&&skill.action==='idle'&&!aero.label)
     const focus=idleAir*(1-T.MathUtils.smoothstep(vel.length(),2,19))*(1-fight)*(1-arch)
     hoverView=damp(hoverView,focus,focus>hoverView?3.7:8,dt)
     const slideView=aero.carve*(1-aim)*(1-orbit),glide=slideView*(1-boost)
     // Track the last strides through the aperture. Release the narrow
     // lens as the feet clear the deck or the player aims.
     const runwayLens=pushIn*(1-aim)*(1-orbit)
     const tunnel=launchChase*(1-aim)*(1-orbit)*(1-fire)
     const desired=61-2.79*tunnel-8.95*runwayLens-4*glide+5.8*aero.front.gain-8*plantView-6*tracking+8*opening+boost*10-aim*14+fight*3-core*7+aero.drift*6+Math.sin(aero.flip*.5)**2*6+Math.min(3,vel.length()*.066)+13*rush
     camera.fov=damp(camera.fov,desired,6,dt)
     const chase=boost*(1-tracking)*(1-aim)*(1-orbit)
     camDist=damp(camDist,4.4+1.17*tunnel+.39*opening+1.49*sweepView+.47*rollView-.493*glidePose-.97*hoverView-1.82*glide-.873*chase-1.19*tracking-.424*pushIn-.45*boost-1.45*aim+fight*.75+core*.48+(actions.holding?1.18:0)+Math.min(.95,vel.length()*.022)*(1-tracking),6,dt)
     offset=damp(offset,.79*(1-sweepView)*(1-tracking)+.168*hoverView-.73*glide-.24*aero.slip*(1-aim)+aim*.13-.74*boost-.34*fight+.68*core,6,dt)
     const base=pos.clone().addScaledVector(up,1.34+.174*opening*opening)
     const vertical=new V().crossVectors(lateral,heading)
     base.y-=.526*rollView+.388*glidePose+.393*hoverView+.186*glide+.223*chase+.436*tracking+.04*opening-.17*pushIn+.37*plantView
     base.y+=.331*tunnel
     base.y+=.32*sweepView+.39*fight+(actions.holding?.39:0)+Math.min(.018,vel.length()*.0015)*-Math.cos(4*Math.PI*(hero.stridePhase-.094))*(landed&&!actions.busy?1:0)
     const rise=.113*tracking*(1-Math.max(aim,fire))*(1-T.MathUtils.smoothstep(deck.spawnZ-pos.z,1,14))
     const delta=heading.clone().multiplyScalar(-camDist-.46*tunnel+.45*opening*(1-tracking)).addScaledVector(lateral,offset).addScaledVector(vertical,.48+boost*.16+rise*camDist)
     // Track a vertical landing over the leading shoulder. This uses
     // the same wall sweep as flight and returns to aim on any action.
     if(plantView>.001){
       const close=direction(yaw,-.035).multiplyScalar(-2.11).addScaledVector(lateral,1.98)
       delta.lerp(close,plantView)
     }
     // Track both silhouettes for melee, moving the camera to the flank.
     // Re-use the regular wall sweep and return to the reticle when aiming.
     if(orbit>.001){
       const angle=orbit*1.04
       const sideView=direction(yaw,-.084).multiplyScalar(-4.05*Math.cos(angle))
       sideView.addScaledVector(lateral,3.54*Math.sin(angle)+.44);sideView.y+=.39
       delta.lerp(sideView,Math.min(1,orbit*2.15))
     }
     if(arch>0){
       const high=direction(yaw,0).multiplyScalar(-3.04+follow*1.6).addScaledVector(lateral,4.14)
       high.y=6.05*arch+follow*1.41
       delta.lerp(high,arch)
     }
     // Side dolly follows a full loop without flipping the horizon.
     const pass=acro.name==='Vertical loop'?Math.sin(acro.phase*Math.PI)**2:0
     if(pass){
       const cut=direction(yaw,0).multiplyScalar(-3).addScaledVector(lateral,11.8)
       cut.y=1.48
       delta.lerp(cut,pass)
     }
     let len=delta.length();delta.normalize()
     skipUnits=true;const wall=trace(base,delta,len,.18,true);skipUnits=false
     const d=wall?Math.max(.18,wall.distance-.08):len
     camera.position.copy(base).addScaledVector(delta,d)
     camera.position.y=submerged?Math.min(-5.3,Math.max(camera.position.y,edge.bed(camera.position.x,camera.position.z)+.4)):Math.max(camera.position.y,land.ground(camera.position.x,camera.position.z)+.21)
     hero.root.visible=d>.78
     camera.rotation.set(pitch-rise-0.0405*runwayLens+shake*Math.sin(shakeTime*83)*.047,yaw,bank*(.13+aero.drift*.27)-.26*aero.slip*(1-aim)+.062*Math.sin(aero.roll)+shake*Math.cos(shakeTime*95)*.045,'YXZ')
     if(pass>.001){
       const saved=camera.quaternion.clone()
       camera.lookAt(eye())
       camera.quaternion.slerp(saved,1-Math.min(1,pass*3.4))
     }
     if(plantView>.001){
       const saved=camera.quaternion.clone()
       camera.lookAt(pos.clone().addScaledVector(up,.646).addScaledVector(heading,.286))
       camera.quaternion.slerp(saved,1-plantView)
     }
     if(arch>0){
       const saved=camera.quaternion.clone()
       const center=eye().addScaledVector(direction(yaw,0),1.81+1.23*follow)
       center.y-=1.95*T.MathUtils.smoothstep(dropView,.336,.598)+2.26*follow
       camera.lookAt(center)
       camera.quaternion.slerp(saved,1-arch)
     }
     if(orbit>.001){
       const saved=camera.quaternion.clone()
       camera.lookAt(eye().addScaledVector(direction(yaw,0),.91))
       camera.quaternion.slerp(saved,1-orbit)
     }
   }
   camera.updateProjectionMatrix();camera.updateMatrixWorld()
 }
 function activateRift(dt){
   ruptureCD-=dt
   if(!rupture)return
   const r=rupture
   r.age+=dt
   if(r.age<.31){
     for(const palm of hero.palms)fx.flash(palm.getWorldPosition(new V()),0xffbd63,1.4+r.age*4,.075)
     return
   }
   if(!r.hit){
     r.hit=actions.aimTrace(camera.position,heading,370,0,true)
     const target=r.hit?.point??eye().addScaledVector(heading,370)
     for(const palm of hero.palms)fx.shot(palm.getWorldPosition(new V()),target,false)
     if(!r.hit){rupture=null;ruptureCD=.6;return}
     r.dir=heading.clone()
     fx.hit(target,r.hit.normal,2.7);fx.wave(target,17)
     debris.hit(target,r.hit.normal,1.65,true)
     alarm(target,56)
     if(r.hit.building||r.hit.owner)city.gust(target,25)
     shake=.185;glare=.53;sound.impact(true)
     if(actions.incidents.active)actions.incidents.area(target,14,135*kit.damage,r.dir,'fracture')
     if(!r.hit.building&&!r.hit.owner){breakAt(target,13*kit.damage,r.dir);rupture=null;return}
   }
   if(r.age>=.31+r.stage*.095){
     const removed=r.hit.owner?nyc.damage(r.hit.point,6+r.stage*6,r.dir,{only:r.hit.owner}):blocks.damage(r.hit.point,6+r.stage*11,r.dir,r.hit,true)
     if(removed){view.shadow();hitCount+=removed;shake=Math.max(shake,.066)}
     if(++r.stage>=8)rupture=null
   }
 }
 function shoot(){
   if(!actions.canFire){winding=queuedShot=false;fx.laserTo(null);return}
   if(!rmb)fx.laserTo(null)
   if(!rmb&&(!winding||shotDelay>0))return
   const rotary=rmb&&suit===26,orb=!rmb&&suit===26
   if(rotary){fx.laserTo(null);if(shotDelay>0)return}
   const laser=rmb&&!rotary
   const axis=invasion.active?camera.getWorldDirection(new V()):heading
   const sight=actions.sight(camera.position,axis,invasion.active?1560:680)
   const end=sight?sight.point:camera.position.clone().addScaledVector(axis,660)
   const emitter=rotary?hero.spine.getObjectByName('cascade'):orb?hero.limbs[hand%2].elbow.getObjectByName('bracer'):null
   const a=emitter?emitter.localToWorld(new V(0,0,rotary?-.34:0)):hero.palms[hand%2].getWorldPosition(new V())
   const d=end.clone().sub(a).normalize()
   if(orb){
     if(!projectiles.launch(a,end,kit.damage,kit.color))return
     sound.combat('orb');fx.flash(a,kit.color,1.55,.069)
     hand++;winding=queuedShot=false;shotDelay=.46
     return
   }
   let hit=actions.aimTrace(a,d,a.distanceTo(end)+.5,sight?.enemy?.09:0,true)
   // Keep the exact picked point on thin grazing surfaces even if the second
   // (wrist) ray rounds past it. Real cover in front of the wrist still wins.
   if(sight?.unit&&!hit)hit=sight
   const target=hit?.point??end
   if(laser)fx.laserTo(target)
   else if(rotary)projectiles.volley(a,target,hit?.normal,kit.color,!!hit,emitter)
   else fx.shot(a,target,false)
   if(shotDelay>0)return
   hand++
   winding=queuedShot=false
   const twin=suit===11&&!laser&&hand%3===0
   if(twin)fx.shot(hero.palms[hand%2].getWorldPosition(new V()),target,false)
   if(rotary){
     sound.combat('cascade')
     fx.flash(a,kit.color,.54,.069)
   }else sound.shot(laser,(hand-1)%2,a.distanceTo(target))
   if(hit?.enemy){
     actions.incidents.damage(hit.enemy,(rotary?9:twin?50:laser?12:25)*kit.damage,d,laser?'beam':'pulse',target)
     fx.hit(target,hit.normal,.24);fx.flash(target,kit.color,1.05,.072);sound.combat('hit')
     shake=Math.max(shake,laser?.009:.044)
   }else if(hit){
     if(breakAt(target,(rotary?2.45:twin?6.7:laser?5.15:3.88)*kit.damage,d,laser,'',hit))debris.hit(target,hit.normal,laser?.88:1.1)
     fx.hit(target,hit.normal,laser?.8:1,laser)
     sound.impact()
     shake=Math.max(shake,laser?.009:.037)
   }
   if(hit?.enemy||hit?.unit)by('hitmark').animate([{opacity:1,transform:'translate(-50%,-50%) scale(.8)'},{opacity:0,transform:'translate(-50%,-50%) scale(1.25)'}],{duration:210,easing:'ease-out'})
   shotDelay=rotary?.073:laser?.092:.151
 }
 function setText(el,text){
   const next=String(text)
   if(el.textContent!==next)el.textContent=next
 }
 function hud(dt){
   hints-=dt;notice-=dt
   const status=by('status')
   if(notice<=0||(!launchAssist&&[launchTip,padLaunch,psLaunch].includes(status.textContent))||(flying&&[jumpTip,padJump,psJump].includes(status.textContent)))setText(status,'')
   manual.update(dt,acro.name||aero.label||(glidePose>.45?'Skid':''),flying&&!diving,landed&&!flying)
   by('hints').style.opacity=!manual.pinned&&hints>0&&!course.active&&!launchAssist?1:0
   setText(by('km'),Math.round(vel.length()*3.6))
   setText(by('alt'),submerged?'−'+Math.round(-5-pos.y):Math.round(Math.max(0,pos.y+5)))
   by('charge').style.transform='scaleX('+power+')'
   by('charge').style.background=lockedOut?'#ff7626':''
   setText(by('stance'),(acro.name||aero.label||actions.label||(gear.latched?'Tether':null)||(glidePose>.45?'Skid':null)||(diving?'Diving':flying?(wingCarry?'Glide':boost>.36?'Boost':vel.length()>3?'Flight':'Hover'):(landed?'Ground':'Free fall'))).toUpperCase())
   by('pulse').classList.toggle('hot',lmb&&!rmb);by('laser').classList.toggle('hot',rmb)
   by('burst').classList.toggle('hot',shockCD>3.12)
   setText(by('burst').lastElementChild,shockCD>0?shockCD.toFixed(1):layout.label('KeyQ'))
   by('rift').classList.toggle('hot',!!rupture)
   setText(by('rift').lastElementChild,ruptureCD>0?ruptureCD.toFixed(1):layout.label('KeyX'))
   scene.userData.speedLines=boost*boost*(1+.6*rush);chartUI.update(dt,freeRoam()&&!pier.riding&&!deckFight.active);chartDial.update(dt,pos,yaw,missions.goal??chartUI.goal);by('flash').style.opacity=glare
   by('reticle').style.opacity=String((1-plantView)*(1-orbit)*(1-tracking*(1-Math.max(aim,fire))))
   if(actions.incidents.active||externalFight()){const s=actions.sight(camera.position,heading,420);by('reticle').classList.toggle('lock',!!(s?.enemy||s?.unit))}else by('reticle').classList.remove('lock')
   by('reticle').style.transform='translate(-50%,-50%) scale('+(1-.34*aim)+')'
 }
 const meter=by('meter19')
 let msTotal=0,frames=0
 meter.hidden=new URLSearchParams(location.search).get('fps')!=='1'&&!model.video.meter
 let recovery=0,lastVideo=''
 function graphics(v){
   const key=JSON.stringify({...v,meter:false})
   if(lastVideo===key)return
   lastVideo=key
   scale=1;since=frameCount=recovery=0
   view.configure(v)
   fx.quality(v.preset);hero.quality?.(v.preset)
   if(mode==='pause')view.render(time,pos,0,0,vel)
 }
 const options=makeOptions({model,layout,sound,graphics,muted:syncMute,
   meter:on=>{meter.hidden=!on;msTotal=frames=0},
   before:()=>{if(mode==='play')pause();clearKeys()}})
 const pad=gamepad32({mode:()=>mode,riding:()=>!!pier.riding,dead:()=>actions.dead,
   overview:()=>bay.isOverview,pause,rotate:angle=>{displayYaw+=angle},aim:lookMove,shoot:shootButton,
   options:()=>model.controls,changed:(label,family)=>options.connection(label,family)})
 touch=touch33({canvas,mode:()=>mode,aim:lookMove,shoot:shootButton,pause,
   riding:()=>!!pier.riding,dead:()=>actions.dead,options:()=>model.controls})
 graphics(model.video)
 setSuit(0,true);menu()
 pose(.8);cameraFrame(.01);view.showcase(bay.scene)
 function preflight(){
   return view.warm?.(hero.root,()=>mode==='home',deck,
     ()=>touch.enabled?[]:[deckFight.preflight(),...invasion.prepare()])
 }
 await nyc.prepare(home)
 if(!stepping)preflight()
 by('start').disabled=false;by('start').firstElementChild.textContent='Free flight'
 document.body.dataset.mode=mode
 function drawMeter(dt){
   if(meter.hidden)return
   if(mode==='pause'||document.hidden){frames=msTotal=0;meter.textContent='PAUSED';return}
   msTotal+=dt*1000;frames++
   if(msTotal<500)return
   const ms=msTotal/frames
   meter.innerHTML='<strong>'+Math.round(1000/ms)+' FPS</strong><span>'+ms.toFixed(1)+' ms</span><span>'+canvas.width+' × '+canvas.height+'</span>'
   frames=msTotal=0
 }
 let prev=performance.now()
 function frame(stamp){
   const raw=Math.max(.0001,(stamp-prev)*.001);prev=stamp
   pad.poll(raw)
   drawMeter(raw)
   if(!stepping&&mode==='play'&&model.video.adaptive&&!document.hidden){
     since+=Math.min(.1,raw);frameCount++
     if(since>=1.6){
       lastfps=frameCount/since
       recovery=lastfps>=58?recovery+1:0
       const floor=Math.min(1,50/model.video.resolution)
       if(lastfps<49&&scale>floor)scale=Math.max(floor,scale-(lastfps<31?.2:.1))
       else if(recovery>=3&&scale<1){scale=Math.min(1,scale+.05);recovery=0}
       view.scale(scale)
       frameCount=since=0
     }
   }
   // Motion is substepped at 60 Hz. Keep the time of slow frames, but
   // never integrate an entire background-tab suspension on return.
   const dt=Math.min(.2,raw)*(stutter>0?.11:1)
   if(mode==='play')stutter=Math.max(0,stutter-raw)
   if(mode==='photo'){photo.update(raw);view.render(time,pos,0,0,vel)}
   else if(mode!=='pause'){
     time+=dt
     if(mode==='play')works30.update(dt)
     const nearRides=mode==='play'&&!pier.riding&&pier.near(pos)
     if(mode==='play'&&!nearRides)pier.update(dt,pos,+view.dusk)
     if(pier.riding){
       carrier.update(dt,pos,false);deckFight.update(dt,pos)
       const end=pier.seat(dt,camera)
       const speed=Math.min(45,camera.position.distanceTo(pos)/Math.max(dt,.001))
       pos.copy(camera.position)
       city.update(dt,time,land.ground);crowd.update(dt,pos,land.ground);pier.drawGuests(pos,camera)
       port.update(dt,pos,vel,false);debris.update(dt,camera)
       if(blocks.update(dt))view.shadow()
       sound.update(false,speed,0,true,{altitude:pos.y,suit,grounded:false,ride:pier.riding})
       view.render(time,pos,0,0,vel)
       if(end)leaveRide()
       if(!stepping)requestAnimationFrame(frame)
       return
     }
     if(mode==='play'){
       const stepState={kit,flying,beam:rmb,yaw,pitch}
       gear.tick(dt);projectiles.update(dt)
       actions.update(dt,stepState);yaw=stepState.yaw;pitch=stepState.pitch
       if(!actions.dead)powers.update(dt)
       let left=dt
       while(left>1e-6){
         const step=Math.min(left,nearRides?1/100:1/60)
         if(nearRides){
           pier.update(step,pos,+view.dusk)
           pier.separate(pos,vel)
         }
         carrier.update(step,pos,!flying&&landed)
         motion(step)
         if(nearRides&&pier.separate(pos,vel))pos.y=Math.max(pos.y,land.ground(pos.x,pos.z)+.021)
         left-=step
       }
       if(!actions.dead){
         deckFight.update(dt*powers.tempo,pos)
         if(invasion.active)invasion.update(dt*powers.tempo,pos)
       }
       missions.update(dt*powers.tempo);chatter(dt);edge.update(dt,pos,submerged,vel.length())
       if(!!(deckFight.active||invasion.active&&!invasion.won)!==encounterVisible){
         encounterVisible=!encounterVisible
         document.body.classList.toggle('encounter33',encounterVisible)
       }
       shakeTime+=dt;shake*=Math.exp(-dt*5.5);glare*=Math.exp(-dt*5)
     }
     port.update(dt,pos,vel,flying,!flying&&landed)
     port.separate(pos,vel)
     scene.userData.classicFlight=mode==='play'&&!missions.fighting&&!invasion.active&&!course.active&&!actions.incidents.active
     pose(dt);cameraFrame(dt)
     if(mode==='play'){
       actions.render(dt,yaw);if(!actions.dead)activateRift(dt);shoot();gear.draw();course.update(dt,eye(),camera,notify,sound.click);hud(dt);rideInfo()
       if(mode!=='play'){if(!stepping)requestAnimationFrame(frame);return}
     }else{
       view.showcase(bay.scene)
       if(!stepping)requestAnimationFrame(frame)
       return
     }
     fx.update(dt,camera,boost)
     if(flying&&pos.y<10&&vel.lengthSq()>34*34&&time-lastGust>.18){
       crowd.alarm(pos,14);pier.alarm(pos,14);lastGust=time
     }
     city.update(dt*powers.tempo,time,land.ground,pos,vel)
     crowd.update(dt*powers.tempo,pos,land.ground);pier.drawGuests(pos,camera)
     if(blocks.update(dt))view.shadow()
     stats.update(dt,flying,landed,port.carry)
     debris.update(dt,camera)
     sound.update(flying,vel.length(),boost,mode==='play',{spill:works30.flood.open?Math.max(0,1-Math.hypot(pos.x-858,pos.z+1116)/260):0,laser:rmb&&suit!==26&&actions.canFire,pulse:lmb&&!rmb&&actions.canFire,flame:actions.state.action==='flame',stride:hero.stridePhase,drift:aero.drift,dive:+diving,roll:aero.roll,turn,grounded:landed,suit,altitude:pos.y,action:actions.state.action,vertical:vel.y,charge:Math.max(deckLoad,Math.min(1,preload/.105)),cover:roofTone,glide:wingCarry,runway:launchAssist&&pressed('ShiftLeft','ShiftRight')&&pressed('KeyW')})
     nyc.update(dt,pos)
     view.render(time,pos,Math.min(1,vel.length()/110),turn,vel)
   }
   if(!stepping)requestAnimationFrame(frame)
 }
 addEventListener('resize',()=>{if(mode==='pause')view.render(time,pos)})
 if(DEBUG)window.pilot={chartUI,career,edge,DOCK,get submerged(){return submerged},missions,syn,ora,photo,panels,startMission,retryMission,openPhoto,powers,layout,nyc,preflight,touch,carrier,deckFight,invasion,visitMeridian,sound,options,pad,fx,projectiles,works30,pier,stats,acro,bay,port,actions,setSuit,city,crowd,aero,menu,land,blocks,debris,hero,view,course,keys,pos,vel,reset,trace,breakAt,play,pause,pose,motion,cameraFrame,shoot,step(sec){frame(prev+sec*1000)},
  look(a,b){yaw=a;pitch=b},dress(n){const m=mode;mode='home';setSuit(n,true);mode=m}, setFly(v){flying=v},state:()=>({mode,rush,suit,dusk:view.dusk,wingCarry,launchAssist,kneel,flare,brace,glideAge,glidePose,glidePrep,glideSide,combat:actions.stats(),equipment:gear.stats(),hitCount,drift:aero.drift,roll:aero.roll,flip:aero.flip,spring:aero.rebound,arrest:aero.settle,brakeAge:aero.phase,carve:aero.carve,slip:aero.slip,surge:aero.front.gain,maneuver:acro.name||aero.label,position:pos.toArray(),speed:vel.length(),flying,landed,power,boost,shockCD,time,yaw,pitch,scale,lastfps,render:{...scene.userData.frameInfo},mem:{...view.renderer.info.memory}})}
 if(!stepping)requestAnimationFrame(frame)
}
launch()
