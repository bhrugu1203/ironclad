import * as T from 'three'
import {parse,buildMap,Grid,CHUNK,LIMITS,SEA,reserved,inCore,hash,inside,SUN} from './map.js'
import {Batch,rect,ring} from './batch.js'
import {facadeMaterial,groundMaterial} from './facade.js'
import {painter} from './paint.js'
import {landmarks} from './landmarks.js'
import {traffic} from './traffic.js'
import {wrecks} from './wreck.js'

const BLOCK=1024,V=T.Vector3
export async function decodeMap(){
  const text=document.getElementById('nyc').textContent.trim(),raw=atob(text),packed=new Uint8Array(raw.length)
  for(let i=0;i<raw.length;i++)packed[i]=raw.charCodeAt(i)
  const stream=new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))
  return buildMap(parse(new Uint8Array(await new Response(stream).arrayBuffer())))
}
// Highway decks climb away from every junction with a street on the ground.
function overpasses(map){
  const key=p=>Math.round(p[0]*2)+','+Math.round(p[1]*2),nodes=new Map()
  const spans=map.roads.filter(r=>r.bridge)
  const node=p=>{const k=key(p);let n=nodes.get(k);if(!n)nodes.set(k,n={d:Infinity,links:[]});return n}
  for(const r of spans)for(let i=1;i<r.points.length;i++){
    const a=node(r.points[i-1]),b=node(r.points[i]),l=Math.hypot(r.points[i][0]-r.points[i-1][0],r.points[i][1]-r.points[i-1][1])
    a.links.push([b,l]);b.links.push([a,l])
  }
  const queue=[]
  for(const r of map.roads)if(!r.bridge)for(const p of [r.points[0],r.points.at(-1)]){const n=nodes.get(key(p));if(n&&n.d){n.d=0;queue.push(n)}}
  for(let i=0;i<queue.length;i++)for(const [m,l] of queue[i].links)if(queue[i].d+l<m.d-.01){m.d=queue[i].d+l;queue.push(m)}
  const out=[]
  for(const r of spans){
    r.over=true
    for(let i=1;i<r.points.length;i++){
      const a=r.points[i-1],b=r.points[i],h=p=>Math.min(9,.35+.075*Math.min(400,node(p).d)),x=(a[0]+b[0])/2,z=(a[1]+b[1])/2
      if(reserved(x,z,14))continue
      const l=Math.hypot(b[0]-a[0],b[1]-a[1])
      if(l<.5)continue
      const u=(h(a)+h(b))/2
      out.push({a,b,x,z,l,w:r.width,ya:h(a),yb:h(b)})
      if(u>1.2)map.solid(rect(x,z,l,r.width,Math.atan2(b[1]-a[1],b[0]-a[0])),u-.9,u)
    }
  }
  return out
}
export function newYork(scene,map){
  const climate=scene.userData.climate,wet=(x,z)=>!inCore(x,z)&&(reserved(x,z)||!map.land(x,z))
  const uniforms={nycDusk:climate.dusk,nycTime:climate.clock,nycWet:climate.wetness,nycSnow:climate.cover,nycTiles:{value:null},nycTileArea:{value:new T.Vector4()}}
  const facade=facadeMaterial(uniforms),root=new T.Group();root.name='New York City';scene.add(root)
  const decks=overpasses(map),sights=landmarks(map)
  // Neighbourhoods -----------------------------------------------------------
  const blocks=new Map(),slot=(x,z)=>{
    const i=Math.floor(x/BLOCK),j=Math.floor(z/BLOCK),k=i+','+j
    let b=blocks.get(k)
    if(!b)blocks.set(k,b={i,j,x:(i+.5)*BLOCK,z:(j+.5)*BLOCK,buildings:[],decks:[],rails:[],shore:[]})
    return b
  }
  for(const b of map.buildings)slot((b.x0+b.x1)/2,(b.z0+b.z1)/2).buildings.push(b)
  for(const d of decks)slot(d.x,d.z).decks.push(d)
  for(const r of new Set([...map.railGrid.cells.values()].flat()))for(let i=1;i<r.points.length;i++){
    const a=r.points[i-1],b=r.points[i],x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,l=Math.hypot(b[0]-a[0],b[1]-a[1])
    if(l<1||reserved(x,z,12))continue
    slot(x,z).rails.push({a,b,x,z,l});map.solid(rect(x,z,l,r.width+1,Math.atan2(b[1]-a[1],b[0]-a[0])),7.4,8.6)
  }
  for(const e of new Set([...map.shoreGrid.cells.values()].flat())){
    const x=(e.a[0]+e.b[0])/2,z=(e.a[1]+e.b[1])/2
    if(!inCore(x,z)&&x>LIMITS.x0&&x<LIMITS.x1&&z>LIMITS.z0&&z<LIMITS.z1)slot(x,z).shore.push(e)
  }
  function detail(d,b,tier){
    const id=Math.round(b.x0*3+b.z0*7),top=tier.y1,p=tier.poly
    const cx=p.reduce((s,q)=>s+q[0],0)/p.length,cz=p.reduce((s,q)=>s+q[1],0)/p.length
    const spot=n=>{
      const q=p[Math.floor(hash(id,n)*p.length)],t=.25+.45*hash(id,n+40)
      return [cx+(q[0]-cx)*t,cz+(q[1]-cz)*t]
    }
    const long=p.reduce((s,q,i)=>{const r=p[(i+1)%p.length],l=Math.hypot(r[0]-q[0],r[1]-q[1]);return l>s.l?{l,a:Math.atan2(r[1]-q[1],r[0]-q[0])}:s},{l:0,a:0})
    const n=Math.min(4,1+Math.floor(b.area/700))
    for(let i=0;i<n;i++){
      const [x,z]=i?spot(i):[cx,cz],s=Math.min(9,2.4+Math.sqrt(b.area)*(.05+.1*hash(id,i+9)))
      if(!inside(p,x,z))continue
      d.prism(rect(x,z,s,s*(.5+.6*hash(id,i+19)),long.a),top,top+2.2+2.6*hash(id,i+29),6,hash(id,i+3))
    }
    // Timber water tanks on the prewar roofs.
    if(b.style>=1&&b.style<4&&b.h>19&&b.h<130&&hash(id,60)<.4){
      const [x,z]=spot(6),r=1.7+.5*hash(id,61)
      if(inside(p,x,z)){
        for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]])d.beam([x+u*r*.7,top,z+v*r*.7],[x+u*r*.7,top+3.6,z+v*r*.7],.2,7,.4)
        d.tube([x,top+3.5,z],[x,top+7.4,z],r,r*.95,10,7,.7);d.tube([x,top+7.4,z],[x,top+9,z],r*1.08,.06,10,7,.4)
      }
    }
  }
  function build(k){
    const b=new Batch(k.x,k.z),d=new Batch(k.x,k.z),shade=map.shade
    for(const e of k.shore)for(const [p,q] of [[e.a,e.b],[e.b,e.a]])b.wall(p,q,-7,0,6,.25)
    for(const e of k.decks){
      const nx=-(e.b[1]-e.a[1])/e.l*e.w/2,nz=(e.b[0]-e.a[0])/e.l*e.w/2,dx=(e.b[0]-e.a[0])/e.l*.4,dz=(e.b[1]-e.a[1])/e.l*.4
      const A=[e.a[0]-dx,e.a[1]-dz],B=[e.b[0]+dx,e.b[1]+dz]
      const p=[[A[0]-nx,e.ya,A[1]-nz],[B[0]-nx,e.yb,B[1]-nz],[B[0]+nx,e.yb,B[1]+nz],[A[0]+nx,e.ya,A[1]+nz]],lo=p.map(v=>[v[0],v[1]-1,v[2]])
      b.tri(p[0],p[2],p[1],6,.02);b.tri(p[0],p[3],p[2],6,.02);b.tri(lo[0],lo[1],lo[2],6,.4);b.tri(lo[0],lo[2],lo[3],6,.4)
      for(const [m,n,t] of [[0,1,1],[2,3,1]]){
        const h=v=>[v[0],v[1]+.9,v[2]]
        b.tri(lo[m],h(p[m]),h(p[n]),6,.6);b.tri(lo[m],h(p[n]),lo[n],6,.6);b.tri(lo[m],h(p[n]),h(p[m]),6,.6);b.tri(lo[m],lo[n],h(p[n]),6,.6)
      }
      if((e.ya+e.yb)/2>4&&e.l>9)b.beam([e.x,-6,e.z],[e.x,(e.ya+e.yb)/2-.8,e.z],1.5,6,.6)
    }
    for(const e of k.rails){
      const yaw=Math.atan2(e.b[1]-e.a[1],e.b[0]-e.a[0])
      b.prism(rect(e.x,e.z,e.l+.3,6,yaw),7.4,8.5,7,.5,{floor:true})
      const n=Math.max(1,Math.round(e.l/17))
      for(let i=0;i<n;i++)for(const s of [-1,1]){
        const t=(i+.5)/n,x=e.a[0]+(e.b[0]-e.a[0])*t-Math.sin(yaw)*s*2.6,z=e.a[1]+(e.b[1]-e.a[1])*t+Math.cos(yaw)*s*2.6
        b.beam([x,-5,z],[x,7.5,z],.45,7,.5)
      }
    }
    k.base=b.count
    k.buildings.sort((m,n)=>n.h-m.h)
    let far=-1
    for(const e of k.buildings){
      if(far<0&&e.h<22)far=b.count
      const from=b.count,trim=d.count
      e.tiers.forEach((t,i)=>b.prism(t.poly,t.y0,t.y1,e.style,hash(e.seed,20),{shade}))
      for(const s of e.screens||[])b.wall(...s)
      if(e.area>150&&e.h>9)detail(d,e,e.tiers.at(-1))
      // Where this building sits in the shared mesh, so damage can lift it out.
      e.span=[from,b.count];e.trim=[trim,d.count]
    }
    k.far=far<0?b.count:far;k.all=b.count
    if(b.count){k.mesh=new T.Mesh(b.build(),facade);k.mesh.position.set(k.x,0,k.z);k.mesh.receiveShadow=true;k.mesh.matrixAutoUpdate=false;k.mesh.updateMatrix();root.add(k.mesh)}
    if(d.count){k.detail=new T.Mesh(d.build(),facade);k.detail.position.set(k.x,0,k.z);k.detail.matrixAutoUpdate=false;k.detail.updateMatrix();root.add(k.detail)}
    k.ready=true
  }
  for(const s of sights){
    s.mesh=new T.Mesh(s.batch.build(),facade);s.mesh.position.set(s.x,0,s.z);s.mesh.receiveShadow=true;s.mesh.updateMatrix();s.mesh.matrixAutoUpdate=false;root.add(s.mesh)
    if(s.building)s.building.mesh=s.mesh
  }
  // Ground -------------------------------------------------------------------
  const paint=painter(map),region=paint.far(),W=LIMITS.x1-LIMITS.x0,H=LIMITS.z1-LIMITS.z0
  const texture=canvas=>{const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.flipY=false;return t}
  const plane=(w,h)=>{
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute([0,0,0,0,0,h,w,0,h,w,0,0],3))
    g.setAttribute('normal',new T.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3))
    g.setAttribute('uv',new T.Float32BufferAttribute([0,0,0,1,1,1,1,0],2));g.setIndex([0,1,2,0,2,3])
    return g
  }
  const landMask=texture(region)
  const horizon=new T.Mesh(plane(W,H),groundMaterial(uniforms,landMask,true))
  horizon.position.set(LIMITS.x0,-.02,LIMITS.z0);horizon.frustumCulled=false;horizon.renderOrder=2;root.add(horizon)
  const I0=Math.floor(LIMITS.x0/CHUNK),J0=Math.floor(LIMITS.z0/CHUNK),NI=Math.ceil(LIMITS.x1/CHUNK)-I0,NJ=Math.ceil(LIMITS.z1/CHUNK)-J0
  const flags=new T.DataTexture(new Uint8Array(NI*NJ),NI,NJ,T.RedFormat)
  flags.unpackAlignment=1;flags.minFilter=flags.magFilter=T.NearestFilter;flags.needsUpdate=true
  uniforms.nycTiles.value=flags;uniforms.nycTileArea.value.set(I0*CHUNK,J0*CHUNK,1/(NI*CHUNK),1/(NJ*CHUNK))
  const tiles=new Map(),tilePlane=plane(CHUNK,CHUNK)
  function drawTile(t,size){
    t.mesh?.material.map.dispose()
    const map2=texture(paint.tile(t.i,t.j,size))
    if(t.mesh)t.mesh.material.map=map2
    else{
      t.mesh=new T.Mesh(tilePlane,groundMaterial(uniforms,map2,false));t.mesh.receiveShadow=true
      t.mesh.position.set(t.i*CHUNK,0,t.j*CHUNK);t.mesh.updateMatrix();t.mesh.matrixAutoUpdate=false;t.mesh.renderOrder=1;root.add(t.mesh)
      flags.image.data[(t.j-J0)*NI+t.i-I0]=255;flags.needsUpdate=true
    }
    t.size=size
  }
  function dropTile(k,t){
    t.mesh.material.map.dispose();t.mesh.material.dispose();root.remove(t.mesh);tiles.delete(k)
    flags.image.data[(t.j-J0)*NI+t.i-I0]=0;flags.needsUpdate=true
  }
  // Trees --------------------------------------------------------------------
  const crown=(()=>{
    const g=new T.IcosahedronGeometry(1,1),p=g.attributes.position,c=new Float32Array(p.count*3),v=new V()
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i);const r=.86+.3*hash(Math.round(v.x*50)*7+Math.round(v.y*50)*13+Math.round(v.z*50)*29)
      p.setXYZ(i,v.x*r*.4,.63+v.y*r*.37,v.z*r*.4);const l=.55+.5*(v.y*.5+.5);c.set([l,l,l*.92],i*3)
    }
    const trunk=new T.CylinderGeometry(.022,.035,.4,5,1,true).toNonIndexed().translate(0,.2,0),q=trunk.attributes.position,tc=new Float32Array(q.count*3)
    for(let i=0;i<q.count;i++)tc.set([.62,.4,.33],i*3)
    const out=new T.BufferGeometry(),join=(a,b)=>{const r=new Float32Array(a.length+b.length);r.set(a);r.set(b,a.length);return r}
    const body=g.index?g.toNonIndexed():g
    out.setAttribute('position',new T.BufferAttribute(join(body.attributes.position.array,q.array),3))
    out.setAttribute('color',new T.BufferAttribute(join(c,tc),3));out.computeVertexNormals()
    // Rounder shading than the facets themselves.
    const n=out.attributes.normal,o=out.attributes.position
    for(let i=0;i<c.length/3;i++){v.set(o.getX(i),o.getY(i)-.55,o.getZ(i)).normalize().multiplyScalar(1.3).add(new V().fromBufferAttribute(n,i)).normalize();n.setXYZ(i,v.x,v.y,v.z)}
    return out
  })()
  const TREES=11000,grove=new T.InstancedMesh(crown,new T.MeshStandardMaterial({vertexColors:true,roughness:.95,envMapIntensity:.5}),TREES)
  grove.count=0;grove.frustumCulled=false;grove.receiveShadow=true;grove.instanceColor=new T.InstancedBufferAttribute(new Float32Array(TREES*3),3);root.add(grove)
  const planted=new V(1e9,0,0),dummy=new T.Object3D(),leaf=new T.Color()
  function plant(p){
    planted.copy(p);let n=0
    const R=p.y>700?0:1150,list=[]
    for(let i=Math.floor((p.x-R)/CHUNK);i<=Math.floor((p.x+R)/CHUNK);i++)for(let j=Math.floor((p.z-R)/CHUNK);j<=Math.floor((p.z+R)/CHUNK);j++)list.push([i,j,Math.hypot((i+.5)*CHUNK-p.x,(j+.5)*CHUNK-p.z)])
    if(R)for(const [i,j] of list.sort((a,b)=>a[2]-b[2]))for(const [x,z,h,s] of map.trees(i,j)){
      if(n===TREES)break
      dummy.position.set(x,-.1,z);dummy.rotation.y=s*6.28;dummy.scale.set(h*(.85+.4*s),h,h*(.85+.4*s));dummy.updateMatrix();grove.setMatrixAt(n,dummy.matrix)
      leaf.setRGB(.052+.045*s,.098+.035*s,.026+.012*s);grove.setColorAt(n++,leaf)
    }
    grove.count=n;grove.instanceMatrix.needsUpdate=grove.instanceColor.needsUpdate=true
  }
  const cars=traffic(root,map,climate.dusk)
  const ground=(x,z)=>wet(x,z)?SEA:0
  const ruin=wrecks({scene,root,map,uniforms,facade,detail,ground,
    blockOf(e){const k=slot((e.x0+e.x1)/2,(e.z0+e.z1)/2);if(!k.ready)build(k);return k}})
  // Streaming ----------------------------------------------------------------
  const order=[...blocks.values()],FAR=11500
  let sorted=new V(1e9,0,0),pending=[],cut=0
  const wanted=d=>d<420?2048:d<950?1024:256
  function stream(p,budget){
    const start=performance.now(),spare=()=>performance.now()-start<budget
    if(sorted.distanceTo(p)>300||!pending.length&&sorted.x>1e8){
      sorted.copy(p)
      for(const k of order)k.d=Math.hypot(Math.max(0,Math.abs(k.x-p.x)-BLOCK/2),Math.max(0,Math.abs(k.z-p.z)-BLOCK/2))
      pending=order.filter(k=>!k.ready&&k.d<FAR).sort((a,b)=>b.d-a.d)
    }
    while(pending.length&&spare())build(pending.pop())
    let best=null,score=Infinity
    const ci=Math.floor(p.x/CHUNK),cj=Math.floor(p.z/CHUNK),r=5
    for(const [k,t] of tiles)if(Math.abs(t.i-ci)>r+1||Math.abs(t.j-cj)>r+1)dropTile(k,t)
    for(let i=ci-r;i<=ci+r;i++)for(let j=cj-r;j<=cj+r;j++){
      if(i<I0||j<J0||i>=I0+NI||j>=J0+NJ)continue
      const d=Math.hypot(Math.max(0,Math.abs((i+.5)*CHUNK-p.x)-256),Math.max(0,Math.abs((j+.5)*CHUNK-p.z)-256),p.y*.55),k=i+','+j,t=tiles.get(k),w=wanted(d)
      const cost=!t?d-6000:t.size<w?d:t.size>w*2&&d>1500?d+4000:Infinity
      if(cost<score){score=cost;best={i,j,k,w,t}}
    }
    if(best&&spare()){
      const t=best.t||{i:best.i,j:best.j}
      if(!best.t)tiles.set(best.k,t)
      drawTile(t,best.w)
      return true
    }
    return pending.length>0||!!best
  }
  const point=new V()
  function update(dt,p,budget=5){
    stream(p,budget)
    const reach=T.MathUtils.lerp(FAR,5200,Math.min(1,climate.mist.value+climate.rain.value*.6))
    for(const k of order)if(k.ready){
      const d=Math.hypot(Math.max(0,Math.abs(k.x-p.x)-BLOCK/2),Math.max(0,Math.abs(k.z-p.z)-BLOCK/2))
      if(k.mesh){k.mesh.visible=d<reach;k.mesh.geometry.setDrawRange(0,d<4200?Infinity:k.far)}
      if(k.detail)k.detail.visible=k.near=d<1500
      k.seen=k.mesh?.visible
    }
    if(planted.distanceTo(p)>190)plant(p)
    cars.update(dt,p);ruin.update(dt)
  }
  return {map,root,region,landMask,uniforms,update,
    async prepare(p,progress){
      for(let i=0;i<400;i++){
        const more=stream(p,24)
        const near=pending.filter(k=>k.d<2600).length,need=[...tiles.values()].length
        progress?.(near)
        if(!more||!near&&need>=40)break
        await new Promise(r=>setTimeout(r))
      }
      plant(p)
    },
    ground,damage:ruin.damage,wreck:ruin,reset:ruin.reset,
    isWater:wet,
    nearWater(x,z){for(const [a,b] of [[0,0],[130,0],[-130,0],[0,130],[0,-130],[60,60],[-60,60],[60,-60],[-60,-60]])if(inCore(x+a,z+b)?Math.abs(z+b)<80:wet(x+a,z+b))return true;return false},
    ray(o,d,max,r=0){
      const h=map.ray(o,d,max,r)
      return h&&{distance:h.distance,point:point.copy(o).addScaledVector(d,h.distance).clone(),normal:new V(...h.normal),city:true,owner:h.solid.owner}
    },
    mirror(on,p){
      grove.visible=!on;if(on)cars.hide(true)
      for(const k of order)if(k.ready){
        if(k.mesh)k.mesh.visible=on?k.seen&&Math.hypot(k.x-p.x,k.z-p.z)<3000:k.seen
        if(k.detail)k.detail.visible=!on&&k.near
      }
    },
    get stats(){return {blocks:order.filter(k=>k.ready).length,pending:pending.length,tiles:tiles.size,trees:grove.count,buildings:map.buildings.length}}
  }
}
