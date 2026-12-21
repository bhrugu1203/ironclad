import * as T from 'three'
import {hash,inside,area,SEA} from './map.js'
import {Batch} from './batch.js'
import {facadeMaterial,HOLES} from './facade.js'

// Structural damage for the streamed city. A building stays part of its
// neighbourhood's single draw call until something hits it. Then it gets its
// own mesh with floors, a core and partitions, and spheres are carved out of
// it. When a storey loses too much of its frame, everything above comes down.
const V=T.Vector3,UP=new V(0,1,0),{min,max,abs,sin,cos,hypot,PI}=Math
const clamp=(x,a,b)=>max(a,min(b,x)),spin=()=>Math.random()*2-1,rand=Math.random
const KEEP=56,THICK=.36
const about=(p,s)=>{
  let x=0,z=0
  for(const a of p){x+=a[0];z+=a[1]}
  x/=p.length;z/=p.length
  return p.map(a=>[x+(a[0]-x)*s,z+(a[1]-z)*s])
}
const centre=p=>[p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length]
// The same storey height the facade shader derives from the seed byte.
export function storeyOf(style,seed){
  const s=Math.floor(seed*255.9)/255,t=(s*41.7+.11)%1
  return style===0||style===4?3.95:3.35+.4*t
}
export function edgeDistance(p,x,z){
  let best=Infinity
  for(let i=0,j=p.length-1;i<p.length;j=i++){
    const a=p[j],b=p[i],ex=b[0]-a[0],ez=b[1]-a[1],l=ex*ex+ez*ez
    const t=l?clamp(((x-a[0])*ex+(z-a[1])*ez)/l,0,1):0
    best=min(best,hypot(a[0]+ex*t-x,a[1]+ez*t-z))
  }
  return best
}
// Points that stand for the frame of one storey: the wall columns carry most
// of the load and a grid inside stands for the core.
export function frameOf(p){
  const out=[]
  for(let i=0,j=p.length-1;i<p.length;j=i++){
    const a=p[j],b=p[i],l=hypot(b[0]-a[0],b[1]-a[1]),n=clamp(Math.round(l/4),1,24)
    for(let k=0;k<n;k++)out.push([a[0]+(b[0]-a[0])*(k+.5)/n,a[1]+(b[1]-a[1])*(k+.5)/n,l/n])
  }
  const wall=out.reduce((s,q)=>s+q[2],0),c=centre(p),inner=[]
  for(const s of [.25,.6])for(const q of about(p,s))if(inside(p,q[0],q[1]))inner.push([q[0],q[1],1])
  if(inside(p,...c))inner.push([c[0],c[1],2])
  const core=inner.reduce((s,q)=>s+q[2],0)||1
  for(const q of out)q[2]*=.78/wall
  for(const q of inner)out.push([q[0],q[1],q[2]*.22/core])
  return out
}
export function strength(frame,y,holes){
  let lost=0,all=0,lx=0,lz=0,kx=0,kz=0
  for(const [x,z,w] of frame){
    all+=w
    let gone=false
    for(const h of holes)if((h.x-x)**2+(h.y-y)**2+(h.z-z)**2<h.w*h.w){gone=true;break}
    if(gone){lost+=w;lx+=x*w;lz+=z*w}else{kx+=x*w;kz+=z*w}
  }
  const kept=all-lost
  return {lost:lost/all,x:lost?lx/lost-(kept?kx/kept:lx/lost):0,z:lost?lz/lost-(kept?kz/kept:lz/lost):0}
}
// Is this point of a wall or floor already blown out?
export function open(holes,x,y,z,k){
  for(const h of holes){const r=h.w*k;if((h.x-x)**2+(h.y-y)**2+(h.z-z)**2<r*r)return true}
  return false
}
// Fold a new blast into the list without ever exceeding the shader's budget.
export function carve(holes,h){
  for(const o of holes){
    const d=hypot(o.x-h.x,o.y-h.y,o.z-h.z)
    if(d+h.w<=o.w*1.02){o.heat=1;o.w+=h.w*.05;return o}
    if(d<o.w*.42&&abs(o.w-h.w)<o.w*.6){
      const t=.3;o.x+=(h.x-o.x)*t;o.y+=(h.y-o.y)*t;o.z+=(h.z-o.z)*t
      o.w=min(max(o.w,(d+o.w+h.w)/2),max(o.w,h.w)+1.3);o.heat=1
      return o
    }
  }
  for(let i=holes.length-1;i>=0;i--){const o=holes[i];if(hypot(o.x-h.x,o.y-h.y,o.z-h.z)+o.w<h.w)holes.splice(i,1)}
  if(holes.length>=HOLES)holes.splice(holes.reduce((m,o,i)=>o.w<holes[m].w?i:m,0),1)
  h.heat=1;holes.push(h)
  return h
}

function dust(scene,climate){
  const N=640,g=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(2,2)
  g.index=q.index;g.setAttribute('position',q.attributes.position)
  const at=new T.InstancedBufferAttribute(new Float32Array(N*4),4),kind=new T.InstancedBufferAttribute(new Float32Array(N*3),3)
  at.setUsage(T.DynamicDrawUsage);kind.setUsage(T.DynamicDrawUsage)
  g.setAttribute('at',at);g.setAttribute('kind',kind);g.instanceCount=0
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{dusk:climate.dusk},
    vertexShader:`attribute vec4 at;attribute vec3 kind;varying vec2 v;varying vec3 k;varying float depth;
    void main(){v=position.xy;k=kind;vec4 p=viewMatrix*vec4(at.xyz,1.);float a=kind.y*6.283,c=cos(a),s=sin(a);
      p.xy+=mat2(c,s,-s,c)*position.xy*at.w;depth=-p.z/at.w;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`uniform float dusk;varying vec2 v;varying vec3 k;varying float depth;
    float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}
    float n(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(a),h(a+vec2(1,0)),f.x),mix(h(a+vec2(0,1)),h(a+1.),f.x),f.y);}
    void main(){float r=length(v);if(r>1.)discard;
      vec2 p=v*2.1+k.y*37.;float c=n(p)*.55+n(p*2.3)*.3+n(p*5.1)*.15;
      float a=smoothstep(1.,.15,r+.55*(c-.45))*k.x*smoothstep(.25,1.3,depth);
      vec3 tone=mix(vec3(.24,.205,.17),vec3(.66,.58,.49),clamp(c*.9+v.y*.22+.12,0.,1.))*mix(1.,.3,dusk);
      tone=mix(tone,vec3(.05,.047,.046),k.z);
      gl_FragColor=vec4(tone,min(.93,a*1.25));
      #include <colorspace_fragment>
    }`})
  const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=7;mesh.name='Collapse dust';scene.add(mesh)
  const list=[];let next=0
  return {
    puff(p,v,size,life,strength=.7,soot=0){
      const e={x:p.x,y:p.y,z:p.z,vx:v.x,vy:v.y,vz:v.z,size,life,t:0,a:strength,r:rand(),soot}
      if(list.length<N)list.push(e);else list[next++%N]=e
    },
    update(dt){
      for(let i=list.length-1;i>=0;i--){
        const e=list[i];e.t+=dt
        if(e.t>=e.life){list[i]=list.at(-1);list.pop();continue}
        const k=Math.exp(-dt*1.25);e.vx*=k;e.vz*=k;e.vy=e.vy*k+dt*.5
        e.x+=e.vx*dt;e.y=max(e.size*.1,e.y+e.vy*dt);e.z+=e.vz*dt
      }
      list.forEach((e,i)=>{
        const f=e.t/e.life
        at.setXYZW(i,e.x,e.y,e.z,e.size*(.45+1.25*Math.sqrt(f)))
        kind.setXYZ(i,e.a*min(1,f*9)*(1-f)**1.35,e.r,e.soot)
      })
      g.instanceCount=list.length;mesh.visible=list.length>0
      if(list.length)at.needsUpdate=kind.needsUpdate=true
    },
    clear(){list.length=0;g.instanceCount=0}
  }
}
function boulders(scene,ground){
  const N=2600,g=new T.BoxGeometry(1,1,1,2,1,2).toNonIndexed(),p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=Math.round(x*2)*7+Math.round(y*2)*13+Math.round(z*2)*29
    p.setXYZ(i,x*(.72+.5*hash(k,1)),y*(.7+.55*hash(k,2)),z*(.72+.5*hash(k,3)))
  }
  g.computeVertexNormals()
  const mesh=new T.InstancedMesh(g,new T.MeshStandardMaterial({roughness:.95,envMapIntensity:.5}),N)
  mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(N*3),3)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.count=0;mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.name='Collapse rubble';scene.add(mesh)
  const o=new T.Object3D(),tint=new T.Color(),tones=[0x8c857a,0x6f6a64,0x9a9184,0x5b4a42,0x7a4d3e,0x48484a,0x3a3b3f]
  const live=new Map();let next=0
  function add(x,y,z,s,v=null){
    const i=next++%N
    live.delete(i);mesh.count=min(N,max(mesh.count,i+1))
    const thin=.18+rand()*.4,e={x,y,z,sx:s,sy:s*thin,sz:s*(.5+rand()*.7),a:spin()*(v?PI:.55),b:rand()*6.3,c:spin()*(v?PI:.55)}
    mesh.setColorAt(i,tint.setHex(tones[Math.floor(rand()*tones.length)]).multiplyScalar(.75+.4*rand()))
    if(v)live.set(i,Object.assign(e,{vx:v.x,vy:v.y,vz:v.z,w:spin()*5,u:spin()*5}))
    set(i,e);mesh.instanceColor.needsUpdate=true
  }
  function set(i,e){o.position.set(e.x,e.y,e.z);o.rotation.set(e.a,e.b,e.c);o.scale.set(e.sx,e.sy,e.sz);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);mesh.instanceMatrix.needsUpdate=true}
  return {add,update(dt){
    for(const [i,e] of live){
      e.vy-=22*dt;e.x+=e.vx*dt;e.y+=e.vy*dt;e.z+=e.vz*dt;e.a+=e.w*dt;e.c+=e.u*dt
      const floor=ground(e.x,e.z)
      if(e.y<floor+e.sy*.45){
        e.y=floor+e.sy*.45
        if(floor<=SEA||e.vy>-5){if(floor<=SEA)e.y=-60;e.a=spin()*.3;e.c=spin()*.3;live.delete(i)}
        else{e.vy*=-.28;e.vx*=.55;e.vz*=.55;e.w*=.5;e.u*=.5}
      }
      set(i,e)
    }
  },clear(){live.clear();mesh.count=next=0}}
}

export function wrecks({scene,root,map,uniforms,facade,detail,blockOf,ground}){
  const climate=scene.userData.climate,wounds=[],bodies=[]
  const smoke=dust(root,climate),rocks=boulders(root,ground)
  const events={collapse(){},impact(){},tally(){}}
  const material=(w,lo=-99,hi=1e4)=>facadeMaterial(uniforms,{nHole:w.uHole,nHeat:w.uHeat,nHoles:w.uCount,nOrigin:w.uOrigin,nCut:{value:new T.Vector2(lo,hi)}})
  const skin=()=>({uHole:{value:Array.from({length:HOLES},()=>new T.Vector4())},uHeat:{value:new Float32Array(HOLES)},uCount:{value:0},uOrigin:{value:new V()}})
  const place=mesh=>{mesh.receiveShadow=true;mesh.frustumCulled=false;root.add(mesh);return mesh}
  {
    // Compile the damaged facade during loading instead of at the first shot.
    const b=new Batch();b.wall([0,0],[1,0],0,1,1,.5)
    const m=place(new T.Mesh(b.build(),material(skin())));m.visible=false;m.name='Damage warm-up'
  }
  function interior(b,solid,style,seed){
    const {poly:p,y0,y1}=solid,storey=storeyOf(style,seed),size=abs(area(p)),floors=[]
    if(size<36||y1-y0<5)return floors
    const slab=about(p,1-min(.04,.5/Math.sqrt(size)))
    for(let k=Math.ceil((y0-.9)/storey+.02);;k++){
      const y=.9+k*storey
      if(y>y1-1.8)break
      if(y-y0<1.2)continue
      b.prism(slab,y-THICK,y,11,hash(k,Math.round(p[0][0])),{floor:true,roof:11});floors.push(y)
    }
    const c=centre(p)
    if(p.length<11&&inside(p,...c)){
      b.prism(about(p,.27),y0,y1-1,11,.2,{roof:11})
      const n=p.length,mid=i=>[(p[i][0]+p[(i+1)%n][0])/2,(p[i][1]+p[(i+1)%n][1])/2]
      for(const i of [0,1]){const a=mid(i),d=mid((i+(n>>1))%n);if(size>90)b.wall(a,d,y0,y1-1.2,11,.7+.1*i)}
    }
    return floors
  }
  function wound(e){
    if(e.wound)return e.wound
    const first=e.tiers[0],[cx,cz]=e.site??centre(first.poly)
    const w={e,x:cx,z:cz,H:max(...e.tiers.map(t=>t.y1)),holes:[],was:e.tiers.map(t=>[t.y0,t.y1]),meshes:[],state:'standing',harm:0,...skin(),at:performance.now()}
    w.uOrigin.value.set(cx,0,cz)
    const b=new Batch(cx,cz),seed=hash(e.seed,20)
    if(!e.site){
      for(const t of e.tiers)b.prism(t.poly,t.y0,t.y1,e.style,seed,{shade:map.shade})
      for(const s of e.screens||[])b.wall(...s)
      if(e.area>150&&e.h>9)detail(b,e,e.tiers.at(-1))
    }
    for(const t of e.tiers){t.floors=interior(b,t,e.style,seed);t.frame=frameOf(t.poly);t.wound=w}
    w.material=material(w)
    if(b.count)w.meshes.push(place(new T.Mesh(b.build(),w.material)))
    if(e.site)w.meshes.push(place(new T.Mesh(e.mesh.geometry,w.material)))
    for(const m of w.meshes)m.position.set(cx,0,cz)
    hide(e,true)
    e.wound=w;wounds.push(w)
    if(wounds.length>KEEP){
      const old=wounds.find(o=>o!==w&&o.state!=='falling'&&hypot(o.x-cx,o.z-cz)>700)
      if(old)heal(old)
    }
    return w
  }
  // Take the intact shell out of the shared neighbourhood mesh, or put it back.
  function hide(e,on){
    e.hidden=on
    if(e.site){e.mesh.visible=!on;return}
    const k=blockOf(e)
    for(const [mesh,range,name] of [[k.mesh,e.span,'saved'],[k.detail,e.trim,'savedTrim']])if(mesh&&range&&range[1]>range[0]){
      const index=mesh.geometry.index
      if(on&&!e[name]){e[name]=index.array.slice(...range);index.array.fill(0,...range)}
      else if(!on&&e[name]){index.array.set(e[name],range[0]);e[name]=null}
      index.addUpdateRange(range[0],range[1]-range[0]);index.needsUpdate=true
    }
  }
  function heal(w){
    for(let i=bodies.length-1;i>=0;i--)if(bodies[i].w===w){drop(bodies[i]);bodies.splice(i,1)}
    for(const m of w.meshes){root.remove(m);if(m.geometry!==w.e.mesh?.geometry)m.geometry.dispose()}
    if(w.mound){root.remove(w.mound);w.mound.geometry.dispose()}
    w.material.dispose()
    w.e.tiers.forEach((t,i)=>{[t.y0,t.y1]=w.was[i];t.wound=null})
    w.e.wound=null;hide(w.e,false);wounds.splice(wounds.indexOf(w),1)
  }
  function sync(w){
    w.holes.forEach((h,i)=>{w.uHole.value[i].set(h.x-w.x,h.y,h.z-w.z,h.w);w.uHeat.value[i]=h.heat})
    w.uCount.value=w.holes.length
  }
  let chain=0
  function damage(p,r,dir,{only=null}={}){
    let count=0
    const hit=new Set()
    for(const s of map.solids.query(p.x-r,p.z-r,p.x+r,p.z+r)){
      const e=s.owner
      if(!e||only&&e!==only||s.y1<p.y-r||s.y0>p.y+r||p.x<s.x0-r||p.x>s.x1+r||p.z<s.z0-r||p.z>s.z1+r)continue
      if(e.wound&&e.wound.state!=='standing')continue
      if(!inside(s.poly,p.x,p.z)&&edgeDistance(s.poly,p.x,p.z)>r*.85)continue
      hit.add(e)
    }
    for(const e of hit){
      const w=wound(e)
      carve(w.holes,{x:p.x,y:p.y,z:p.z,w:max(2.2,r)});sync(w);w.hot=1
      w.at=performance.now()
      count++;events.tally(min(e.area,r*r*3),0)
      check(w,p,r,dir)
    }
    return count
  }
  function check(w,p,r,dir){
    if(w.state!=='standing')return
    let worst=null
    for(let i=-2;i<=2;i++){
      const y=clamp(p.y+i*r*.36,1.2,w.H-1)
      let t=null
      for(const s of w.e.tiers)if(s.y0<=y&&s.y1>=y&&(!t||s.x1-s.x0>t.x1-t.x0))t=s
      if(!t)continue
      const f=strength(t.frame,y,w.holes),width=min(t.x1-t.x0,t.z1-t.z0),lean=hypot(f.x,f.z)/max(6,width)
      const limit=w.H<12?.34:.43-.08*min(1,lean)
      if(f.lost>limit&&(!worst||f.lost-limit>worst.over))worst={y,t,f,over:f.lost-limit,lean,width}
    }
    if(worst&&w.H-worst.y>2)bring(w,worst,dir)
  }
  function bring(w,{y,t,f,lean,width},dir){
    if(chain>2)return
    const rise=w.H-y,d=new V(f.x,0,f.z)
    if(d.lengthSq()<.5&&dir)d.set(dir.x,0,dir.z)
    if(d.lengthSq()<.01)d.set(spin(),0,spin())
    d.normalize()
    w.state='falling';w.cut=y
    const topple=rise/width>1.25&&(lean>.09||y>w.H*.4)||y>w.H*.62
    for(const s of w.e.tiers)if(s.y0>=y-1)s.y0=s.y1=-900;else if(s.y1>y)s.y1=y
    const body=(lo,hi)=>{
      const m=material(w,lo,hi),meshes=w.meshes.map(o=>place(new T.Mesh(o.geometry,m)))
      return {w,lo,hi,material:m,meshes,width,pivot:new V(),world:new V(),q:new T.Quaternion(),axis:new V(d.z,0,-d.x),d,angle:0,rate:0,vel:new V(),age:0,next:0,strikes:0}
    }
    w.material.wound.nCut.value.y=y
    const b=body(y,1e4);b.kind=topple?'topple':'crush'
    if(topple){
      let reach=0
      const c=centre(t.poly)
      for(const q of t.poly)reach=max(reach,(q[0]-c[0])*d.x+(q[1]-c[1])*d.z)
      b.world.set(c[0]+d.x*reach*.7,y,c[1]+d.z*reach*.7);b.pivot.copy(b.world);b.pivot.x-=w.x;b.pivot.z-=w.z;b.rate=.1
    }else{b.world.set(w.x,0,w.z);w.drop=0;w.speed=2}
    bodies.push(b);pose(b)
    const p=new V(w.x,y,w.z)
    events.tally(w.e.area,1);events.collapse(p,width,'release',rise)
    ringOf(p,t.poly,y,1+width*.05,.8)
  }
  function ringOf(p,poly,y,power,strength){
    const n=min(34,16+Math.round(poly.length*1.5))
    for(let i=0;i<n;i++){
      const a=poly[i%poly.length],b=poly[(i+1)%poly.length],t=rand(),x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t
      const v=new V(x-p.x,0,z-p.z).normalize().multiplyScalar(6+9*rand()+power*2);v.y=1+3*rand()
      smoke.puff({x,y:y+spin()*2,z},v,4+power*2.4*(.6+rand()),2.6+2.4*rand(),strength,rand()<.18?.5:0)
      if(rand()<.6)rocks.add(x,y,z,.6+2*rand(),v.clone().multiplyScalar(.9))
    }
  }
  function pose(b){
    b.q.setFromAxisAngle(b.axis,b.angle)
    const off=b.pivot.clone().applyQuaternion(b.q)
    for(const m of b.meshes){m.quaternion.copy(b.q);m.position.copy(b.world).sub(off)}
  }
  const drop=b=>{for(const m of b.meshes)root.remove(m);b.material.dispose()}
  const worldAt=(b,local)=>local.clone().sub(b.pivot).applyQuaternion(b.q).add(b.world)
  function split(b){
    const w=b.w,top=w.H,rise=top-b.lo,n=clamp(Math.ceil(rise/38),1,5)
    for(let i=0;i<n;i++){
      const lo=b.lo+rise*i/n,hi=i===n-1?1e4:b.lo+rise*(i+1)/n,m=material(w,lo,hi)
      const c=new V(0,(lo+min(hi,top))/2,0),at=worldAt(b,c)
      const arm=at.clone().sub(b.world),vel=b.axis.clone().multiplyScalar(b.rate).cross(arm)
      bodies.push({...b,kind:'free',material:m,meshes:w.meshes.map(o=>place(new T.Mesh(o.geometry,m))),lo,hi,half:(min(hi,top)-lo)/2,
        pivot:c,world:at,q:new T.Quaternion(),axis:b.axis.clone().add(new V(spin(),0,spin()).multiplyScalar(.12)).normalize(),vel,rate:b.rate*(1+.35*spin()),angle:b.angle,age:0,next:rand()*.1,down:0})
      pose(bodies.at(-1))
    }
    drop(b)
  }
  // Whatever a falling section sweeps through takes the hit as well.
  function sweep(b,p,r){
    if(b.strikes>7||chain>1)return
    for(const s of map.solids.query(p.x-1,p.z-1,p.x+1,p.z+1)){
      if(!s.owner||s.owner===b.w.e||p.y>s.y1||p.y<s.y0||!inside(s.poly,p.x,p.z))continue
      b.strikes++;chain++
      const v=b.vel.lengthSq()>1?b.vel.clone().normalize():b.d.clone()
      damage(p,r,v,{only:s.owner});chain--
      events.impact(p,r)
      for(let i=0;i<5;i++)smoke.puff(p,new V(spin()*9,2+rand()*5,spin()*9),r*(.7+rand()*.5),2.5+rand()*2,.75)
      return
    }
  }
  function heap(w){
    const e=w.e,s=e.tiers[0],[cx,cz]=centre(s.poly),h=clamp(1.6+w.H*.055,2,13),b=new Batch(cx,cz)
    const tier=(k,y)=>about(s.poly,k).map(([x,z],i)=>[x+spin()*k*1.2,y*(.7+.5*hash(i,Math.round(k*9+cx))),z+spin()*k*1.2]).reverse()
    const poly=area(s.poly)<0
    const rings=[tier(1.06,0).map(q=>[q[0],-.1,q[2]]),tier(.86,h*.45),tier(.55,h*.8),tier(.2,h),tier(.01,h)]
    b.loft(poly?rings.map(r=>r.reverse()):rings,6,.12)
    w.mound=new T.Mesh(b.build(),facade);w.mound.position.set(cx,0,cz);w.mound.receiveShadow=true;root.add(w.mound)
    const n=clamp(Math.round(e.area/11),16,170),big=clamp(Math.sqrt(e.area)*.13,1.4,5.5)
    for(let i=0,made=0;made<n&&i<n*6;i++){
      const x=s.x0-3+(s.x1-s.x0+6)*rand(),z=s.z0-3+(s.z1-s.z0+6)*rand(),k=inside(s.poly,x,z)?min(1,edgeDistance(s.poly,x,z)/max(4,Math.sqrt(e.area)*.3)):0
      if(!k&&rand()<.6)continue
      rocks.add(x,h*(.25+.7*k)*k+.2,z,big*(.5+rand()**2*1.5));made++
    }
    for(const t of e.tiers){t.wound=null;t.y0=t.y1=-900}
    s.y0=0;s.y1=h*.55
    for(const m of w.meshes)m.visible=false
    w.state='rubble'
    events.collapse(new V(cx,.5,cz),min(s.x1-s.x0,s.z1-s.z0),'ground',w.H)
  }
  function crush(b,dt){
    const w=b.w,old=b.w.cut
    w.speed=min(46,w.speed+dt*(9+w.H*.045));w.drop+=w.speed*dt;w.cut=max(0,w.cut-w.speed*dt)
    b.world.y=-w.drop;b.angle=min(.07,w.drop/w.H*.09);pose(b)
    w.material.wound.nCut.value.y=w.cut
    for(const s of w.e.tiers)if(s.y1>0)s.y1=min(s.y1,max(.1,w.cut))
    b.next-=dt
    if(b.next<=0){
      b.next=.11
      const t=w.e.tiers[0],y=max(1,w.cut)
      ringOf(new V(w.x,y,w.z),t.poly,y,2+b.width*.06,.85)
      if(old>0&&w.cut<=0||rand()<.25)events.collapse(new V(w.x,y,w.z),b.width,'crush',w.H)
    }
    if(w.drop>w.H*.94){drop(b);heap(w);return true}
  }
  function topple(b,dt){
    const rise=b.w.H-b.lo
    b.rate+=dt*24/max(14,rise)*sin(b.angle+.06);b.angle+=b.rate*dt;pose(b)
    b.next-=dt
    if(b.next<=0){
      b.next=.13
      const base=b.world.clone();base.y+=spin()*2
      for(let i=0;i<4;i++){
        const at=base.clone().add(new V(spin()*b.width*.55,spin()*4,spin()*b.width*.55))
        smoke.puff(at,new V(spin()*8,1+rand()*3,spin()*8),6+b.width*.2,3.4,.9,rand()<.3?.45:0)
      }
      smoke.puff(worldAt(b,new V(spin()*b.width*.5,b.lo+rise*rand(),spin()*b.width*.5)),new V(spin()*2,0,spin()*2),5+b.width*.12,2.4,.45)
      rocks.add(base.x+spin()*b.width*.4,base.y,base.z+spin()*b.width*.4,.8+2*rand(),new V(spin()*8,3*rand(),spin()*8))
      for(const k of [.55,.95])sweep(b,worldAt(b,new V(b.d.x*b.width*.45,b.lo+rise*k,b.d.z*b.width*.45)),6+b.width*.14)
    }
    if(b.angle>.42){
      split(b)
      if(b.w.cut>2){b.w.state='standing';for(const h of b.w.holes)h.heat=.6}else heap(b.w)
      return true
    }
  }
  function free(b,dt){
    b.vel.y-=17*dt;b.world.addScaledVector(b.vel,dt);b.angle+=b.rate*dt
    const flat=abs(cos(b.angle)),low=b.world.y-b.half*flat-b.width*.4*abs(sin(b.angle)),floor=ground(b.world.x,b.world.z)
    b.next-=dt
    if(low<floor){
      if(!b.down){
        b.down=1e-4
        events.collapse(new V(b.world.x,max(floor,.5),b.world.z),b.width,'ground',b.half*2)
        const n=24
        for(let i=0;i<n;i++){
          const a=i/n*2*PI+spin()*.2,v=new V(cos(a),0,sin(a)).multiplyScalar(14+16*rand());v.y=1+4*rand()
          smoke.puff({x:b.world.x+cos(a)*b.width*.3,y:floor+3,z:b.world.z+sin(a)*b.width*.3},v,8+b.width*.24,4+3*rand(),.9)
          rocks.add(b.world.x,floor+4,b.world.z,1+3*rand(),v.clone().multiplyScalar(.8).setY(7+10*rand()))
        }
      }
      b.down+=dt
      b.vel.x*=Math.exp(-3*dt);b.vel.z*=Math.exp(-3*dt);b.vel.y=max(b.vel.y,-13-b.half*.2);b.rate*=Math.exp(-1.6*dt)
    }else if(b.next<=0){
      b.next=.15
      for(const k of [-1,0,1])smoke.puff(worldAt(b,new V(spin()*b.width*.4,b.pivot.y+b.half*k,spin()*b.width*.4)),new V(spin()*4,1,spin()*4),5+b.width*.17,3,.7)
      for(const k of [-.8,.8])sweep(b,worldAt(b,new V(0,b.pivot.y+b.half*k,0)),5+b.width*.13)
    }
    pose(b)
    if(b.down>.35&&b.world.y<floor-b.width*.25||b.age>16){
      drop(b)
      if(floor>SEA)for(let i=0;i<12+b.width*.6;i++){
        const l=spin()*b.half,s=spin()*b.width*.45,k=1-abs(s)/(b.width*.6)
        rocks.add(b.world.x+b.d.x*l-b.d.z*s,floor+.3+k*2.4*rand(),b.world.z+b.d.z*l+b.d.x*s,1.2+3.6*rand()**1.5)
      }
      return true
    }
  }
  function update(dt){
    for(let i=bodies.length-1;i>=0;i--){
      const b=bodies[i];b.age+=dt
      if((b.kind==='crush'?crush:b.kind==='topple'?topple:free)(b,dt))bodies.splice(bodies.indexOf(b),1)
    }
    for(const w of wounds)if(w.hot){
      let hot=0
      for(const h of w.holes){h.heat*=Math.exp(-dt*.16);hot=max(hot,h.heat)}
      if(w.state==='standing'&&rand()<dt*2.2*hot){
        const h=w.holes[Math.floor(rand()*w.holes.length)]
        if(h.w<30)smoke.puff(h,new V(spin()*2,3+2*rand(),spin()*2),h.w*.7,4+2*rand(),.4*h.heat+.1,.75)
      }
      if(hot<.02)w.hot=0
      sync(w)
    }
    smoke.update(dt);rocks.update(dt)
  }
  return {damage,update,events,strength:e=>e.wound,
    // Walls that are already open let the pilot and the shots pass.
    get active(){return bodies.length},
    get stats(){return {wounds:wounds.length,falling:bodies.length,rubble:wounds.filter(w=>w.state==='rubble').length}},
    reset(){while(wounds.length)heal(wounds.at(-1));smoke.clear();rocks.clear();chain=0}}
}
