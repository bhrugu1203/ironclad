import * as T from 'three'
import {Batch,architectureMaterial,palettes} from './aegis/buildings.js'
import {skylineMap} from './aegis/architecture21.js'
import {grid,inside,seeded,isLandmark} from './geography.ts'
import type {Feature,Point} from './geography.ts'

export function rectangle(x:number,z:number,w:number,d:number,yaw=0):Point[]{
 const c=Math.cos(yaw),s=Math.sin(yaw)
 return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+i*w*.5*c+j*d*.5*s,z+j*d*.5*c-i*w*.5*s])
}
export const polygon=(points:Point[],h:number,style:number,seed:number):Feature=>{
 const xs=points.map(p=>p[0]),zs=points.map(p=>p[1])
 const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs)
 return {points,h,style,seed,type:'b',x:(x0+x1)/2,z:(z0+z1)/2,w:x1-x0,d:z1-z0}
}
export type Lot=Feature&{baseY?:number;special?:boolean;broken?:boolean;cuts?:{x:number;y:number;z:number;r:number}[]}
export function triangulate(pts:Point[]){
 if(pts.length===4)return [[0,1,2],[0,2,3]]
 return T.ShapeUtils.triangulateShape(pts.map(p=>new T.Vector2(...p)),[])
}
export class Buildings{
  scene:T.Scene
  cells=new Map<number,Lot[]>()
  lots:Lot[]=[]
  tiles=new Map<number,{x:number,z:number,items:Lot[],mesh?:T.Mesh,stamp:number}>()
  mat:T.MeshLambertMaterial
  landmarks=new Batch()
  frame=0
  seen=0
  field:ReturnType<typeof skylineMap>
  constructor(scene:T.Scene,features:Feature[]){
    this.scene=scene
    const refl=[]
    for(const b of features)if(b.type==='b'&&!isLandmark(b)){
      this.insert(b)
      if(Math.abs(b.x)<2180&&Math.abs(b.z+400)<2180)
        refl.push({base:b.x-b.w/2,back:b.z-b.d/2,top:b.h,w:b.w,d:b.d,style:b.style,seed:b.seed})
    }
    this.field=skylineMap(refl)
    this.mat=architectureMaterial(scene,this.field)
  }
  insert(b:Lot){
    this.lots.push(b)
    for(let i=Math.floor((b.x-b.w/2)/64);i<=Math.floor((b.x+b.w/2)/64);i++)
    for(let j=Math.floor((b.z-b.d/2)/64);j<=Math.floor((b.z+b.d/2)/64);j++){
        const k=i*10000+j
        if(!this.cells.has(k))this.cells.set(k,[])
        this.cells.get(k)!.push(b)
    }
    if(b.special)return
    const key=grid(b.x,b.z)
    if(!this.tiles.has(key))this.tiles.set(key,{x:Math.floor(b.x/512)*512+256,z:Math.floor(b.z/512)*512+256,items:[],stamp:0})
    this.tiles.get(key)!.items.push(b)
  }
  at(x:number,z:number){
    return this.cells.get(grid(x,z,64))||[]
  }
  top(x:number,z:number,below=Infinity){
    let top=-100
    for(const b of this.at(x,z))if(b.h>top&&b.h<=below&&Math.abs(x-b.x)<=b.w/2&&Math.abs(z-b.z)<=b.d/2&&inside(b.points,x,z))top=b.h
    return top
  }
  test(x:number,y:number,z:number){
    for(const b of this.at(x,z)){
      if(y>=b.h||y<(b.baseY??-1)||Math.abs(x-b.x)>b.w/2||Math.abs(z-b.z)>b.d/2||!inside(b.points,x,z))continue
      if(b.cuts?.some(c=>(c.x-x)**2+(c.y-y)**2+(c.z-z)**2<c.r*c.r))continue
      return b
    }
  }
  // Continuous motion is sub-stepped by the flight controller. Keep detailed
  // geometry in a 64 m broad phase even when a visual tile has been evicted.
  intersect(origin:T.Vector3,direction:T.Vector3,range:number){
    for(let d=.5;d<range;d+=Math.min(3,.55+d*.017)){
      const x=origin.x+direction.x*d,y=origin.y+direction.y*d,z=origin.z+direction.z*d
      const b=this.test(x,y,z)
      if(b)return {b,d,p:new T.Vector3(x,y,z)}
    }
  }
  invalidate(b:Lot){
    const tile=this.tiles.get(grid(b.x,b.z))
    if(tile?.mesh){this.scene.remove(tile.mesh);tile.mesh.geometry.dispose();tile.mesh=undefined}
  }
  landmark(x:number,z:number,w:number,d:number,base:number,h:number,style:number,color:number,angle=0){
    const b:Lot={...polygon(rectangle(x,z,w,d,angle),base+h,style,33),special:true,baseY:base}
    this.insert(b)
    extrude(this.landmarks,b,new T.Color(color),base)
  }
  finish(){
    const mesh=this.landmarks.mesh(this.mat,true);mesh.name='New York · monuments';this.scene.add(mesh)
  }
  visible(p:T.Vector3,limit=3200,initial=false){
    this.frame++
    const queue=[]
    for(const tile of this.tiles.values()){
      const dd=(p.x-tile.x)**2+(p.z-tile.z)**2
      if(dd>limit*limit){
        if(tile.mesh){
          tile.mesh.visible=false
          if(tile.stamp<this.frame-180){this.scene.remove(tile.mesh);tile.mesh.geometry.dispose();tile.mesh=undefined}
        }
        continue
      }
      tile.stamp=this.frame
      if(tile.mesh)tile.mesh.visible=true
      else queue.push({tile,dd})
    }
    queue.sort((a,b)=>a.dd-b.dd)
    for(let i=0;i<queue.length;i++){
      const {tile,dd}=queue[i]
      if(!initial&&i>=3&&dd>800*800)break
      const batch=new Batch()
      for(const b of tile.items){
        const palette=palettes[b.style]
        const tint=new T.Color(palette[b.seed%palette.length]).multiplyScalar(.8+(b.seed%13)*.015)
        extrude(batch,b,tint)
      }
      const mesh=tile.mesh=batch.mesh(this.mat,true)
      mesh.name='OSM / '+tile.x+' '+tile.z
      this.scene.add(mesh)
    }
  }
}

const roof=new T.Color(0xaaa9a3), parapet=new T.Color(0x918c82)
function extrude(batch:InstanceType<typeof Batch>,b:Lot,tint:T.Color,base=0){
 const {points:pts,h,style:layer,seed}=b
 const n=pts.length
 const rnd=seeded(seed)
 let offset=(seed%12)*.125
 const floors=Math.max(1,Math.round((h-base)/(h>90?3.92:3.35)))
 for(let j=0;j<n;j++){
   let [x,z]=pts[j],[X,Z]=pts[(j+1)%n]
   let dx=X-x,dz=Z-z,len=Math.hypot(dx,dz)
   if(len<.01)continue
   const u=Math.max(1,Math.round(len/2))/16
   let i=batch.pos.length/3
   batch.pos.push(x,base,z,x,h,z,X,h,Z,X,base,Z)
   for(let k=0;k<4;k++){
     let ao=k===1||k===2?1:.78
     batch.norm.push(dz/len,0,-dx/len);batch.tint.push(tint.r*ao,tint.g*ao,tint.b*ao)
     batch.uv.push(offset+(k<2?0:u),k===1||k===2?-floors/8:0,layer)
   }
   batch.idx.push(i,i+1,i+2,i,i+2,i+3)
   offset+=u
 }
 let i=batch.pos.length/3
 for(const [x,z] of pts){
   batch.pos.push(x,h,z);batch.norm.push(0,1,0)
   batch.tint.push(roof.r,roof.g,roof.b);batch.uv.push(x/29,z/29,8)
 }
 for(const [a,c,d] of triangulate(pts))batch.idx.push(i+a,i+d,i+c)
 if(!b.special&&h>16&&b.w>12&&b.d>12&&inside(pts,b.x,b.z)){
    const x=b.x,z=b.z,w=Math.min(b.w*.21,13),d=Math.min(b.d*.2,9)
    const height=Math.min(8,1.4+rnd()*h*.038)
    batch.solid([x-w/2,h,z-d/2,x+w/2,h+height,z+d/2],parapet,[8,8,8,8,8,-1],0,5)
    if(h>80){
      batch.solid([x-.13,h+height,z-.13,x+.13,h+height+5+rnd()*7,z+.13],parapet)
      if(seed%3===0)batch.solid([x-1,h+height,z-1,x+1,h+height+.35,z+1],new T.Color(0xff6036),[-2,-2,-2,-2,-2,-2])
    }
 }
}
