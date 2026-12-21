import {CHUNK,LIMITS,CORE,SUN} from './map.js'

// The streets are painted from the vector map into one tile per 512 m block,
// at the resolution its distance deserves.
const path=(p,close)=>{
  const s=new Path2D()
  p.forEach((a,i)=>i?s.lineTo(a[0],a[1]):s.moveTo(a[0],a[1]))
  if(close)s.closePath()
  return s
}
const cached=(o,close)=>o.path??=path(o.points,close)
const green=['#46592f','#4d6034','#3f5430','#556539']
export function painter(map){
  let land
  function shoreline(){
    if(!land){land=new Path2D();for(const s of map.shore)land.addPath(cached(s,true))}
    return land
  }
  function reserved(c){
    c.clearRect(-CORE.x,CORE.north,CORE.x*2,CORE.south-CORE.north)
    c.clearRect(832,-1262,358,290)
  }
  function far(size=4096){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=size
    const c=canvas.getContext('2d'),w=LIMITS.x1-LIMITS.x0,h=LIMITS.z1-LIMITS.z0
    c.setTransform(size/w,0,0,size/h,-LIMITS.x0*size/w,-LIMITS.z0*size/h)
    c.fillStyle='#77756f';c.fill(shoreline(),'evenodd')
    c.globalCompositeOperation='source-atop'
    for(const p of map.parks){c.fillStyle=p.main?'#465a30':green[p.points.length%4];c.fill(cached(p,true))}
    c.fillStyle='rgba(76,66,58,.62)'
    for(const b of map.buildings)c.fillRect(b.x0,b.z0,b.x1-b.x0,b.z1-b.z0)
    c.lineJoin='round';c.strokeStyle='#4a4a4c'
    for(const r of map.roads)if(r.width>7){c.lineWidth=Math.max(8,r.width);c.stroke(cached(r))}
    c.setTransform(1,0,0,1,0,0)
    return canvas
  }
  function tile(i,j,size,canvas=document.createElement('canvas')){
    canvas.width=canvas.height=size
    const c=canvas.getContext('2d'),s=size/CHUNK,X=i*CHUNK,Z=j*CHUNK,k=(i+2048)*4096+j+2048
    c.setTransform(s,0,0,s,-X*s,-Z*s)
    c.fillStyle='#8a8781';c.fillRect(X,Z,CHUNK,CHUNK)
    for(const p of map.parkGrid.cells.get(k)||[]){c.fillStyle=p.main?'#4a5f32':green[p.points.length%4];c.fill(cached(p,true))}
    c.lineJoin='round';c.lineCap='round'
    const roads=(map.roadGrid.cells.get(k)||[]).filter(r=>!r.over),wide=roads.filter(r=>r.width>=5)
    const strokes=(list,colour,width,dash)=>{
      c.strokeStyle=colour;c.setLineDash(dash||[])
      for(const r of list){const w=width(r);if(w>0){c.lineWidth=w;c.stroke(cached(r))}}
    }
    strokes(wide,'#6d6b67',r=>r.width+8.4)          // building line gutter
    strokes(wide,'#a29f98',r=>r.width+7.4)          // sidewalk
    if(size>=512)strokes(wide,'#c3c0b8',r=>r.width+.9) // granite kerb
    strokes(roads,'#3b3c3f',r=>r.width)
    if(size>=512){
      c.lineCap='butt'
      strokes(roads.filter(r=>r.width>8&&r.width<13),'rgba(214,214,206,.55)',()=>.22,[3,9])
      const wides=roads.filter(r=>r.width>=13)
      strokes(wides,'rgba(218,218,210,.75)',r=>r.width*.5+.2,[3,9])
      strokes(wides,'#3b3c3f',r=>r.width*.5-.25)
      strokes(wides,'#c29a34',()=>.62);strokes(wides,'#3b3c3f',()=>.24)
      // Wheel tracks and oil darken the middle of each lane.
      strokes(roads,'rgba(20,20,22,.17)',r=>r.width*.3)
      if(size>=1024)crossings(c,roads)
      c.setLineDash([])
    }
    c.strokeStyle='#55524c';c.lineCap='butt'
    for(const r of map.runwayGrid.cells.get(k)||[]){
      c.strokeStyle='#4b4c4e';c.lineWidth=r.width;c.stroke(cached(r))
      c.strokeStyle='#d5d3c8';c.lineWidth=1;c.setLineDash([30,20]);c.stroke(cached(r));c.setLineDash([])
    }
    // One nonzero path keeps overlapping shadows from doubling up.
    const shadow=new Path2D(),reach=270
    const face=(a,b,d,e)=>{
      if((b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0])<0)[b,e]=[e,b]
      shadow.moveTo(a[0],a[1]);shadow.lineTo(b[0],b[1]);shadow.lineTo(d[0],d[1]);shadow.lineTo(e[0],e[1]);shadow.closePath()
    }
    const x0=X+Math.min(0,SUN.x*reach),x1=X+CHUNK+Math.max(0,SUN.x*reach),z0=Z+Math.min(0,SUN.z*reach),z1=Z+CHUNK+Math.max(0,SUN.z*reach)
    for(const q of map.solids.query(x0,z0,x1,z1)){
      const l=q.y1/SUN.rise,dx=-SUN.x*l,dz=-SUN.z*l
      if(Math.max(q.x1,q.x1+dx)<X||Math.min(q.x0,q.x0+dx)>X+CHUNK||Math.max(q.z1,q.z1+dz)<Z||Math.min(q.z0,q.z0+dz)>Z+CHUNK)continue
      const l0=q.y0/SUN.rise,ax=-SUN.x*l0,az=-SUN.z*l0,p=q.poly
      for(let n=0,m=p.length-1;n<p.length;m=n++)face([p[m][0]+ax,p[m][1]+az],[p[n][0]+ax,p[n][1]+az],[p[n][0]+dx,p[n][1]+dz],[p[m][0]+dx,p[m][1]+dz])
    }
    c.fillStyle='rgba(14,19,33,.56)';c.fill(shadow)
    c.fillStyle='rgba(22,32,16,.5)'
    for(const [x,z,h] of map.trees(i,j)){
      c.beginPath();c.ellipse(x-SUN.x*h*.5,z-SUN.z*h*.5,h*.36,h*.36,0,0,7);c.fill()
      if(size<512){c.fillStyle='#3c4f26';c.beginPath();c.arc(x,z,h*.34,0,7);c.fill();c.fillStyle='rgba(22,32,16,.5)'}
    }
    c.globalCompositeOperation='destination-in';c.fillStyle='#000';c.fill(shoreline(),'evenodd')
    c.globalCompositeOperation='source-over';reserved(c)
    return canvas
  }
  // Zebra crossings wherever two streets share a node.
  function crossings(c,roads){
    const nodes=new Map()
    for(const r of roads)if(r.width>5)r.points.forEach((p,i)=>{
      const k=Math.round(p[0]*2)+','+Math.round(p[1]*2),list=nodes.get(k)
      if(list)list.push([r,i]);else nodes.set(k,[[r,i]])
    })
    c.strokeStyle='rgba(222,221,213,.8)'
    for(const list of nodes.values()){
      if(new Set(list.map(a=>a[0])).size<2)continue
      const arms=[]
      for(const [r,i] of list)for(const n of [-1,1]){
        const a=r.points[i],b=r.points[i+n]
        if(b){const l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>9)arms.push({a,x:(b[0]-a[0])/l,z:(b[1]-a[1])/l,w:r.width})}
      }
      if(arms.length<3)continue
      for(const m of arms){
        let cross=0
        for(const o of arms)if(Math.abs(o.x*m.x+o.z*m.z)<.6)cross=Math.max(cross,o.w)
        if(!cross)continue
        const d=cross*.5+2.8,x=m.a[0]+m.x*d,z=m.a[1]+m.z*d,h=m.w*.5-.4
        c.lineWidth=3;c.setLineDash([.55,.6]);c.beginPath()
        c.moveTo(x-m.z*h,z+m.x*h);c.lineTo(x+m.z*h,z-m.x*h);c.stroke()
      }
    }
  }
  return {far,tile}
}
