import * as T from 'three'
import {model19} from './aegis/assets19.js'
const cache=new Map<string,T.BufferGeometry>()
export function kitGeometry(collection:string,name:string){
 const key=collection+'/'+name
 if(cache.has(key))return cache.get(key)!
 const pos:number[]=[],norm:number[]=[],tint:number[]=[],idx:number[]=[]
 for(const part of model19(collection)){
   if(part.name!==name)continue
   const g=part.geometry,first=pos.length/3
   const gain=part.material.includes('LED')?6:1
   for(let i=0;i<g.attributes.position.count;i++){
     pos.push(g.attributes.position.getX(i),g.attributes.position.getY(i),g.attributes.position.getZ(i))
     norm.push(g.attributes.normal.getX(i),g.attributes.normal.getY(i),g.attributes.normal.getZ(i))
     tint.push(part.color.r*gain,part.color.g*gain,part.color.b*gain)
   }
   for(const id of g.index.array)idx.push(first+id)
 }
 if(!idx.length)throw Error('Missing environment kit '+key)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
 g.setAttribute('color',new T.Float32BufferAttribute(tint,3));g.setIndex(idx)
 cache.set(key,g);return g
}
const shared=new T.MeshStandardMaterial({vertexColors:true,roughness:.54,metalness:.25})
export function mount(parent:T.Object3D,key:string,name:string,x:number,y:number,z:number,scale=1,yaw=0){
 const m=new T.Mesh(kitGeometry(key,name),shared)
 m.position.set(x,y,z);m.scale.setScalar(scale);m.rotation.y=yaw
 m.receiveShadow=m.castShadow=true;m.name=name;parent.add(m);return m
}
export function pool(parent:T.Object3D,key:string,name:string,count:number){
 const m=new T.InstancedMesh(kitGeometry(key,name),shared,count)
 m.count=0;m.frustumCulled=false;m.name=name;m.receiveShadow=true
 parent.add(m);return m
}
export class Steel{
  normal:number[]=[];hot:number[]=[];color:number[]=[];light:number[]=[]
  matrix=new T.Matrix4()
  block(x:number,y:number,z:number,w:number,h:number,d:number,c:number,yaw=0,lit=false){
    let m=this.matrix.makeRotationY(yaw).scale(new T.Vector3(w,h,d)).setPosition(x,y,z)
    this.record(m,c,lit)
  }
  bar(a:T.Vector3,b:T.Vector3,width:number,c:number,lit=false){
    let dir=b.clone().sub(a)
    const l=dir.length()
    let m=this.matrix.makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()))
    m.scale(new T.Vector3(width,l,width)).setPosition(a.clone().lerp(b,.5))
    this.record(m,c,lit)
  }
  record(m:T.Matrix4,c:number,lit:boolean){
    ;(lit?this.hot:this.normal).push(...m.elements)
    ;(lit?this.light:this.color).push(...new T.Color(c).toArray())
  }
  build(parent:T.Object3D){
    for(const hot of [true,false]){
      let data=hot?this.hot:this.normal
      if(!data.length)continue
      const mat=hot?new T.MeshBasicMaterial({color:new T.Color(3.2,3.2,3.2)}):new T.MeshStandardMaterial({roughness:.5,metalness:.37})
      const mesh=new T.InstancedMesh(new T.BoxGeometry(),mat,data.length/16)
      mesh.instanceMatrix.array.set(data)
      mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(hot?this.light:this.color),3)
      mesh.castShadow=mesh.receiveShadow=!hot;parent.add(mesh)
    }
  }
}
