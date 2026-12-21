// IRONCLAD: the real New York around the destructible district.
// Map data © OpenStreetMap contributors, ODbL 1.0. No rendering in here, so
// the coastline, buildings and collisions can be tested without a browser.
//
// The detailed district is a stretch of the East River at the Queensboro
// Bridge. The map is turned a quarter so that the river runs along x:
//   +x uptown, -x downtown, -z Manhattan (west), +z Queens (east).
export const CORE={x:832,north:-1236,south:820}
export const LIMITS={x0:-25200,x1:14300,z0:-15300,z1:22600}
export const CELL=64,CHUNK=512,SEA=-5
// Daylight in weather21.js. Shadows baked in the map use the same bearing.
const sun=[-.44,.885,.62],run=Math.hypot(sun[0],sun[2])
export const SUN={x:sun[0]/run,z:sun[2]/run,rise:sun[1]/run}

const midRiver=mz=>2140-70*Math.tanh((mz+1090)/700)
export const place=(mx,mz)=>[-(mz+1090),mx-midRiver(mz)]
export function lonLat(lon,lat){
  const x=(lon+73.9855)*84415,y=(lat-40.758)*111070,c=Math.cos(29*Math.PI/180),s=Math.sin(29*Math.PI/180)
  return place(x*c-y*s,-x*s-y*c)
}
export const inCore=(x,z,pad=0)=>Math.abs(x)<=CORE.x+pad&&z>=CORE.north-pad&&z<=CORE.south+pad
// The reservoir works and their spillway occupy the shore beside the district.
const works=(x,z,pad)=>x>832-pad&&x<1190+pad&&z>-1262-pad&&z<-972+pad
export const reserved=(x,z,pad=0)=>inCore(x,z,pad)||works(x,z,pad)
export const hash=(a,b=0)=>{
  let h=Math.imul(a^0x9e3779b9,0x85ebca6b)^Math.imul(b+0x7f4a7c15|0,0xc2b2ae35)
  h^=h>>>15;h=Math.imul(h,0x2c1b3c6d);h^=h>>>12
  return (h>>>0)/4294967296
}
export function area(p){
  let a=0
  for(let i=0,j=p.length-1;i<p.length;j=i++)a+=p[j][0]*p[i][1]-p[i][0]*p[j][1]
  return a/2
}
export function inside(p,x,z){
  let r=false
  for(let i=0,j=p.length-1;i<p.length;j=i++){
    const a=p[i],b=p[j]
    if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])r=!r
  }
  return r
}
export function parse(bytes){
  const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),items=[]
  let i=0
  while(i<bytes.byteLength){
    const type=String.fromCharCode(d.getUint8(i)),style=d.getUint8(i+1),h=d.getUint16(i+2,true)/10
    const x=d.getInt16(i+4,true),z=d.getInt16(i+6,true),n=d.getUint16(i+8,true),s=type==='c'?1:.25
    if(!'brtapwc'.includes(type)||n<2||i+10+n*4>bytes.byteLength)throw Error('Corrupt New York record at '+i)
    i+=10
    const points=[]
    for(let k=0;k<n;k++,i+=4)points.push(place(x+d.getInt16(i,true)*s,z+d.getInt16(i+2,true)*s))
    items.push({type,style,h,points})
  }
  return items
}
const box=p=>{
  let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
  for(const [x,z] of p){if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z}
  return {x0,x1,z0,z1}
}
const key=(i,j)=>(i+2048)*4096+j+2048
export class Grid{
  constructor(size){this.size=size;this.cells=new Map()}
  add(item,b=item,pad=0){
    const s=this.size
    for(let i=Math.floor((b.x0-pad)/s);i<=Math.floor((b.x1+pad)/s);i++)for(let j=Math.floor((b.z0-pad)/s);j<=Math.floor((b.z1+pad)/s);j++){
      const k=key(i,j),list=this.cells.get(k)
      if(list)list.push(item);else this.cells.set(k,[item])
    }
  }
  at(x,z){return this.cells.get(key(Math.floor(x/this.size),Math.floor(z/this.size)))}
  // Every distinct item whose cell touches the rectangle.
  query(x0,z0,x1,z1){
    const out=new Set(),s=this.size
    for(let i=Math.floor(x0/s);i<=Math.floor(x1/s);i++)for(let j=Math.floor(z0/s);j<=Math.floor(z1/s);j++){
      const list=this.cells.get(key(i,j))
      if(list)for(const a of list)out.add(a)
    }
    return out
  }
}
const about=(p,s)=>{
  let x=0,z=0
  for(const a of p){x+=a[0];z+=a[1]}
  x/=p.length;z/=p.length
  return p.map(a=>[x+(a[0]-x)*s,z+(a[1]-z)*s])
}
// Styles: 0 curtain wall, 1 brick, 2 brownstone, 3 limestone, 4 dark glass,
// 5 concrete, 6 plain fitting, 7 steel, 8 polished crown, 9 weathered copper.
export function buildMap(items){
  const roads=[],parks=[],rails=[],runways=[],buildings=[],shore=[]
  const solids=new Grid(CELL),chunks=new Grid(CHUNK),roadGrid=new Grid(CHUNK),parkGrid=new Grid(CHUNK)
  const waiting=[]
  let seen=0
  const rows=new Map(),ROW=128
  function edge(a,b){
    if(a[1]===b[1])return
    const lo=Math.min(a[1],b[1]),hi=Math.max(a[1],b[1])
    for(let r=Math.floor(lo/ROW);r<=Math.floor(hi/ROW);r++){
      let list=rows.get(r)
      if(!list)rows.set(r,list=[])
      list.push(a[0],a[1],b[0],b[1])
    }
  }
  // A solid is an upright prism with outward normals per wall.
  function solid(poly,y0,y1){
    if(area(poly)<0)poly=[...poly].reverse()
    const s={poly,y0,y1,...box(poly),mark:0}
    solids.add(s,s,.6)
    return s
  }
  function chunkOf(b){
    const x=(b.x0+b.x1)/2,z=(b.z0+b.z1)/2
    chunks.add(b,{x0:x,x1:x,z0:z,z1:z})
  }
  function building(poly,h,style,seed){
    const b={...box(poly),h,style,seed,tiers:[],area:Math.abs(area(poly))}
    const span=Math.min(b.x1-b.x0,b.z1-b.z0)
    // Prewar towers step back above the street wall. Zoning did this to
    // most of Midtown, and it is what makes the skyline read as New York.
    if(h>64&&b.area>520&&span>20&&(style===1||style===3||style===5)&&poly.length<15){
      const a=.44+.18*hash(seed,1),c=.74+.1*hash(seed,2)
      b.tiers.push([poly,0,h*a],[about(poly,.84),h*a,h*c],[about(poly,.66),h*c,h])
    }else if(h>110&&b.area>700&&poly.length<15&&hash(seed,3)<.45)
      b.tiers.push([poly,0,h*.12],[about(poly,.88),h*.12,h])
    else b.tiers.push([poly,0,h])
    b.tiers=b.tiers.map(([p,y0,y1])=>solid(p,y0,y1))
    for(const t of b.tiers)t.owner=b
    buildings.push(b);chunkOf(b)
    return b
  }
  for(const {type,style,h,points} of items){
    seen++
    if(type==='c'||type==='w'){
      const b=box(points)
      for(let i=0,j=points.length-1;i<points.length;j=i++)edge(points[j],points[i])
      shore.push({points,lake:type==='w',...b})
    }else if(type==='b'){
      const b=box(points)
      if(b.x1>-CORE.x-13&&b.x0<CORE.x+13&&b.z1>CORE.north-13&&b.z0<CORE.south+13)continue
      if(reserved((b.x0+b.x1)/2,(b.z0+b.z1)/2,20))continue
      waiting.push([points,h,style,seen,b])
    }else if(type==='r'){
      const r={points,width:h,bridge:style===1,...box(points)}
      roads.push(r);roadGrid.add(r,r,h)
    }else if(type==='p'){
      const p={points,main:style===1,...box(points)}
      parks.push(p);parkGrid.add(p,p)
    }else (type==='t'?rails:runways).push({points,width:h,...box(points)})
  }
  const railGrid=new Grid(CHUNK),runwayGrid=new Grid(CHUNK)
  for(const r of rails)railGrid.add(r,r,6)
  for(const r of runways)runwayGrid.add(r,r,40)
  const shoreGrid=new Grid(CHUNK)
  for(const s of shore)for(let i=0,p=s.points,j=p.length-1;i<p.length;j=i++){
    const e={a:p[j],b:p[i],...box([p[j],p[i]])};shoreGrid.add(e)
  }
  // Even-odd over coastlines and lakes together: a lake turns land to water.
  function land(x,z){
    const list=rows.get(Math.floor(z/ROW))
    if(!list)return false
    let r=false
    for(let i=0;i<list.length;i+=4){
      const b=list[i+1],d=list[i+3]
      if((b>z)!==(d>z)&&x<(list[i+2]-list[i])*(z-b)/(d-b)+list[i])r=!r
    }
    return r
  }
  const ground=(x,z)=>land(x,z)?0:SEA
  // Bridge piers and moored barges are mapped as buildings. Leave them out.
  for(const [points,h,style,id,b] of waiting)if(land((b.x0+b.x1)/2,(b.z0+b.z1)/2))building(points,h,style,id)
  let stamp=0
  const breached=(s,o,d,t,k)=>{
    const x=o.x+d.x*t,y=o.y+d.y*t,z=o.z+d.z*t
    for(const h of s.wound.holes){const r=h.w*k;if((h.x-x)**2+(h.y-y)**2+(h.z-z)**2<r*r)return true}
    return false
  }
  // Same contract as the district: the returned point is the centre of the
  // swept sphere at contact. A ray that starts inside a solid may leave it.
  function ray(o,d,max,r=0){
    let best=max,nx=0,ny=0,nz=0,found=null
    const flat=Math.hypot(d.x,d.z),end=flat<1e-6?0:max
    stamp++
    for(let t=0;;t=Math.min(end,t+CELL*.5/Math.max(flat,1e-6))){
      if(t>best)break
      const x=o.x+d.x*t,z=o.z+d.z*t
      for(let i=Math.floor((x-r-CELL*.5)/CELL);i<=Math.floor((x+r+CELL*.5)/CELL);i++)
      for(let j=Math.floor((z-r-CELL*.5)/CELL);j<=Math.floor((z+r+CELL*.5)/CELL);j++){
        const list=solids.cells.get(key(i,j))
        if(list)for(const s of list){
          if(s.mark===stamp)continue
          s.mark=stamp
          const hi=Math.max(o.y,o.y+d.y*best),lo=Math.min(o.y,o.y+d.y*best)
          if(lo>s.y1+r||hi<s.y0-r)continue
          if(d.y<0&&o.y>=s.y1+r-1e-4){
            const t=Math.max(0,(s.y1+r-o.y)/d.y)
            if(t<best&&inside(s.poly,o.x+d.x*t,o.z+d.z*t)&&!(s.wound&&breached(s,o,d,t,.66))){best=t;nx=nz=0;ny=1;found=s}
          }else if(d.y>0&&s.y0>0&&o.y<=s.y0-r+1e-4){
            const t=Math.max(0,(s.y0-r-o.y)/d.y)
            if(t<best&&inside(s.poly,o.x+d.x*t,o.z+d.z*t)){best=t;nx=nz=0;ny=-1;found=s}
          }
          if(s.wound&&s.floors)for(const y of s.floors){
            // Floors that are still there hold a pilot inside a damaged tower.
            if(y>s.y1||d.y===0)continue
            const side=d.y<0?1:-1,plane=y+(side>0?0:-.36)+side*r
            if(side>0?o.y<plane-1e-3:o.y>plane+1e-3)continue
            const t=Math.max(0,(plane-o.y)/d.y)
            if(t<best&&inside(s.poly,o.x+d.x*t,o.z+d.z*t)&&!breached(s,o,d,t,.66)){best=t;nx=nz=0;ny=side;found=s}
          }
          if(flat<1e-6)continue
          const p=s.poly
          for(let k=0,q=p.length-1;k<p.length;q=k++){
            const a=p[q],b=p[k],ex=b[0]-a[0],ez=b[1]-a[1],len=Math.hypot(ex,ez)
            if(len<.01)continue
            let ox=ez/len,oz=-ex/len,facing=d.x*ox+d.z*oz
            if(facing>=-1e-7){
              // The far wall of a damaged building is solid from inside too.
              if(!s.wound||facing<1e-7||!inside(p,o.x,o.z))continue
              ox=-ox;oz=-oz;facing=-facing
            }
            const gap=(o.x-a[0])*ox+(o.z-a[1])*oz
            if(gap<-.05)continue
            const t=Math.max(0,(gap-r)/-facing)
            if(t>=best)continue
            const y=o.y+d.y*t
            if(y>s.y1+r*.5||y<s.y0-r*.5)continue
            const along=((o.x+d.x*t-a[0])*ex+(o.z+d.z*t-a[1])*ez)/len
            if(along<-r||along>len+r||s.wound&&breached(s,o,d,t,.82))continue
            best=t;nx=ox;ny=0;nz=oz;found=s
          }
        }
      }
      if(t>=end)break
    }
    return found?{distance:best,normal:[nx,ny,nz],solid:found}:null
  }
  // Coarse roof heights, filled on demand, drive the sun line on the walls.
  const heights=new Map(),STEP=8,N=CHUNK/STEP
  function field(i,j){
    const k=key(i,j)
    let f=heights.get(k)
    if(f)return f
    heights.set(k,f=new Uint16Array(N*N))
    const X=i*CHUNK,Z=j*CHUNK
    for(const s of solids.query(X,Z,X+CHUNK-1,Z+CHUNK-1)){
      if(s.y0>0&&s.y0<30)continue
      for(let a=Math.max(0,Math.ceil((s.x0-X)/STEP-.5));a<N&&X+(a+.5)*STEP<=s.x1;a++)
      for(let b=Math.max(0,Math.ceil((s.z0-Z)/STEP-.5));b<N&&Z+(b+.5)*STEP<=s.z1;b++)
        if(f[b*N+a]<s.y1&&inside(s.poly,X+(a+.5)*STEP,Z+(b+.5)*STEP))f[b*N+a]=s.y1
    }
    return f
  }
  function shade(x,z){
    let top=0
    for(let t=11;t<330;t+=t<90?7:12){
      const X=x+SUN.x*t,Z=z+SUN.z*t,i=Math.floor(X/CHUNK),j=Math.floor(Z/CHUNK),f=field(i,j)
      const y=f[Math.floor((Z-j*CHUNK)/STEP)*N+Math.floor((X-i*CHUNK)/STEP)]-t*SUN.rise
      if(y>top)top=y
    }
    return top
  }
  const clear=(x,z,pad=2)=>{
    const list=solids.at(x,z)
    if(list)for(const s of list)if(s.y0<9&&x>s.x0-pad&&x<s.x1+pad&&z>s.z0-pad&&z<s.z1+pad&&inside(s.poly,x,z))return false
    return true
  }
  // Trees are a pure function of the chunk, so their painted shade and the
  // instanced crowns always agree.
  const groves=new Map()
  function trees(i,j){
    const k=key(i,j)
    if(groves.has(k))return groves.get(k)
    const X=i*CHUNK,Z=j*CHUNK,out=[]
    const list=parkGrid.cells.get(k)||[],big=list.filter(p=>(p.x1-p.x0)*(p.z1-p.z0)>900)
    if(big.length)for(let a=0;a<36;a++)for(let b=0;b<36;b++){
      const n=a*36+b,x=X+(a+hash(k+n,4))*CHUNK/36,z=Z+(b+hash(k+n,5))*CHUNK/36
      // Leave lawns open: clumps follow a slow wave through the park.
      if(Math.sin(x*.019+1.3*Math.sin(z*.011))+Math.sin(z*.023-x*.007)<-.55||reserved(x,z,9))continue
      if(big.some(p=>x>p.x0&&x<p.x1&&z>p.z0&&z<p.z1&&inside(p.points,x,z))&&land(x,z)&&clear(x,z)&&offRoad(x,z,2.4))
        out.push([x,z,8+7*hash(k+n,6),hash(k+n,7)])
    }
    for(const r of roadGrid.cells.get(k)||[]){
      if(r.bridge||r.width>13||r.width<6)continue
      let left=9
      for(let q=1;q<r.points.length;q++){
        const [ax,az]=r.points[q-1],[bx,bz]=r.points[q],len=Math.hypot(bx-ax,bz-az)
        for(;left<len;left+=17){
          const x=ax+(bx-ax)*left/len,z=az+(bz-az)*left/len
          if(x<X||x>=X+CHUNK||z<Z||z>=Z+CHUNK)continue
          for(const s of [-1,1]){
            const id=Math.round(x*7+z*13)+s
            if(hash(id,8)>.46)continue
            const u=x-s*(bz-az)/len*(r.width*.5+2),v=z+s*(bx-ax)/len*(r.width*.5+2)
            if(!reserved(u,v,9)&&clear(u,v,1.2)&&land(u,v)&&offRoad(u,v,.7))out.push([u,v,5.5+3.5*hash(id,9),hash(id,10)])
          }
        }
        left-=len
      }
    }
    if(groves.size>400)groves.clear()
    groves.set(k,out)
    return out
  }
  function offRoad(x,z,pad){
    const list=roadGrid.at(x,z)
    if(list)for(const r of list){
      const w=r.width*.5+pad
      if(x<r.x0-w||x>r.x1+w||z<r.z0-w||z>r.z1+w)continue
      for(let q=1;q<r.points.length;q++){
        const [ax,az]=r.points[q-1],[bx,bz]=r.points[q],ex=bx-ax,ez=bz-az,l=ex*ex+ez*ez
        const t=l?Math.max(0,Math.min(1,((x-ax)*ex+(z-az)*ez)/l)):0
        if((ax+ex*t-x)**2+(az+ez*t-z)**2<w*w)return false
      }
    }
    return true
  }
  return {roads,parks,buildings,shore,solids,chunks,roadGrid,parkGrid,railGrid,runwayGrid,shoreGrid,
    land,ground,ray,shade,trees,solid,offRoad}
}
