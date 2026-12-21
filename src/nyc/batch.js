import * as T from 'three'

// One vertex layout for every permanent structure in the city, so a whole
// neighbourhood is a single draw call.
//   face: metres along the wall, sun line, wall top, wall length (decimetres)
//   info: style, seed, wall foot / 2 m, flags (1 roof, 2 floodlit crown)
const dm=v=>Math.max(-32768,Math.min(32767,Math.round(v*10)))
export class Batch{
  constructor(x=0,z=0){this.x=x;this.z=z;this.pos=[];this.nor=[];this.face=[];this.info=[];this.idx=[]}
  get count(){return this.idx.length}
  vert(x,y,z,nx,ny,nz,u,sun,top,len,style,seed,foot,flag){
    this.pos.push(x-this.x,y,z-this.z);this.nor.push(nx*127,ny*127,nz*127,0)
    this.face.push(dm(u),dm(sun),dm(top),dm(len))
    this.info.push(style,Math.floor(seed*255.9),Math.max(0,Math.min(255,foot/2)),flag)
    return this.pos.length/3-1
  }
  wall(a,b,y0,y1,style,seed,{sunA=-60,sunB=-60,flag=0,top=y1,foot=y0}={}){
    const ex=b[0]-a[0],ez=b[1]-a[1],l=Math.hypot(ex,ez)
    if(l<.02)return
    const nx=ez/l,nz=-ex/l
    const i=this.vert(a[0],y0,a[1],nx,0,nz,0,sunA,top,l,style,seed,foot,flag)
    this.vert(a[0],y1,a[1],nx,0,nz,0,sunA,top,l,style,seed,foot,flag)
    this.vert(b[0],y1,b[1],nx,0,nz,l,sunB,top,l,style,seed,foot,flag)
    this.vert(b[0],y0,b[1],nx,0,nz,l,sunB,top,l,style,seed,foot,flag)
    this.idx.push(i,i+1,i+2,i,i+2,i+3)
  }
  roof(p,y,style,seed,shade,up=true){
    const contour=p.map(a=>new T.Vector2(a[0],a[1])),base=this.pos.length/3
    for(const [x,z] of p)this.vert(x,y,z,0,up?1:-1,0,0,shade?shade(x,z):-60,y,1,style,seed,y,1)
    const tris=p.length===4?[[0,1,2],[0,2,3]]:T.ShapeUtils.triangulateShape(contour,[])
    for(const [a,b,c] of tris){
      const s=(p[b][0]-p[a][0])*(p[c][1]-p[a][1])-(p[b][1]-p[a][1])*(p[c][0]-p[a][0])
      if((s<0)===up)this.idx.push(base+a,base+b,base+c);else this.idx.push(base+a,base+c,base+b)
    }
  }
  prism(p,y0,y1,style,seed,{shade,flag=0,floor=false,roof=style}={}){
    let a=0
    for(let i=0,j=p.length-1;i<p.length;j=i++)a+=p[j][0]*p[i][1]-p[i][0]*p[j][1]
    if(a<0)p=[...p].reverse()
    const sun=shade&&p.map(q=>shade(q[0],q[1]))
    for(let i=0,j=p.length-1;i<p.length;j=i++)this.wall(p[j],p[i],y0,y1,style,seed,{sunA:sun?sun[j]:-60,sunB:sun?sun[i]:-60,flag})
    this.roof(p,y1,roof,seed,shade)
    if(floor)this.roof(p,y0,style,seed,null,false)
  }
  tri(a,b,c,style,seed,flag=0,top=Math.max(a[1],b[1],c[1])){
    const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]]
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1
    n[0]/=l;n[1]/=l;n[2]/=l
    const h=Math.hypot(n[0],n[2])||1,i=this.pos.length/3
    for(const p of [a,b,c])this.vert(p[0],p[1],p[2],...n,(-(p[0]-a[0])*n[2]+(p[2]-a[2])*n[0])/h+400,-60,top,800,style,seed,0,flag)
    this.idx.push(i,i+1,i+2)
  }
  // Rings of the same point count, drawn as a smooth-sided tapering solid.
  loft(rings,style,seed,flag=0){
    for(let r=1;r<rings.length;r++){
      const a=rings[r-1],b=rings[r],n=a.length
      for(let i=0,j=n-1;i<n;j=i++){
        this.tri(a[j],a[i],b[i],style,seed,flag,b[i][1]);this.tri(a[j],b[i],b[j],style,seed,flag,b[i][1])
      }
    }
  }
  tube(a,b,ra,rb,n,style,seed,flag=0){
    const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d)||1
    d[0]/=l;d[1]/=l;d[2]/=l
    const s=Math.abs(d[1])>.92?[1,0,0]:[0,1,0]
    let u=[d[1]*s[2]-d[2]*s[1],d[2]*s[0]-d[0]*s[2],d[0]*s[1]-d[1]*s[0]]
    const m=Math.hypot(...u);u=u.map(q=>q/m)
    const v=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]]
    const ring=(p,r)=>Array.from({length:n},(_,i)=>{
      const t=(i+.5)/n*Math.PI*2,c=Math.cos(t)*r,e=Math.sin(t)*r
      return [p[0]+u[0]*c+v[0]*e,p[1]+u[1]*c+v[1]*e,p[2]+u[2]*c+v[2]*e]
    })
    this.loft([ring(a,ra),ring(b,rb)],style,seed,flag)
  }
  beam(a,b,w,style=7,seed=.5,flag=0){this.tube(a,b,w*.707,w*.707,4,style,seed,flag)}
  build(){
    const g=new T.BufferGeometry(),n=this.pos.length/3
    g.setAttribute('position',new T.BufferAttribute(new Float32Array(this.pos),3))
    g.setAttribute('normal',new T.BufferAttribute(new Int8Array(this.nor),4,true))
    g.setAttribute('face',new T.BufferAttribute(new Int16Array(this.face),4))
    g.setAttribute('info',new T.BufferAttribute(new Uint8Array(this.info),4))
    g.setIndex(new T.BufferAttribute(n>65535?new Uint32Array(this.idx):new Uint16Array(this.idx),1))
    g.computeBoundingSphere()
    this.pos=this.nor=this.face=this.info=null
    return g
  }
}
export const rect=(x,z,w,d,yaw=0)=>{
  const c=Math.cos(yaw),s=Math.sin(yaw)
  return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+a*w/2*c-b*d/2*s,z+a*w/2*s+b*d/2*c])
}
export const ring=(x,y,z,r,n,yaw=0)=>Array.from({length:n},(_,i)=>{
  const a=yaw-i/n*Math.PI*2
  return [x+Math.cos(a)*r,y,z+Math.sin(a)*r]
})
