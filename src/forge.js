import * as T from 'three'

// IRONCLAD helmets, chest emblems, shoulder and back armor. Every suit gets
// its own silhouette here. The Titan body underneath supplies the joints and
// the motion rig. All shapes are generated, there are no model files.
//
// Helmet space: millimetres in the head pivot. u is the angle from the nose
// in degrees (positive toward the wearer's own side s), y runs up the face.
const {sin,cos,abs,max,min,sign,PI,pow}=Math
const rad=PI/180
const clip=x=>max(0,min(1,x))
const ease=x=>{const t=clip(x);return t*t*(3-2*t)}

// y, half width, depth in front, depth behind
const skull=[
 [-30,58,148,20],[-10,76,160,45],[20,90,164,74],[50,102,165,98],[80,109,165,124],[110,113,166,143],
 [140,114,167,143],[170,111,166,138],[198,101,157,124],[222,84,136,104],[240,63,106,80],[253,38,66,50],[263,1,2,2]
]
const forms={
 round:{n:2.15,shape:(y,r)=>[r[0]*1.05,r[1]+4*sin(clip(y/220)*PI),r[2]+4]},
 slim:{n:2.05,shape:(y,r)=>[r[0]*(.97-.1*(1-clip((y+30)/90))),r[1]+3+14*(1-clip((y+30)/80)),r[2]+8]},
 brute:{n:3.1,shape:(y,r)=>[r[0]*1.17+9*(1-clip((y+30)/120)),r[1]+7,r[2]+9]},
 bucket:{n:2.75,shape:(y,r)=>[max(r[0]*1.06,y<215?103:0),max(r[1],y<215?164:0)+3,r[2]+7]},
 hawk:{n:1.92,shape:(y,r)=>[r[0]*1.03,r[1]+4+24*Math.exp(-(((y-62)/42)**2)),r[2]+12]},
 hood:{n:2.3,shape:(y,r)=>[r[0]*1.11,r[1]+3+15*Math.exp(-(((y-196)/30)**2)),r[2]+20]},
 facet:{n:1.72,shape:(y,r)=>[r[0]*1.13,r[1]+10,r[2]+12]}
}
function form(name){
 const {n,shape}=forms[name],rows=skull.map(([y,...r])=>[y,...shape(y,r)])
 const at=y=>{
  let i=0
  while(i<rows.length-2&&y>rows[i+1][0])i++
  const a=rows[max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[min(rows.length-1,i+2)],t=clip((y-b[0])/(c[0]-b[0]))
  return [1,2,3].map(k=>{
   const m0=(c[k]-a[k])/(c[0]-a[0])*(c[0]-b[0]),m1=(d[k]-b[k])/(d[0]-b[0])*(c[0]-b[0])
   return max(0,(2*t**3-3*t*t+1)*b[k]+(t**3-2*t*t+t)*m0+(3*t*t-2*t**3)*c[k]+(t**3-t*t)*m1)
  })
 }
 return (u,y,lift=0)=>{
  const [w,f,b]=at(y),s=sin(u*rad),c=cos(u*rad),e=2/n
  return [(w+lift)*sign(s)*pow(abs(s),e),y+(y>205?lift*(y-205)/58:0),-((c>0?f:b)+lift)*sign(c)*pow(abs(c),e)]
 }
}

function builder(rgb){
 const P=[],C=[],I=[]
 function grid(c,cols,rows,point,out){
  const start=P.length/3
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const p=point(i/cols,j/rows)
   P.push(p[0]*.001,p[1]*.001,p[2]*.001);rgb[c].toArray(C,C.length)
  }
  const w=cols+1
  // Pick the winding that faces away from the given interior point.
  let score=0
  const q=i=>[P[3*(start+i)],P[3*(start+i)+1],P[3*(start+i)+2]]
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const a=q(j*w+i),b=q(j*w+i+1),d=q((j+1)*w+i+1)
   const x=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],y=[d[0]-a[0],d[1]-a[1],d[2]-a[2]]
   const o=typeof out==='function'?out(i/cols,j/rows):out
   score+=(x[1]*y[2]-x[2]*y[1])*(a[0]-o[0]*.001)+(x[2]*y[0]-x[0]*y[2])*(a[1]-o[1]*.001)+(x[0]*y[1]-x[1]*y[0])*(a[2]-o[2]*.001)
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const a=start+j*w+i,b=a+1,d=a+w,e=d+1
   if(score>0)I.push(a,b,e,a,e,d);else I.push(a,e,b,a,d,e)
  }
 }
 // Square or round bar through a list of [x,y,z,r]. Horns, tusks and hoses.
 function horn(c,path,sides=6,both=true){
  for(const s of both?[-1,1]:[1]){
   const pts=path.map(([x,y,z])=>new T.Vector3(x*s,y,z))
   const frames=pts.map((p,i)=>{
    const t=pts[min(pts.length-1,i+1)].clone().sub(pts[max(0,i-1)]).normalize()
    const a=new T.Vector3(abs(t.x)>.9?0:1,abs(t.x)>.9?1:0,0).cross(t).normalize()
    return [p,a,t.clone().cross(a)]
   })
   const smooth=sides>6
   const ring=(k,i)=>{const [p,a,b]=frames[i],r=path[i][3],h=k*2*PI/sides+PI/sides
    return [p.x+(a.x*cos(h)+b.x*sin(h))*r,p.y+(a.y*cos(h)+b.y*sin(h))*r,p.z+(a.z*cos(h)+b.z*sin(h))*r]}
   const n=path.length-1,heart=(u,v)=>pts[Math.round(v*n)].toArray()
   if(smooth)grid(c,sides,n,(u,v)=>ring(u*sides,Math.round(v*n)),heart)
   else for(let k=0;k<sides;k++)grid(c,1,n,(u,v)=>ring(k+u,Math.round(v*n)),heart)
   for(const i of [0,n])if(path[i][3]>3)grid(c,sides,1,(u,v)=>v?pts[i].toArray():ring(u*sides,i),()=>pts[i?n-1:1].toArray())
  }
 }
 // Flat prism on an arbitrary plane. Outline points are [a,b] about a centre.
 function prism(c,edge,poly,place,front,back,bevel=.9){
  const n=poly.length,top=place(0,0,front),low=place(0,0,back)
  const wrap=u=>poly[Math.round(u*n)%n]
  grid(c,n,1,(u,v)=>{const [a,b]=wrap(u);return v?top:place(a*bevel,b*bevel,front)},low)
  for(let k=0;k<n;k++){
   const A=poly[k],B=poly[(k+1)%n]
   grid(edge,1,1,(u,v)=>{const p=u?B:A,f=v?1:bevel;return place(p[0]*f,p[1]*f,v?front+(back-front)*.35:front)},low)
   grid(edge,1,1,(u,v)=>{const p=u?B:A;return place(p[0],p[1],v?back:front+(back-front)*.35)},low)
  }
 }
 function geometry(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(P,3))
  g.setAttribute('color',new T.Float32BufferAttribute(C,3))
  g.setIndex(I);g.computeVertexNormals();g.computeBoundingSphere()
  return g
 }
 return {grid,horn,prism,geometry}
}

const curve=v=>typeof v==='number'?()=>v:Array.isArray(v)?u=>{
 let i=0;while(i<v.length-2&&u>v[i+1][0])i++
 const [a,p]=v[i],[b,q]=v[i+1];return p+(q-p)*clip((u-a)/(b-a))
}:v
const gon=(n,r,turn=0,squash=1)=>Array.from({length:n},(_,i)=>{const a=turn+i*2*PI/n;return [r*sin(a),r*cos(a)*squash]})
const star=(n,r,k,turn=0)=>Array.from({length:2*n},(_,i)=>{const a=turn+i*PI/n,q=i%2?r*k:r;return [q*sin(a),q*cos(a)]})

function helmet(kit,design){
 const {grid,horn,prism,geometry}=builder(kit.rgb),at=form(design.form)
 const heart=(u,v)=>[0,110,0]
 // Armor over the skull surface between two curves, with a stepped rim.
 function patch(c,a,b,low,high,lift,thick=5,rim=3,both=true){
  const l=curve(low),h=curve(high),cols=max(2,Math.ceil((b-a)/5.5))
  for(const s of both?[-1,1]:[1]){
   const point=(u,v,k=lift)=>{const e=a+(b-a)*u,y=l(e)+(h(e)-l(e))*v;return at(e*s,y,k)}
   let tall=0
   for(let i=0;i<=8;i++){const e=a+(b-a)*i/8;tall=max(tall,abs(h(e)-l(e)))}
   grid(c,cols,max(1,Math.ceil(tall/13)),point,heart)
   const middle=(u,v)=>point(.5,.5,lift-thick*2)
   grid(rim,cols,1,(u,v)=>point(u,0,lift-thick*v),middle);grid(rim,cols,1,(u,v)=>point(u,1,lift-thick*v),middle)
   const edges=both&&a===0?[1]:[0,1]
   for(const e of edges)grid(rim,max(1,Math.ceil(tall/13)),1,(u,v)=>point(e,u,lift-thick*v),middle)
  }
 }
 // A plane that rests on the helmet, for lenses, bolts and ear pods.
 function seat(u,y){
  const o=new T.Vector3(...at(u,y,0)),du=new T.Vector3(...at(u+2,y,0)).sub(new T.Vector3(...at(u-2,y,0))).normalize()
  const n=du.clone().cross(new T.Vector3(...at(u,y+4,0)).sub(new T.Vector3(...at(u,y-4,0)))).normalize()
  if(n.dot(new T.Vector3(o.x,0,o.z))<0)n.negate()
  const up=n.clone().cross(du);if(up.y<0)up.negate()
  return (a,b,h)=>[o.x+du.x*a+up.x*b+n.x*h,o.y+du.y*a+up.y*b+n.y*h,o.z+du.z*a+up.z*b+n.z*h]
 }
 function lens(u,y,r,{sides=20,frame=3,glow=7,out=9,core=true}={}){
  const p=seat(u,y)
  prism(1,frame,gon(sides,r*1.24),p,out,-14,.93)
  prism(6,6,gon(sides,r*1.06),p,out+1,out-5,.96)
  prism(glow,glow,gon(sides,r*.88),p,out+3,out-3,.86)
  if(core)prism(8,8,gon(sides,r*.38),p,out+5,out,.8)
 }
 const eye=(a,b,low,high,lift=8,both=true)=>{
  const l=curve(low),h=curve(high)
  patch(6,max(0,a-3),b+3,u=>l(clipTo(u,a,b))-6,u=>h(clipTo(u,a,b))+6,lift-3,6,1,both)
  patch(7,a,b,low,high,lift,4,7,both)
 }
 const clipTo=(u,a,b)=>max(a,min(b,u))

 patch(2,-180,180,u=>-26+26*ease(abs(u)/150),262.6,0,5,5,false)
 const f=design.face||{}
 if(f!==true&&design.face!==null)patch(f.c??4,0,f.to??58,f.low??[[0,-24],[f.to??58,8]],f.high??[[0,186],[f.to??58,160]],3.5,5,f.rim??3)

 const V={
  slot(){patch(1,0,46,92,150,8,6,3);patch(6,0,38,102,140,9,5,3);patch(7,0,34,113,129,10.5,3,7)},
  wedge(){eye(0,78,[[0,96],[20,112],[78,126]],[[0,112],[20,136],[78,146]])},
  rounds(){for(const s of [-1,1])lens(27*s,122,17)},
  vee(){eye(9,50,[[9,104],[50,134]],[[9,114],[36,140],[50,150]])},
  dome(){patch(10,0,72,[[0,24],[40,34],[72,78]],[[0,206],[45,196],[72,150]],6,6,3);patch(7,0,70,[[0,20],[40,30],[70,74]],[[0,25],[40,35],[70,80]],9,4,7);
   patch(8,14,30,[[14,158],[30,150]],[[14,186],[30,176]],8,3,8)},
  goggles(){for(const s of [-1,1])lens(26*s,118,27,{out:13})
   patch(1,40,150,104,132,6,5,3)},
  seam(){patch(7,0,1.6,[[0,-8],[2,-8]],[[0,212],[2,212]],6,4,7);patch(1,0,12,[[0,60],[12,96]],[[0,140],[12,118]],4,4,5)},
  bars(){patch(6,0,48,66,152,5,6,3);for(let i=0;i<4;i++)patch(3,3+i*12,8+i*12,64,154,12,8,3);patch(7,0,46,112,130,7,3,7)},
  crescent(){eye(0,56,[[0,92],[20,97],[40,114],[56,146]],[[0,108],[20,114],[40,132],[56,150]])},
  mempo(){eye(8,44,[[8,112],[44,130]],[[8,120],[44,142]]);patch(4,0,46,[[0,-26],[46,16]],[[0,86],[14,80],[46,96]],11,9,3)
   for(let i=0;i<3;i++)patch(6,4,30-i*4,[[4,16+i*17],[30,24+i*17]],[[4,24+i*17],[30,32+i*17]],13,3,3)},
  cyclops(){lens(0,122,38,{out:14,sides:28})},
  tee(){eye(0,60,108,134);patch(6,0,8,-6,112,6,6,1);patch(7,0,3.6,2,112,9,4,7)},
  shards(){for(const [a,b,l,h] of [[7,13,86,158],[21,27,96,150],[36,42,108,146]])eye(a,b,[[a,l],[b,l+14]],[[a,h-8],[b,h]])},
  bolt(){eye(0,62,[[0,96],[14,122],[24,100],[42,128],[62,122]],[[0,112],[14,138],[24,118],[42,146],[62,130]])},
  trilens(){lens(0,150,15,{sides:3,frame:9});for(const s of [-1,1])lens(25*s,108,16)},
  sun(){lens(0,120,20,{out:11});for(const s of [-1,1])for(let i=0;i<3;i++){const y=86+i*34;eye(20,48,[[20,118+(y-120)*.4],[48,y-4]],[[20,124+(y-120)*.4],[48,y+6]])}},
  wide(){eye(44,82,[[44,96],[60,88],[82,104]],[[44,108],[62,124],[82,116]]);patch(1,0,34,40,46,6,4,3)},
  quad(){for(const s of [-1,1]){lens(17*s,132,14,{sides:6});lens(33*s,112,10,{sides:6});lens(46*s,138,7,{sides:6,core:false})}},
  cross(){for(const s of [-1,1]){eye(6,54,[[6,118],[54,150]],[[6,128],[54,158]]);eye(6,54,[[6,104],[54,72]],[[6,114],[54,80]])}},
  prime(){eye(0,64,[[0,104],[16,113],[64,132]],[[0,114],[16,128],[64,142]]);
   patch(7,40,43,[[40,20],[43,22]],[[40,104],[43,106]],8,4,7);patch(9,0,13,[[0,128],[13,150]],[[0,214],[13,204]],9,7,3)}
 }
 V[design.visor]()

 const J={
  none(){},
  bolts(){for(const s of [-1,1])for(const [u,y] of [[14,8],[44,24],[52,84],[48,166],[16,180]])prism(3,1,gon(6,7),seat(u*s,y),9,-2)
   patch(6,0,24,28,34,7,3,1);patch(6,0,24,46,52,7,3,1);patch(6,0,24,64,70,7,3,1)},
  guard(){patch(1,0,72,[[0,-27],[72,2]],[[0,72],[30,66],[72,92]],14,12,3);for(let i=0;i<4;i++)patch(6,5+i*13,12+i*13,14,54,15.5,4,3)},
  hoses(){for(const s of [-1,1])lens(30*s,34,17,{glow:1,core:false,out:14});horn(1,[[72,34,-150,11],[104,16,-112,12],[122,2,-40,12],[104,-6,60,12]],10);patch(1,0,16,-22,52,10,8,3)},
  beak(){patch(4,0,30,[[0,28],[30,70]],[[0,112],[12,104],[30,96]],8,7,3);patch(1,0,34,[[0,-20],[34,12]],[[0,24],[34,64]],2,5,5)},
  tusks(){horn(3,[[34,30,-166,8],[48,4,-190,7],[46,-24,-206,1]],6)},
  vents(){for(let i=0;i<3;i++)patch(6,16,44-i*5,[[16,10+i*20],[44,26+i*20]],[[16,20+i*20],[44,36+i*20]],5.5,3,3)},
  chin(){patch(9,0,18,[[0,-28],[18,-14]],[[0,44],[18,20]],9,8,3)},
  pads(){patch(4,38,96,[[38,0],[96,20]],[[38,150],[70,168],[96,150]],17,15,1);patch(4,0,48,166,214,15,13,1)}
 }
 J[design.jaw||'none']()

 // Center blades lie in the plane of symmetry. Points are [z,y].
 const blade=(c,poly,w=7,x=0)=>{
  const mid=poly.reduce((a,p)=>[a[0]+p[0]/poly.length,a[1]+p[1]/poly.length],[0,0])
  for(const s of x?[-1,1]:[1])prism(c,3,poly.map(p=>[p[0]-mid[0],p[1]-mid[1]]),(a,b,h)=>[s*x+h,mid[1]+b,mid[0]+a],w,-w,.93)
 }
 const K={
  none(){},
  ridge(){blade(4,[[-158,196],[-120,252],[-20,290],[110,262],[150,190],[132,186],[60,238],[-80,236]],8)},
  low(){blade(4,[[-150,206],[-60,276],[90,292],[176,238],[140,190],[0,240]],6)},
  sail(){blade(4,[[-122,236],[-20,330],[150,408],[128,300],[164,236],[132,170],[0,236]],5);blade(7,[[-60,276],[20,336],[112,378],[40,318]],6.5)},
  feathers(){for(let i=0;i<3;i++)horn(i===1?3:4,[[96,172-i*34,-40+i*14,12],[122,206-i*32,60+i*10,9],[134,250-i*44,168-i*8,1]],4)},
  mast(){horn(3,[[108,130,20,6],[124,230,34,3.4],[126,330,50,2]],6);for(const s of [-1,1])lens(90*s,122,30,{glow:4,core:false,out:9})},
  dorsal(){blade(4,[[-90,244],[40,336],[84,330],[80,268],[150,200],[120,180],[0,240]],7);for(let i=0;i<3;i++)patch(6,100,132,40+i*24,50+i*24,3,3,3)},
  swept(){blade(4,[[-150,210],[-70,268],[80,284],[208,252],[150,206],[0,236]],7);horn(4,[[94,196,-30,13],[104,232,70,9],[92,262,190,1]],4)},
  ram(){horn(3,[[92,206,-40,21],[150,226,-6,20],[178,176,30,17],[166,110,14,13],[146,84,-46,8],[148,96,-92,1]],7)},
  crown(){for(let i=0;i<4;i++)horn(i%2?4:3,[[20+i*27,226-i*17,-104+i*32,11],[26+i*36,300-i*20,-96+i*46,1]],4)},
  kabuto(){horn(9,[[16,196,-164,11],[56,246,-186,10],[112,334,-168,7],[126,398,-140,1]],4);patch(4,64,170,[[64,-6],[170,-14]],[[64,66],[170,78]],16,8,3);patch(4,60,170,[[60,60],[170,72]],[[60,132],[170,140]],11,8,3);lens(0,196,14,{out:16,sides:8})},
  pods(){for(const s of [-1,1])lens(90*s,118,36,{out:20,sides:26});horn(3,[[118,150,6,5],[132,262,40,2]],6)},
  flat(){patch(1,-180,180,196,226,7,8,3,false);patch(4,0,12,[[0,150],[12,150]],[[0,240],[12,236]],10,8,3)},
  ice(){for(let i=0;i<5;i++)horn(i%2?2:3,[[12+i*21,234-i*13,-90+i*34,13-i],[14+i*31,346-i*30,-84+i*52,1]],4)},
  zap(){horn(7,[[82,206,10,5],[122,250,14,5],[104,276,20,4],[156,344,30,1]],4)},
  cowl(){patch(1,34,180,[[34,6],[70,-14],[180,-20]],[[34,196],[60,232],[180,248]],18,17,3);patch(1,0,60,[[0,176],[60,206]],[[0,254],[60,250]],16,15,3)},
  rays(){for(let i=0;i<7;i++){const a=(i-3)*26*rad;horn(i%2?3:7,[[sin(a)*92,130+cos(a)*92,60,9],[sin(a)*(i%2?168:196),130+cos(a)*(i%2?168:196),84,1]],4,false)}},
  lobes(){horn(4,[[80,70,-120,18],[98,44,-186,13],[78,34,-236,4]],7);patch(1,64,150,[[64,84],[150,110]],[[64,140],[150,130]],9,7,3)},
  twin(){blade(4,[[-60,214],[30,286],[176,330],[140,236],[100,170],[0,206]],5,62);blade(7,[[20,262],[150,310],[120,262]],6.5,62)},
  scope(){horn(1,[[98,150,-120,15],[98,150,40,15]],12);for(const s of [-1,1])prism(7,3,gon(14,12),(a,b,h)=>[s*98+a,150+b,-122-h],3,-4);blade(4,[[-140,212],[-40,270],[110,262],[150,190],[0,232]],6)},
  prisms(){horn(10,[[52,220,-40,20],[74,310,10,1]],3);horn(4,[[98,160,20,20],[164,226,60,1]],3);horn(7,[[84,200,60,14],[126,300,118,1]],3)},
  fans(){for(const s of [-1,1]){lens(90*s,112,40,{out:22,sides:24,glow:9});}blade(9,[[-150,200],[-40,268],[100,264],[150,190],[0,232]],10)},
  devil(){horn(1,[[60,222,-96,18],[98,272,-104,14],[110,338,-70,8],[92,392,-20,1]],6);patch(1,34,180,[[34,6],[70,-10],[180,-16]],[[34,190],[60,226],[180,244]],12,11,3)},
  halo(){const r=150;for(const s of [-1,1])horn(7,Array.from({length:13},(_,i)=>{const a=i*PI/12;return [sin(a)*r,150+cos(a)*r,120,i===0||i===12?7:7]}).map(([x,y,z,q])=>[x*s,y,z,q]),6,false);horn(3,[[0,150,130,8],[0,300,120,6]],6,false)},
  prime(){blade(4,[[-164,190],[-118,262],[10,318],[166,300],[150,200],[128,190],[40,262],[-90,232]],8);horn(3,[[84,206,-70,14],[104,262,20,10],[112,306,140,1]],4);for(const s of [-1,1])lens(92*s,116,28,{sides:6,out:13})}
 }
 K[design.crest||'none']()
 return geometry()
}

const emblems={
 circle:[gon(28,96),b=>b.p(gon(28,52))],
 chevron:[gon(3,150,PI),b=>{b.p([[-62,34],[0,-16],[62,34],[62,8],[0,-50],[-62,8]].reverse(),0,-0)}],
 square:[gon(4,136,PI/4),b=>{for(const x of [-24,24])for(const y of [-24,24])b.p(gon(4,24,PI/4),x,y)}],
 triangle:[gon(6,112),b=>b.p(gon(3,58))],
 delta:[gon(6,112,PI/6),b=>b.p(gon(3,58,PI))],
 ring:[gon(32,98),b=>{b.p(gon(32,60));b.p(gon(32,40),0,0,6);b.p(gon(24,20),0,0,8)}],
 drop:[gon(24,98),b=>b.p([[0,64],[24,20],[34,-12],[24,-40],[0,-52],[-24,-40],[-34,-12],[-24,20]])],
 bar:[gon(4,136,PI/4),b=>{b.p([[-9,60],[9,60],[9,-60],[-9,-60]]);}],
 saltire:[gon(8,104,PI/8),b=>b.p(star(4,66,.32,PI/4))],
 star:[gon(5,122),b=>b.p(star(5,60,.42))],
 cross:[gon(4,136,PI/4),b=>{b.p([[-12,58],[12,58],[12,-58],[-12,-58]]);b.p([[-54,24],[54,24],[54,2],[-54,2]])}],
 flake:[gon(6,112),b=>b.p(star(6,64,.36))],
 bolt:[gon(6,112),b=>{b.p([[6,64],[14,64],[6,8],[-28,8]]);b.p([[-14,14],[28,14],[-8,-66],[-2,-8]])}],
 sun:[gon(24,100),b=>{b.p(star(12,66,.66))}],
 crescent:[gon(28,98),b=>{b.p(gon(26,56));b.p(gon(26,46),18,10,6)}],
 hex:[gon(6,114,PI/6),b=>{b.p(gon(6,62,PI/6));b.p(gon(6,42,PI/6),0,0,6);b.p(gon(3,30),0,0,8)}]
}
function emblem(kit,name){
 const b=builder(kit.rgb),[housing,draw]=emblems[name]
 // The housing replaces the stock chest aperture, front and back.
 const front=(x,y,h)=>[x,369+y,-240-h]
 b.prism(1,3,housing,front,0,-58,.88)
 b.prism(6,9,housing.map(([x,y])=>[x*.8,y*.8]),front,3,-8,.95)
 let count=0
 draw({p(poly,x=0,y=0,c=7){const lift=7+count++*2;b.prism(c,c,poly,(u,v,h)=>front(x+u,y+v,h),lift,lift-9,.93)}})
 const rear=(x,y,h)=>[x,491+y,250+h]
 b.prism(1,3,gon(10,64),rear,0,-40,.86);b.prism(7,7,gon(10,26),rear,3,-4,.86)
 return b.geometry()
}

// Back and shoulder armor for the suits that need a silhouette of their own.
function plating(kit,design,{spine,limbs}){
 const {part}=kit
 for(const limb of limbs){
  const s=limb.s
  const pads={
   scrap(){const k=part(limb.guard,s,[0,0,0],(m,s,q)=>{m.rotation.z=s*(.05+.1*q.hit)})
    k.plate(2,[[-104,52],[-58,106],[66,98],[108,40],[92,-52],[-88,-46]],122,74,3,0,1);k.plate(4,[[-92,30],[96,26],[94,2],[-92,4]],127,12,3,0,1)
    for(const [z,y] of [[-76,60],[72,60],[-72,-28],[76,-32]])k.ring(3,126,y,z,11,11,8,6,0,2*PI,1);k.done()},
   slab(){const k=part(limb.guard,s,[0,0,0],(m,s,q)=>{m.position.y=q.hit*.03;m.rotation.z=s*.1*q.hit})
    k.plate(2,[[-134,66],[-96,138],[96,138],[134,66],[126,-66],[-126,-66]],150,112,3,0,1);k.plate(5,[[-100,96],[100,96],[108,56],[-108,56]],157,14,9,0,1)
    k.plate(4,[[-112,30],[112,30],[108,-6],[-108,-6]],157,14,3,0,1);for(let i=0;i<4;i++)k.plate(6,[[-92+i*50,-20],[-62+i*50,-20],[-62+i*50,-48],[-92+i*50,-48]],155,10,3,0,1);k.done()},
   wave(){for(let j=0;j<3;j++){const k=part(limb.guard,s,[0,-j*34,0],(m,s,q)=>{m.rotation.z=s*(.1+j*.09+.16*q.glide)})
    k.plate(j===1?4:2,[[-88,30],[-30,76],[52,72],[118,20],[60,-22],[-60,-26]],116+j*7,24,3,0,1);k.done()}},
   blades(){for(let j=0;j<2;j++){const k=part(limb.guard,s,[70,30-j*40,6],(m,s,q)=>{m.rotation.z=s*(-.72-j*.44+.42*q.glide)})
    k.plate(2,[[-38,-26],[-54,60],[0,236-j*46],[42,70],[34,-26]],20,18,3,0,1);k.plate(4,[[-10,0],[-12,90],[0,214-j*46],[12,96]],23,8,9,0,1);k.done()}},
   spikes(){for(let j=0;j<3;j++){const k=part(limb.guard,s,[84,54-j*10,-62+j*62],(m,s)=>{m.rotation.z=-s*(.42+.2*(j%2));m.rotation.x=(j-1)*.3})
    k.plate(4,[[-26,-30],[-20,40],[0,176+(j%2)*50],[20,40],[26,-30]],12,24,3,0,1);k.done()}
    const c=part(limb.guard,s,[0,0,0],null);c.plate(2,[[-98,46],[-50,98],[56,96],[98,44],[70,-52],[-70,-54]],116,58,3,0,1);c.done()},
   orbs(){const k=part(limb.guard,s,[0,0,0],(m,s,q)=>{m.rotation.x=.1*q.glide});k.ring(2,126,14,0,92,92,64,22,0,2*PI,1);k.ring(9,132,14,0,72,14,12,22,0,2*PI,1);k.ring(7,133,14,0,44,8,10,22,0,2*PI,1);k.done()},
   crest(){const k=part(limb.guard,s,[0,0,0],(m,s,q)=>{m.rotation.z=s*(-.06-.2*q.glide+.1*q.hit);m.position.y=.01*q.hit})
    k.plate(2,[[-118,24],[-86,112],[24,168],[132,118],[112,6],[40,-62],[-70,-54]],132,66,3,0,1);k.plate(4,[[-92,44],[-70,98],[24,146],[112,104],[100,84],[22,120],[-56,80]],138,14,9,0,1);k.plate(7,[[-66,30],[80,54],[78,40],[-64,16]],138,10,7,0,1);k.done()}
  }
  pads[design.pads]?.()

  const back={
   boiler(){const k=part(spine,s,[82,420,168],(m,s,q)=>{m.rotation.x=.06*q.hit});k.ring(1,0,96,66,66,66,30,16,0,2*PI,2);k.ring(4,0,70,66,69,10,24,16,0,2*PI,2);k.ring(2,0,60,66,64,64,216,16,0,2*PI,2);k.ring(4,0,-70,66,69,10,24,16,0,2*PI,2);k.ring(7,0,0,66,68,8,16,16,0,2*PI,2);k.ring(1,24,180,66,24,16,130,10,0,2*PI,2);k.done()},
   tanks(){const k=part(spine,s,[92,392,176],(m,s,q)=>{m.rotation.z=-s*.05;m.rotation.x=.08*q.glide});k.ring(2,0,120,58,58,58,240,20,0,2*PI,2);k.ring(3,0,132,58,44,44,20,20,0,2*PI,2);for(const y of [84,10,-64])k.ring(7,0,y,58,61,8,12,20,0,2*PI,2);k.done()
    const f=part(spine,s,[166,330,150],(m,s,q)=>{m.rotation.z=s*(-.6+.5*q.glide);m.rotation.x=-.3});f.plate(4,[[-10,70],[70,104],[210,-40],[96,-26],[6,-60]],8,16,3);f.plate(7,[[60,86],[190,-28],[84,40]],11,8,7);f.done()},
   cape(){for(let j=0;j<3;j++){const k=part(spine,s,[34+j*66,470-j*10,206-j*22],(m,s,q)=>{const w=.035*sin(q.t*3.1+j*1.3);m.rotation.x=-.16-j*.02-.2*q.glide+w-.14*q.boost;m.rotation.z=s*(.03+j*.075+.1*q.glide)})
    const L=690-j*70;k.plate(j===1?1:5,[[-36,10],[36,4],[44,-L+40],[8,-L],[-40,-L+30]],10,10,3);k.plate(4,[[-30,-L+80],[38,-L+90],[40,-L+48],[8,-L+14],[-36,-L+40]],13,6,9);k.done()}
    const c=part(spine,s,[0,500,190],null);c.plate(9,[[0,24],[150,2],[160,-26],[0,-10]],24,34,3);c.done()},
   wing(){for(let j=0;j<2;j++){const k=part(spine,s,[118,452-j*78,176],(m,s,q)=>{m.rotation.z=s*(.62-j*.5-.5*q.glide+.3*q.boost);m.rotation.x=-.24;m.rotation.y=-s*.3})
    const L=470-j*130;k.plate(2,[[-20,34],[90,58],[L,20],[L*.7,-44],[0,-46]],10,20,3);k.plate(4,[[L*.56,30],[L-6,18],[L*.72,-26]],14,10,9);k.plate(7,[[40,-28],[L*.7,-32],[L*.5,-16]],14,8,7);k.done()}},
   bell(){const k=part(spine,s,[0,404,196],(m,s,q)=>{m.rotation.x=.1*q.glide});k.ring(1,0,0,70,168,168,54,32,-PI/2,PI);k.ring(9,0,0,80,172,16,30,32,-PI/2,PI);k.ring(7,0,0,86,112,9,18,32,-PI/2,PI);k.ring(6,0,0,82,92,92,14,32,-PI/2,PI);k.done()},
   suncore(){const k=part(spine,s,[0,430,190],(m,s,q)=>{m.rotation.x=-.08+.24*q.glide});k.ring(3,0,0,66,150,26,24,40,-PI/2,PI);k.ring(7,0,0,60,118,12,16,40,-PI/2,PI);for(let i=0;i<6;i++){const a=-PI/2+(i+.5)*PI/6,r=i%2?250:310,w=.1;k.plate(i%2?4:2,[[cos(a-w)*150,sin(a-w)*150],[cos(a)*r,sin(a)*r],[cos(a+w)*150,sin(a+w)*150]],62,14,9)}k.done()},
   rudder(){const k=part(spine,s,[70,430,176],(m,s,q)=>{m.rotation.x=-.32-.5*q.glide;m.rotation.z=-s*(.16+.24*q.brake)});k.plate(2,[[-60,-110],[-34,120],[40,300],[84,270],[96,-20],[40,-160]],10,22,3,0,1);k.plate(4,[[-20,130],[40,288],[74,262],[50,150]],14,30,9,0,1);k.done()
    const c=part(spine,s,[66,380,170],null);c.ring(1,0,0,96,64,64,60,18);c.ring(7,0,0,98,46,10,14,18);c.done()},
   roost(){for(let j=0;j<2;j++){const k=part(spine,s,[96+j*54,500-j*110,196],(m,s,q)=>{m.position.y=.5-j*.11+.01*sin(q.t*2.2+j*2)*q.glide;m.rotation.z=-s*(.24+j*.5);m.rotation.x=.24*q.glide})
    k.plate(2,[[-54,-40],[0,86],[54,-40],[0,-14]],52,40,3);k.plate(1,[[-30,-22],[0,54],[30,-22]],58,14,9);k.ring(7,0,2,62,14,14,10,14);k.done()}
    const c=part(spine,s,[70,404,150],null);c.plate(1,[[-70,-120],[-70,110],[60,96],[84,-20],[50,-130]],46,60,3);c.done()},
   moon(){const k=part(spine,s,[0,452,200],(m,s,q)=>{m.rotation.x=-.1+.2*q.glide});const a=[];for(let i=0;i<=9;i++){const t=-PI/2+i*PI*.86/9;a.push([cos(t)*262,sin(t)*262])}
    for(let i=0;i<9;i++){const w0=78*sin(PI*(9-i)/20+.02),w1=78*sin(PI*(8-i)/20+.02);const [x,y]=a[i],[u,v]=a[i+1];k.plate(i%3===2?7:4,[[x,y],[u,v],[u*(1-w1/262),v*(1-w1/262)],[x*(1-w0/262),y*(1-w0/262)]],40,18,3)}k.done()},
   prime(){for(let j=0;j<3;j++){const k=part(spine,s,[112+j*12,470-j*76,184],(m,s,q)=>{m.rotation.z=s*(.72-j*.52-.34*q.glide+.28*q.boost);m.rotation.x=-.2;m.rotation.y=-s*(.28)})
    const L=[430,350,240][j];k.plate(1,[[-24,30],[70,56],[L,34],[L*.82,-18],[0,-40]],8,24,3);k.plate(4,[[L*.44,36],[L-6,30],[L*.8,2]],13,12,9);k.plate(7,[[30,-20],[L*.78,-10],[L*.6,6],[30,-8]],13,8,7);k.done()}
    const c=part(spine,s,[60,404,160],null);c.plate(2,[[-60,-130],[-60,120],[60,104],[88,0],[46,-140]],56,66,3);c.ring(7,0,0,62,34,9,12,6,PI/6);c.done()}
  }
  back[design.back]?.()
 }
}

// form, visor, jaw, crest, emblem, face plate, then optional armor and build.
// Build is the thickness of the arms and legs.
const D=(form,visor,jaw,crest,emblem,face,extra)=>({form,visor,jaw,crest,emblem,face,bulk:1,...extra})
export const designs=[
 D('bucket','slot','bolts','none','circle',{c:3,to:64},{pads:'scrap',back:'boiler',bulk:1.06}),
 D('slim','wedge','none','low','chevron',{c:4,to:40},{back:'rudder',bulk:.9}),
 D('brute','rounds','guard','none','square',{c:5,to:60},{bulk:1.2}),
 D('slim','vee','vents','feathers','triangle',{c:5,to:52},{bulk:.93}),
 D('round','dome','chin','mast','ring',null),
 D('round','goggles','hoses','dorsal','drop',{c:5,to:60},{pads:'wave',back:'tanks',bulk:1.04}),
 D('slim','seam','none','none','bar',null,{back:'cape',pads:'none',bulk:.88}),
 D('hawk','vee','beak','swept','delta',{c:2,to:54},{bulk:.92}),
 D('brute','bars','none','ram','saltire',{c:1,to:56},{pads:'slab',back:'boiler',bulk:1.2}),
 D('round','crescent','chin','crown','star',{c:5,to:60},{bulk:.95}),
 D('slim','mempo','tusks','kabuto','flake',{c:1,to:56}),
 D('round','cyclops','vents','pods','ring',{c:5,to:56}),
 D('bucket','tee','none','flat','cross',{c:3,to:66},{bulk:1.2}),
 D('slim','shards','chin','ice','flake',{c:3,to:50},{bulk:.96}),
 D('slim','bolt','vents','zap','bolt',{c:1,to:62},{bulk:.93}),
 D('slim','wedge','chin','sail','bar',{c:3,to:46},{back:'wing',pads:'blades',bulk:.9}),
 D('hood','trilens','none','cowl','ring',{c:1,to:46},{back:'bell',pads:'orbs',bulk:1.12}),
 D('round','sun','none','rays','sun',{c:3,to:56},{back:'suncore',pads:'crest'}),
 D('round','wide','none','lobes','drop',{c:4,to:38}),
 D('bucket','slot','pads','none','square',{c:1,to:54},{bulk:1.16}),
 D('slim','wedge','vents','twin','star',{c:3,to:54},{bulk:.92}),
 D('hawk','quad','beak','scope','triangle',{c:5,to:56},{back:'roost',pads:'crest'}),
 D('facet','cross','none','prisms','flake',{c:10,to:44},{bulk:.95}),
 D('round','goggles','chin','fans','ring',{c:3,to:50},{bulk:1.03}),
 D('hood','crescent','tusks','devil','crescent',{c:1,to:50},{back:'moon',pads:'spikes',bulk:.98}),
 D('slim','tee','none','halo','star',{c:3,to:50},{bulk:.96}),
 D('slim','prime','vents','prime','hex',{c:3,to:54},{back:'prime',pads:'crest',bulk:1.06})
]

const cache=new Map()
export function forge(index,bones,kit){
 const design=designs[index],{head,spine,limbs}=bones
 const {modules,mat}=kit
 const guards=new Set(limbs.flatMap(l=>[l.guard,l.arm]))
 // The stock head fittings go. So do the shared packs a suit replaces.
 for(let i=modules.length-1;i>=0;i--){
  const {mesh,parent}=modules[i]
  if(parent===head||design.back&&parent===spine&&!mesh.userData.armorFitting||design.pads&&guards.has(parent))modules.splice(i,1)
 }
 if(design.back||design.pads)plating(kit,design,bones)
 if(!cache.has(index))cache.set(index,[helmet(kit,design),emblem(kit,design.emblem)])
 const [cap,badge]=cache.get(index)
 function add(parent,geometry,name,driver){
  const mesh=new T.Mesh(geometry,mat)
  mesh.name=mat.name;mesh.userData.forge=name;mesh.castShadow=true
  modules.push({mesh,parent,driver,s:1})
 }
 // The helmet rides in over the crown at the end of the suit-up sequence.
 add(head,cap,'helmet',(m,s,k,state)=>{
  const t=state.assembly||0,open=t>0&&t<2.05?1-ease((t-1.5)/.5):0
  m.visible=!(t>0&&t<1.2)
  m.position.set(0,.17*open,.15*open);m.rotation.x=.8*open
 })
 let shell
 add(spine,badge,'emblem',(m,s,k,state)=>{
  shell??=spine.children.find(n=>n.geometry?.attributes.plateIndex)
  if(shell)m.scale.copy(shell.scale)
  const t=state.assembly||0
  m.position.z=t>0&&t<1.38?-.2*(1-ease((t-.96)/.4)):0
  m.visible=!(t>0&&t<.96)
 })
 return modules
}

// Broaden or trim the armor around each limb without moving any joint.
export function build(index,{limbs}){
 const w=designs[index].bulk
 for(const limb of limbs)for(const key of ['arm','elbow','thigh','knee']){
  for(const m of limb[key].children)if(m.isMesh&&m.geometry.attributes.plateIndex)m.scale.set(w,1,w)
 }
}
