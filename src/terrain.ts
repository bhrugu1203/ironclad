import * as T from 'three'
import {leafTexture,roadTexture} from './aegis/city.js'
import {inside,seeded,grid} from './geography.ts'
import type {Feature,Point} from './geography.ts'
import {triangulate} from './structures.ts'

export type Street={x:number;z:number;dx:number;dz:number;width:number;len:number;angle:number;seed:number;track?:boolean}
class Pavement{
 positions:number[]=[];uv:number[]=[];idx:number[]=[]
 polygon(pts:Point[],y:number,s=64){
   const i=this.positions.length/3
   for(const [x,z] of pts){this.positions.push(x,y,z);this.uv.push(x/s,z/s)}
   for(const [a,b,c] of triangulate(pts))this.idx.push(i+a,i+c,i+b)
 }
 strip(st:Street,w:number,y:number,u:number,l=st.len){
   const i=this.positions.length/3
   for(const [a,b] of [[-1,-1],[-1,1],[1,1],[1,-1]]){
     const x=st.x+(st.dx*l*b+st.dz*w*a)*.5,z=st.z+(st.dz*l*b-st.dx*w*a)*.5
     this.positions.push(x,y,z);this.uv.push((a+1)/2,(b+1)*u/2)
   }
   this.idx.push(i,i+1,i+2,i+2,i+3,i)
 }
 mount(parent:T.Object3D,mat:T.Material){
   if(!this.idx.length)return
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
   geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));geo.setIndex(this.idx)
   geo.computeVertexNormals()
   const obj=new T.Mesh(geo,mat);obj.receiveShadow=true;parent.add(obj)
   return obj
 }
}
function concrete(scale:number,grass=false){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512
 let c=canvas.getContext('2d')!,rnd=seeded(854)
 for(let i=0;i<32;i++)for(let j=0;j<32;j++){
   const value=Math.floor(116+rnd()*22)
   c.fillStyle='rgb('+value+','+value+','+(value-3)+')';c.fillRect(i*16,j*16,16,16)
   if(!grass){c.fillStyle='#20202566';c.fillRect(i*16,j*16,16,.65);c.fillRect(i*16,j*16,.65,16)}
 }
 for(let i=0;i<52000;i++){c.fillStyle=rnd()<.5?'#0000002b':'#ffffff1c';c.fillRect(rnd()*512,rnd()*512,grass?4:1,grass?5:1)}
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.setScalar(scale);tex.anisotropy=4
 return tex
}
export class Terrain{
  coasts:Feature[]=[];lakes:Feature[]=[];roads=new Map<number,Street[]>();tracks:Street[]=[]
  details:{x:number;z:number;root:T.Group}[]=[]
  trees:T.InstancedMesh
  constructor(scene:T.Scene,features:Feature[]){
    const ocean=new Pavement(),parks=new Pavement(),lakes=new Pavement(),air=new Pavement()
    const sectors=new Map<number,{x:number,z:number,walk:Pavement,road:Pavement}>()
    const rnd=seeded(897)
    let vegetation:Point[]=[]
    for(let b of features){
      if(b.type==='c'){this.coasts.push(b);ocean.polygon(b.points,0);continue}
      if(b.type==='p'){
        parks.polygon(b.points,.072)
        if(Math.abs(b.x)<2500&&b.z<6600&&b.z>-10100){
          const n=b.style?5100:Math.min(180,Math.floor(b.w*b.d/141))
          for(let j=0;j<n;j++){
            let x=b.x+(rnd()-.5)*b.w,z=b.z+(rnd()-.5)*b.d
            if(inside(b.points,x,z))vegetation.push([x,z])
          }
        }
      }
      if(b.type==='w'){this.lakes.push(b);lakes.polygon(b.points,.16);continue}
      if(!'rta'.includes(b.type))continue
      for(let i=1;i<b.points.length;i++){
        let [a,c]=b.points[i-1],[u,v]=b.points[i],x=(a+u)/2,z=(c+v)/2
        let len=Math.hypot(u-a,v-c)
        if(len<.6)continue
        const dx=(u-a)/len,dz=(v-c)/len,key=grid(x,z,1024)
        const st={x,z,dx,dz,width:b.h,len,angle:Math.atan2(dx,dz),seed:b.seed+i}
        if(b.type==='a'){air.strip(st,b.h,.27,len/42);continue}
        if(b.type==='t'){if(len>20)this.tracks.push(st);continue}
        if(!sectors.has(key))sectors.set(key,{x,z,road:new Pavement(),walk:new Pavement()})
        const s=sectors.get(key)!
        if(!b.style)s.walk.strip(st,b.h+6,.106,len/24,len+2)
        s.road.strip(st,b.h,.125+(b.seed%7)*.003,len/18,len+.92)
        if(len>37&&!b.style){
          const k=grid(x,z,180)
          if(!this.roads.has(k))this.roads.set(k,[])
          this.roads.get(k)!.push(st)
        }
      }
    }
    ocean.mount(scene,new T.MeshLambertMaterial({map:concrete(1),side:T.DoubleSide}))
    parks.mount(scene,new T.MeshLambertMaterial({color:0x679848,map:concrete(1,true),side:T.DoubleSide}))
    lakes.mount(scene,new T.MeshStandardMaterial({color:0x436d7a,roughness:.22,metalness:.44,side:T.DoubleSide}))
    const tarmac=new T.MeshLambertMaterial({map:roadTexture(rnd,true),polygonOffset:true,polygonOffsetUnits:-2,polygonOffsetFactor:-2})
    const walk=new T.MeshLambertMaterial({map:concrete(.25),color:0xcfcbc6,polygonOffset:true,polygonOffsetUnits:-1,polygonOffsetFactor:-1})
    air.mount(scene,tarmac)
    for(const s of sectors.values()){
      let root=new T.Group();s.walk.mount(root,walk);s.road.mount(root,tarmac)
      this.details.push({x:s.x,z:s.z,root});scene.add(root)
    }
    // Multi-plane foliage imparts volume without a separate draw for every tree.
    const leaf=leafTexture(rnd)
    const mat=new T.MeshLambertMaterial({map:leaf,side:T.DoubleSide,alphaTest:.44})
    const trees=this.trees=new T.InstancedMesh(new T.PlaneGeometry(),mat,vegetation.length*3)
    const trunk=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial({color:0x594633}),vegetation.length)
    const o=new T.Object3D()
    let n=0
    for(const [x,z] of vegetation){
      if(this.lakes.some(l=>Math.abs(x-l.x)<l.w/2&&Math.abs(z-l.z)<l.d/2&&inside(l.points,x,z)))continue
      let h=6+rnd()*11
      o.position.set(x,h*.28,z);o.rotation.set(0,rnd(),0);o.scale.set(.37,h*.56,.37);o.updateMatrix();trunk.setMatrixAt(n,o.matrix)
      const color=new T.Color([0x4d832a,0x588845,0x879836,0x3e6e35,0x789b42][Math.floor(rnd()*5)])
      for(let j=0;j<3;j++){
        o.position.y=h*.66;o.rotation.set(j===2?-1.55:.12,j*1.56+x,0);o.scale.set(h,h*.9,1);o.updateMatrix()
        trees.setMatrixAt(n*3+j,o.matrix);trees.setColorAt(n*3+j,color)
      }
      n++
    }
    trunk.count=n;trees.count=n*3;trees.receiveShadow=true;trees.castShadow=true
    scene.add(trunk,trees)
  }
  land(x:number,z:number){
    return this.coasts.some(b=>Math.abs(x-b.x)<b.w/2&&Math.abs(z-b.z)<b.d/2&&inside(b.points,x,z))
  }
  nearby(x:number,z:number,r=2){
    const a:Street[]=[]
    for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
      const list=this.roads.get(grid(x+180*i,z+180*j,180))
      if(list)a.push(...list)
    }
    return a
  }
  update(p:T.Vector3){
    for(const tile of this.details)tile.root.visible=(tile.x-p.x)**2+(tile.z-p.z)**2<3400**2
  }
}
