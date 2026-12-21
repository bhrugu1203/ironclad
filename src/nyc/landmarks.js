import {place,lonLat,hash} from './map.js'
import {Batch,rect,ring} from './batch.js'

// Hand-built silhouettes for the structures left out of the footprint data.
// Every piece the pilot can touch also becomes a collision solid.
export function landmarks(map){
  const chart=map
  const out=[]
  // Towers marked with a style can be brought down like any other building.
  const group=(x,z,make,style=-1)=>{
    const b=new Batch(x,z),tiers=[],site={solid(...a){const s=map.solid(...a);tiers.push(s);return s}}
    make(b,style<0?map:Object.assign(Object.create(map),site))
    const s={batch:b,x,z};out.push(s)
    if(style>=0){
      s.building={site:[x,z],style,seed:out.length,tiers,area:(tiers[0].x1-tiers[0].x0)*(tiers[0].z1-tiers[0].z0),h:Math.max(...tiers.map(t=>t.y1))}
      for(const t of tiers)t.owner=s.building
    }
  }
  // Footprints are [cross-town, along the avenue, top].
  function steps(b,x,z,stages,style,seed,flood=1e9,map=chart){
    let y=0
    for(const [w,d,top] of stages){
      const p=rect(x,z,d,w)
      b.prism(p,y,top,style,seed,{flag:top>flood?2:0,shade:map.shade});map.solid(p,y,top);y=top
    }
  }
  function mast(b,x,z,base,top,r,map=chart){
    const h=top-base
    for(let i=0;i<5;i++)b.tube([x,base+h*i/5,z],[x,base+h*(i+1)/5,z],r*(1-i*.17),r*(.9-i*.17),8,7,.5)
    b.tube([x,top-.4,z],[x,top+1.6,z],.9,.5,6,7,.97)
    map.solid(rect(x,z,r,r),base,top)
  }
  const [ex,ez]=place(503,935)
  group(ex,ez,(b,map)=>{
    steps(b,ex,ez,[[128,59,26],[110,54,61],[91,52,86],[74,48,104],[66,43,224],[61,42,246],[55,39,272],[47,36,295],[37,33,318],[30,30,326]],3,.31,247,map)
    b.loft([ring(ex,326,ez,11,12),ring(ex,366,ez,8.2,12),ring(ex,376,ez,5.4,12),ring(ex,381,ez,2.6,12)],8,.3)
    map.solid(rect(ex,ez,19,19),326,366);map.solid(rect(ex,ez,9,9),366,381)
    mast(b,ex,ez,381,443,2.6,map)
  },3)
  const [cx,cz]=place(1093,207)
  group(cx,cz,(b,map)=>{
    steps(b,cx,cz,[[82,55,39],[63,48,73],[48,42,178],[43,39,215],[37,37,237]],3,.12,1e9,map)
    // Seven terraced stainless arches.
    for(let i=0;i<7;i++){
      const r=20-i*2.55,y=234+i*8
      b.loft([ring(cx,y,cz,r*1.12,8,.393),ring(cx,y+5,cz,r*1.04,8,.393),ring(cx,y+9,cz,r*.86,8,.393),ring(cx,y+12,cz,r*.55,8,.393)],8,.2)
      map.solid(rect(cx,cz,r*1.6,r*1.6),y,y+8)
    }
    b.loft([ring(cx,286,cz,2.6,8),ring(cx,302,cz,1,8),ring(cx,319,cz,.12,8)],8,.9)
    map.solid(rect(cx,cz,2.4,2.4),288,317)
    for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4;b.beam([cx+Math.cos(a)*24,214,cz+Math.sin(a)*24],[cx+Math.cos(a)*31,217,cz+Math.sin(a)*31],1.8,8,.4)}
  },3)
  const [wx,wz]=place(378,5505)
  group(wx,wz,b=>{
    const lower=rect(wx,wz,64,64),upper=rect(wx,wz,45.25,45.25,Math.PI/4)
    b.prism(lower,0,56,4,.2,{shade:map.shade});map.solid(lower,0,56)
    const lo=lower.map(p=>[p[0],56,p[1]]),hi=[0,1,2,3].map(i=>{const p=upper[i];return [p[0],417,p[1]]})
    // Pair every lower edge with the upper corner in front of it.
    for(let i=0;i<4;i++){
      const a=lo[i],c=lo[(i+1)%4],mx=(a[0]+c[0])/2-wx,mz=(a[2]+c[2])/2-wz
      const near=(x,z)=>hi.reduce((s,p)=>(p[0]-wx)*x+(p[2]-wz)*z>(s[0]-wx)*x+(s[2]-wz)*z?p:s)
      const t=near(mx,mz),e=lo[(i+2)%4],next=near((c[0]+e[0])/2-wx,(c[2]+e[2])/2-wz)
      b.tri(a,t,c,0,.62);b.tri(c,t,next,0,.62)
    }
    b.roof(upper,417,5,.4)
    for(let y=56;y<417;y+=30){
      const t=Math.min(1,(y+30-56)/361),p=[]
      const all=lower.flatMap(q=>upper.map(r=>[q,r,(q[0]-r[0])**2+(q[1]-r[1])**2])).sort((m,n)=>m[2]-n[2]).slice(0,8)
      for(const [q,r] of all)p.push([q[0]+(r[0]-q[0])*t,q[1]+(r[1]-q[1])*t])
      p.sort((m,n)=>Math.atan2(m[1]-wz,m[0]-wx)-Math.atan2(n[1]-wz,n[0]-wx))
      map.solid(p,y,Math.min(417,y+30))
    }
    b.tube([wx,417,wz],[wx,423,wz],19,19,24,7,.7);mast(b,wx,wz,417,541,3.4)
  })
  const [hx,hz]=place(-888,1005)
  group(hx,hz,(b,map)=>{
    steps(b,hx,hz,[[104,69,46],[66,58,312],[54,48,355],[42,38,369],[31,27,383],[14,18,395]],0,.77,1e9,map)
    const deck=[[hx-12,hz+24],[hx+12,hz+24],[hx+3,hz+52],[hx-3,hz+52]]
    b.prism(deck,336,341,7,.7,{floor:true});map.solid(deck,336,341)
  },0)
  const [vx,vz]=place(785,204)
  group(vx,vz,(b,map)=>{
    steps(b,vx,vz,[[67,60,100],[57,55,301],[48,48,342],[34,36,364],[18,26,397]],0,.35,340,map)
    mast(b,vx,vz,397,427,1.6,map)
  },0)
  // Calder Tower. The roof pad is the pilot's front door.
  const [tx,tz]=place(-350,413)
  group(tx,tz,b=>{
    steps(b,tx,tz,[[78,64,31],[66,55,185],[62,49,278],[59,48,322]],4,.3)
    for(const s of [-1,1])for(const t of [-1,1]){
      b.beam([tx+s*28,0,tz+t*33.5],[tx+s*24.6,336,tz+t*30],3,7,.4)
      b.beam([tx+s*29.6,31,tz+t*34.4],[tx+s*25.8,337,tz+t*30.8],.7,7,.02)
      b.loft([ring(tx+s*24.6,322,tz+t*30,3.4,4),ring(tx+s*20,372,tz+t*30,.5,4)],7,.45)
    }
    const slab=rect(tx,tz,70,74)
    b.prism(slab,322,325.5,7,.45,{floor:true});map.solid(slab,322,325.5)
    b.tube([tx,325.5,tz],[tx,327,tz],23,21,48,7,.3)
    b.roof(ring(tx,0,tz,21,48).map(p=>[p[0],p[2]]),327,6,.1)
    map.solid(ring(tx,0,tz,21,16).map(p=>[p[0],p[2]]),325.5,327)
    for(let i=0;i<48;i+=2){
      const p=ring(tx,327.04,tz,19.4,48)
      b.beam(p[i],p[i+1],.34,7,.02)
    }
    for(const s of [-1,1])b.beam([tx-7,327.05,tz+s*4],[tx+7,327.05,tz+s*4],.5,7,.02)
    b.beam([tx,327.05,tz-4],[tx,327.05,tz+4],.5,7,.02)
  })
  // Statue of Liberty: star fort, pedestal, drapery, crown, tablet, torch.
  const [lx,lz]=place(-651,9098)
  group(lx,lz,b=>{
    const star=Array.from({length:22},(_,i)=>{const a=i*Math.PI/11,r=i%2?33:47;return [lx+Math.cos(a)*r,lz+Math.sin(a)*r]})
    b.prism(star,0,9,3,.2,{roof:6});map.solid(star,0,9)
    const y0=9
    for(const [w,y,t,s] of [[27,9,20,3],[20,20,26,3],[17,26,43,3],[20,43,47,3]]){const p=rect(lx,lz,w,w,.5);b.prism(p,y,t,6,.95);map.solid(p,y,t)}
    const yaw=2.6,c=Math.cos(yaw),s=Math.sin(yaw),at=(x,y,z)=>[lx+x*c-z*s,y,lz+x*s+z*c]
    const fold=(y,r,z=0,amp=.11)=>Array.from({length:28},(_,i)=>{const a=-i/28*Math.PI*2,k=r*(1+amp*(i%2?1:-1));return at(Math.cos(a)*k,y,z+Math.sin(a)*k*.86)})
    b.loft([fold(47,6.9),fold(52,6.4),fold(60,5.5,.1),fold(66,4.9,.2),fold(70,5.2,.2,.07),fold(74,4.9,.2,.05),fold(77,3.4,.2,.03),fold(79,1.7,.4,0)],9,.3,2)
    b.loft([fold(78,1.5,.5,0),fold(80,2.1,.6,0),fold(83,2.3,.6,0),fold(85.4,1.8,.4,0),fold(86.6,.4,.3,0)],9,.3,2)
    b.loft([fold(84,2.6,.5,0),fold(85.3,2.7,.5,0)],9,.3,2)
    for(let i=0;i<7;i++){const a=(i-3)*.5;b.tube(at(Math.sin(a)*2.2,85.2+Math.cos(a),.6),at(Math.sin(a)*6,85.6+Math.cos(a)*4.4,1.2),.42,.05,5,9,.3,2)}
    b.tube(at(-3.6,75.5,.3),at(-5.6,83,1.2),1.9,1.3,10,9,.3,2);b.tube(at(-5.6,83,1.2),at(-6,90.4,1.6),1.25,.8,10,9,.3,2)
    b.tube(at(-6,90,1.6),at(-6,91.4,1.6),.8,2,12,9,.3,2);b.tube(at(-6,91.4,1.6),at(-6,95,1.6),1.35,.15,10,10,.13)
    b.tube(at(3.8,75.4,.4),at(5.8,69,2),1.8,1.4,10,9,.3,2);b.tube(at(5.8,69,2),at(4.6,69.4,4.8),1.3,.9,10,9,.3,2)
    const q=[at(2.6,66,5),at(6.6,66.4,4),at(6,74,3.2),at(2,73.6,4.2)]
    b.tri(q[0],q[2],q[1],9,.3,2);b.tri(q[0],q[3],q[2],9,.3,2);b.tri(q[0],q[1],q[2],9,.3,2);b.tri(q[0],q[2],q[3],9,.3,2)
    for(const [r,a,t] of [[12.6,47,58],[10.6,58,76],[4.4,76,86.4]])map.solid(rect(lx,lz,r,r,yaw),a,t)
    const torch=at(-6,0,1.6);map.solid(rect(torch[0],torch[2],3.2,3.2,yaw),86,93)
  })
  function suspension(a,b2,{deck,tower,side,width,seed,stone,ramp=330}){
    const dx=b2[0]-a[0],dz=b2[1]-a[1],span=Math.hypot(dx,dz),ux=dx/span,uz=dz/span,yaw=Math.atan2(uz,ux)
    const at=(s,o=0)=>[a[0]+ux*s-uz*o,a[1]+uz*s+ux*o]
    group((a[0]+b2[0])/2,(a[1]+b2[1])/2,b=>{
      const road=s=>{
        const out=Math.max(-side-s,s-span-side,0)
        return Math.max(.4,deck*(1-out/ramp))
      }
      for(let s=-side-ramp;s<span+side+ramp-1;s+=20){
        const y=(road(s)+road(s+20))/2,p=at(s+10),q=rect(p[0],p[1],20.4,width,yaw)
        if(y<.9)continue
        b.prism(q,y-1.7,y,stone?6:7,seed,{floor:true,roof:6});map.solid(q,y-1.7,y)
        for(const o of [-width/2,width/2]){
          const m=at(s,o),n=at(s+20,o)
          b.beam([m[0],road(s)+1.6,m[1]],[n[0],road(s+20)+1.6,n[1]],.3,7,seed)
          if(s>=-side&&s<span+side){
            b.beam([m[0],road(s)-4.4,m[1]],[n[0],road(s+20)-4.4,n[1]],.8,7,seed)
            b.beam([m[0],road(s)-4.4,m[1]],[n[0],road(s+20),n[1]],.5,7,seed)
          }
        }
        if((s<-side||s>=span+side)&&y>4)for(const o of [-width*.35,width*.35]){const m=at(s,o);b.beam([m[0],-6,m[1]],[m[0],y-1.5,m[1]],2.2,6,.6)}
      }
      for(const s of [0,span]){
        const leg=(o,w,d,y0,y1)=>{const p=at(s,o),q=rect(p[0],p[1],d,w,yaw);b.prism(q,y0,y1,stone?6:7,seed);map.solid(q,y0,y1)}
        if(stone){
          const w=width/2+1
          for(const o of [-w,0,w])leg(o,5.4,15,-8,tower-9)
          leg(0,width+9,16,-8,deck-6);leg(0,width+8,16.4,tower-10,tower-2);leg(0,width+10,18,tower-2,tower)
          // Pointed Gothic heads between the piers.
          for(const m of [-1,1])for(let i=0;i<5;i++)for(const e of [-1,1]){
            const p=at(s,m*w/2+e*(w/2-3.2-i*.5)),q=rect(p[0],p[1],14,1+i*1.05,yaw);b.prism(q,tower-24+i*2.9,tower-9,6,seed)
          }
        }else{
          const w=width/2+1.6
          for(const o of [-w,w])leg(o,4.4,7,-8,tower)
          for(let y=deck+16,i=0;y<tower-4;y+=26,i++){
            const p=at(s,-w),q=at(s,w),t=Math.min(tower-3,y+26)
            b.beam([p[0],y,p[1]],[q[0],y,q[1]],3,7,seed)
            b.beam([p[0],y,p[1]],[q[0],t,q[1]],1.4,7,seed);b.beam([q[0],y,q[1]],[p[0],t,p[1]],1.4,7,seed)
          }
          leg(0,width+9,8,tower-5,tower)
        }
        for(const o of [-width/2,width/2]){const p=at(s,o);b.tube([p[0],tower,p[1]],[p[0],tower+2,p[1]],.8,.4,6,7,.97)}
      }
      const cable=s=>s<0?deck+(tower-deck)*(1+s/side)**1.35:s>span?deck+(tower-deck)*Math.max(0,1-(s-span)/side)**1.35:deck+4+(tower-deck-4)*(2*s/span-1)**2
      for(const o of [-width/2,width/2]){
        const n=Math.ceil((span+2*side)/14)
        for(let i=0;i<n;i++){
          const s=-side+(span+2*side)*i/n,t=-side+(span+2*side)*(i+1)/n,p=at(s,o),q=at(t,o)
          b.tube([p[0],cable(s),p[1]],[q[0],cable(t),q[1]],.42,.42,5,7,seed)
          if(cable(s)>deck+2)b.beam([p[0],deck,p[1]],[p[0],cable(s),p[1]],.13,7,seed)
        }
      }
    })
  }
  const span=(a,b)=>[lonLat(a[1],a[0]),lonLat(b[1],b[0])]
  suspension(...span([40.7077,-73.9990],[40.7045,-73.9945]),{deck:41,tower:84,side:284,width:26,seed:.9,stone:true})
  suspension(...span([40.7095,-73.9920],[40.7055,-73.9893]),{deck:41,tower:98,side:221,width:34,seed:.85})
  suspension(...span([40.7147,-73.9746],[40.7125,-73.9696]),{deck:43,tower:94,side:181,width:35,seed:.5})
  suspension(...span([40.8502,-73.9490],[40.8537,-73.9585]),{deck:65,tower:184,side:190,width:36,seed:.3})
  suspension(...span([40.6048,-74.0517],[40.6085,-74.0375]),{deck:69,tower:211,side:370,width:31,seed:.55,ramp:600})
  // Times Square: video walls on the real buildings that face the square.
  const [sx,sz]=place(0,0)
  {
    let n=0
    for(const e of map.buildings){
      if(e.x1<sx-260||e.x0>sx+230||e.z1<sz-75||e.z0>sz+75)continue
      const s=e.tiers[0],p=s.poly
      for(let i=0,j=p.length-1;i<p.length;j=i++){
        const a=p[j],c=p[i],l=Math.hypot(c[0]-a[0],c[1]-a[1])
        if(l<9||l>90)continue
        const nx=(c[1]-a[1])/l,nz=-(c[0]-a[0])/l,mx=(a[0]+c[0])/2,mz=(a[1]+c[1])/2
        // Only walls that look onto open street.
        if([6,12,18].some(d=>(map.solids.at(mx+nx*d,mz+nz*d)||[]).some(q=>q.y0<9&&mx+nx*d>q.x0&&mx+nx*d<q.x1&&mz+nz*d>q.z0&&mz+nz*d<q.z1)))continue
        let y=6
        for(let k=0;k<4&&y<Math.min(s.y1-5,72);k++){
          const h=Math.min(s.y1-y-1,6+14*hash(n,3)),w0=.04+.2*hash(n,4),w1=.96-.2*hash(n,5)
          if(h>4&&hash(n,6)<.82){
            const q=t=>[a[0]+(c[0]-a[0])*t+nx*.5,a[1]+(c[1]-a[1])*t+nz*.5]
            (e.screens??=[]).push([q(w0),q(w1),y,y+h,10,hash(n,7)])
          }
          y+=h+1;n++
        }
      }
    }
  }
  return out
}
