import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {reserved,hash} from './map.js'

// Cars follow the real street centrelines around the pilot, on the right.
const COUNT=460,RANGE=520
const block=(w,h,d,x,y,z,c)=>{
  const g=new T.BoxGeometry(w,h,d).translate(x,y,z),n=g.attributes.position.count,a=new Float32Array(n*3),t=new T.Color(c)
  for(let i=0;i<n;i++)t.toArray(a,i*3)
  g.setAttribute('color',new T.BufferAttribute(a,3));g.deleteAttribute('uv')
  return g
}
function taper(g,k,y){
  const p=g.attributes.position
  for(let i=0;i<p.count;i++)if(p.getY(i)>y)p.setZ(i,p.getZ(i)*k+.12),p.setX(i,p.getX(i)*.86)
  g.computeVertexNormals();return g
}
export function traffic(scene,map,dusk){
  const body=mergeGeometries([
    block(1.86,.62,4.6,0,.62,0,0xffffff),taper(block(1.72,.62,2.7,0,1.2,.1,0x11161c),.72,1.3),
    block(1.5,.07,1.75,0,1.54,.22,0xffffff),
    ...[-1,1].flatMap(s=>[-1.42,1.42].map(z=>block(.24,.62,.64,s*.86,.31,z,0x0c0d0e)))
  ])
  const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.3,metalness:.25})
  const cars=new T.InstancedMesh(body,paint,COUNT)
  const lampGeometry=mergeGeometries([
    ...[-.62,.62].map(x=>block(.36,.17,.06,x,.7,-2.32,0xfff2d2)),...[-.62,.62].map(x=>block(.4,.15,.06,x,.74,2.32,0xff1c0c))])
  const lampMaterial=new T.MeshBasicMaterial({vertexColors:true})
  const lamps=new T.InstancedMesh(lampGeometry,lampMaterial,COUNT)
  lamps.instanceMatrix=cars.instanceMatrix
  for(const m of [cars,lamps]){m.frustumCulled=false;m.count=0;m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m)}
  const shades=[0x17191c,0x9ba0a4,0xe4e4e0,0x2b3a52,0x5d1615,0x44474a,0x787c80],tint=new T.Color()
  const fleet=[],at=new T.Object3D()
  let roads=[],cx=1e9,cz=1e9,seed=1
  const random=()=>hash(seed++,77)
  function gather(p){
    cx=p.x;cz=p.z
    roads=[...map.roadGrid.query(p.x-RANGE,p.z-RANGE,p.x+RANGE,p.z+RANGE)].filter(r=>!r.over&&r.width>6)
    for(const r of roads)if(!r.length){
      r.runs=[0];for(let i=1;i<r.points.length;i++)r.runs.push(r.runs[i-1]+Math.hypot(r.points[i][0]-r.points[i-1][0],r.points[i][1]-r.points[i-1][1]))
      r.length=r.runs.at(-1)
    }
  }
  function locate(car){
    const r=car.road,s=car.way>0?car.s:r.length-car.s
    let i=1;while(i<r.runs.length-1&&r.runs[i]<s)i++
    const a=r.points[i-1],b=r.points[i],l=r.runs[i]-r.runs[i-1]||1,t=(s-r.runs[i-1])/l
    const dx=(b[0]-a[0])/l*car.way,dz=(b[1]-a[1])/l*car.way
    car.x=a[0]+(b[0]-a[0])*t-dz*car.lane;car.z=a[1]+(b[1]-a[1])*t+dx*car.lane
    const yaw=Math.atan2(-dx,-dz)
    car.yaw+=Math.atan2(Math.sin(yaw-car.yaw),Math.cos(yaw-car.yaw))*(car.fresh?1:.16);car.fresh=false
  }
  function spawn(car){
    if(!roads.length)return false
    const r=roads[Math.floor(random()*roads.length)]
    if(r.length<14)return false
    car.road=r;car.s=random()*r.length;car.way=random()<.5?-1:1
    const lanes=Math.max(1,Math.floor(r.width/7));car.lane=1.7+3.3*Math.floor(random()*lanes)
    if(r.width<7)car.lane=1.3
    car.cruise=7+random()*7;car.fresh=true;car.yaw=0;locate(car)
    return Math.hypot(car.x-cx,car.z-cz)<RANGE&&!reserved(car.x,car.z,6)&&map.land(car.x,car.z)
  }
  return {update(dt,p){
    const low=p.y<420
    cars.visible=low;lamps.visible=low
    if(!low)return
    if(Math.hypot(p.x-cx,p.z-cz)>130)gather(p)
    if(fleet.length<COUNT)for(let i=0;i<24&&fleet.length<COUNT;i++){
      const car={live:false};fleet.push(car)
      tint.setHex(random()<.36?0xf0a80c:shades[Math.floor(random()*shades.length)]);cars.setColorAt(fleet.length-1,tint)
      cars.instanceColor.needsUpdate=true
    }
    let tries=60
    fleet.forEach((car,i)=>{
      if(!car.live&&tries-->0)car.live=spawn(car)
      if(car.live){
        // Everyone on an avenue stops for the same lights.
        const stop=(Math.floor(car.s/84)+(car.road.x0|0))%3===0&&(performance.now()/1000+i%5)%22<7&&car.s%84>66
        car.speed=(car.speed??car.cruise)+((stop?0:car.cruise)-(car.speed??car.cruise))*Math.min(1,dt*1.7)
        car.s+=car.speed*dt
        if(car.s>=car.road.length){
          // Carry on into a street that meets this one, or leave.
          const end=car.way>0?car.road.points.at(-1):car.road.points[0]
          const next=roads.filter(r=>r!==car.road&&r.length>14&&r.x0-1<end[0]&&r.x1+1>end[0]&&r.z0-1<end[1]&&r.z1+1>end[1]).flatMap(r=>[[r,1,r.points[0]],[r,-1,r.points.at(-1)]]).filter(o=>Math.hypot(o[2][0]-end[0],o[2][1]-end[1])<1.5)
          if(next.length){[car.road,car.way]=next[Math.floor(random()*next.length)];car.s=0}else car.live=false
        }
        if(car.live){locate(car);if(Math.hypot(car.x-p.x,car.z-p.z)>RANGE+60||reserved(car.x,car.z,3)||!map.land(car.x,car.z))car.live=false}
      }
      at.position.set(car.live?car.x:0,car.live?.02:-900,car.live?car.z:0);at.rotation.y=car.yaw||0;at.updateMatrix();cars.setMatrixAt(i,at.matrix)
    })
    cars.count=lamps.count=fleet.length;cars.instanceMatrix.needsUpdate=true
    lampMaterial.color.setScalar(dusk.value?3.4:.7)
  },hide(v){if(v)cars.visible=lamps.visible=false}}
}
