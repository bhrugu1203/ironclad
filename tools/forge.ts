import * as THREE from 'three'

// Parts are authored in millimetres, facing +Z. All hard surfaces on a
// joint share a single draw, including their machining and emission data.
export type XYZ=[number,number,number]
export type Finish=[number,number,number,number?] // albedo, roughness, metalness, radiance
export type Profile=[number,number,number,number?,number?,number?,number?]
const vec=(a:XYZ)=>new THREE.Vector3(...a)
const color=new THREE.Color()
export const rubber:Finish=[0x11151c,.67,.15], gap:Finish=[0x090c10,.43,.42], black:Finish=[0x252b34,.34,.76], iron:Finish=[0x515864,.32,.85], alloy:Finish=[0xafb6b8,.23,.86], white:Finish=[0xede8d9,.34,.35], brass:Finish=[0xbd8c52,.3,.84]

export class Forge{
  positions:number[]=[]
  indices:number[]=[]
  colors:number[]=[]
  surface:number[]=[]
  stages:{name:string,side:number,index:number}[]=[]
  paint=0
  stage(name:string){this.stages.push({name,side:this.side,index:this.indices.length})}
  side=1
  // Set to zero for the pilot's pressure suit, which stays under the shells.
  motion:XYZ=[0,0,0]
  delay=0
  count=0
  private point(p:THREE.Vector3,m:Finish,k=1){
    this.positions.push(p.x*this.side,p.y,p.z)
    color.setHex(m[0]).multiplyScalar(k)
    this.colors.push(color.r,color.g,color.b)
    this.surface.push(m[1],m[2],(m[3]||0)/24,m[0]===this.paint?Math.min(1,k*.8):0)

    return this.positions.length/3-1
  }
  tri(a:number,b:number,c:number,flip=false){
    if((this.side<0)!==flip)this.indices.push(a,c,b)
    else this.indices.push(a,b,c)
  }
  // Loft superelliptical sections from bottom to top. The two extra
  // offsets let an edge rise at the cheek, sternum, or outside of a limb.
  shell(m:Finish,rows:Profile[],power=.84,n=24){
    const pow=(a:number)=>Math.sign(a)*Math.abs(a)**power
    let start=this.positions.length/3
    const row=(r:Profile,j:number)=>{
      let [y,rx,rz,z=0,x=0,peak=0,slope=0]=r
      for(let i=0;i<n;i++){
        let a=2*Math.PI*i/n,u=pow(Math.sin(a)),v=pow(Math.cos(a))
        this.point(new THREE.Vector3(x+rx*u,y+peak*Math.max(0,v)**2+slope*u,z+rz*v),m)
        if(j){
          let b=start+i+j*n,c=start+(i+1)%n+j*n
          this.tri(b-n,c-n,b);this.tri(b,c-n,c)
        }
      }
    }
    rows.forEach(row)
    for(let end of [0,rows.length-1]){
      let r=rows[end],base=start+end*n
      let mid=this.point(new THREE.Vector3(r[4]||0,r[0],r[3]||0),m)
      for(let i=0;i<n;i++)this.tri(mid,base+i,base+(i+1)%n,end===0)
    }
    this.count++
  }
  // Fabricate a chamfered plate from an ordered 3D rim, with the bevel
  // and crown oriented along its outward-facing normal.
  panel(m:Finish,pts:XYZ[],depth=8,bevel=.08,crown=4,normal:XYZ=[0,0,1]){
    let vertices=pts.map(vec),center=new THREE.Vector3()
    vertices.forEach(v=>center.add(v));center.divideScalar(vertices.length)
    const axis=vec(normal).normalize(),N=vertices.length
    let sum=new THREE.Vector3()
    for(let i=0;i<N;i++)sum.add(vertices[i].clone().sub(center).cross(vertices[(i+1)%N].clone().sub(center)))
    if(sum.dot(axis)<0)vertices.reverse()
    const rim=(s:number,d:number,k:number)=>vertices.map(p=>this.point(p.clone().lerp(center,s).addScaledVector(axis,d),m,k))
    const bridge=(a:number[],b:number[])=>{
      for(let i=0;i<N;i++){let j=(i+1)%N;this.tri(a[i],a[j],b[i]);this.tri(b[i],a[j],b[j])}
    }
    bridge(rim(.02,-depth,.43),rim(0,-Math.min(depth*.55,bevel*44),.78))
    bridge(rim(0,-Math.min(depth*.55,bevel*44),.76),rim(bevel,0,1.2))
    let top=rim(bevel,0,1)
    let centerIdx=this.point(center.clone().addScaledVector(axis,crown),m)
    top.forEach((v,i)=>this.tri(v,top[(i+1)%N],centerIdx))
    this.count++
  }
  rod(m:Finish,from:XYZ,to:XYZ,r:number,r2=r,n=12){
    const a=vec(from),b=vec(to),axis=b.clone().sub(a).normalize()
    let u=new THREE.Vector3(1,0,0)
    if(Math.abs(axis.x)>.9)u.set(0,0,1)
    u.cross(axis).normalize()
    const v=new THREE.Vector3().crossVectors(axis,u)
    const ring=(p:THREE.Vector3,radius:number)=>Array.from({length:n},(_,i)=>{
      let theta=i*Math.PI*2/n
      return this.point(p.clone().addScaledVector(u,radius*Math.cos(theta)).addScaledVector(v,radius*Math.sin(theta)),m)
    })
    let bottom=ring(a,r),top=ring(b,r2)
    for(let i=0;i<n;i++){
      let j=(i+1)%n
      this.tri(bottom[i],bottom[j],top[i]);this.tri(top[i],bottom[j],top[j])
    }
    for(const [p,radius,flip] of [[a,r,true],[b,r2,false]] as const){
      let circle=ring(p,radius),mid=this.point(p,m)
      circle.forEach((pt,i)=>this.tri(mid,pt,circle[(i+1)%n],flip))
    }
    this.count++
  }
  line(m:Finish,points:XYZ[],r=2,n=6){
    for(let i=1;i<points.length;i++)this.rod(m,points[i-1],points[i],r,r,n)
  }
  stud(x:number,y:number,z:number,r=4,axis:XYZ=[0,0,1]){
    const center:XYZ=[x,y,z],p=(d:number):XYZ=>[x+d*axis[0],y+d*axis[1],z+d*axis[2]]
    this.rod(gap,p(-r),center,r*1.3,r*1.3,10)
    this.rod(alloy,center,p(1.1),r,r*.92,8)
    this.rod(gap,p(1.1),p(1.2),r*.48,r*.48,6)
  }
  geometry(origin:XYZ=[0,0,0]){
    const g=new THREE.BufferGeometry()
    for(let i=0;i<this.positions.length;i++)this.positions[i]=(this.positions[i]-origin[i%3])*.001
    for(const [name,arr,item] of [['position',this.positions,3],['color',this.colors,3],['_finish',this.surface,4]] as const)
      g.setAttribute(name,new THREE.Float32BufferAttribute(arr,item))
    for(let i=0;i<this.indices.length;i+=3){let a=this.indices[i];this.indices[i]=this.indices[i+1];this.indices[i+1]=a}
    g.setIndex(this.indices);g.scale(1,1,-1);g.computeVertexNormals()
    return g
  }
}
