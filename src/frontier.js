import * as T from 'three'
// The two edges of the map: the harbor floor and a station in low orbit.
// The bed is one height field, used by the mesh, the pilot and every ray.
const V=T.Vector3,SEA=-5,STEP=8,SIDE=56
export const DOCK=new V(-200,11200,1400)
export function frontier(scene,nyc){
 const cells=new Map(),lip=-1.2
 const rand=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s)}
 const noise=(x,z)=>{const a=Math.floor(x),b=Math.floor(z),u=x-a,v=z-b,m=u*u*(3-2*u),n=v*v*(3-2*v);return (rand(a,b)*(1-m)+rand(a+1,b)*m)*(1-n)+(rand(a,b+1)*(1-m)+rand(a+1,b+1)*m)*n}
 // Depth grows with the share of open water around a point.
 function node(i,j){
  const k=i+','+j;let h=cells.get(k)
  if(h!==undefined)return h
  const x=i*STEP,z=j*STEP
  if(!nyc.isWater(x,z))h=lip
  else{
   let open=0
   for(const r of [14,36,80,150])for(let a=0;a<6;a++)open+=+nyc.isWater(x+Math.cos(a*1.0472+r)*r,z+Math.sin(a*1.0472+r)*r)
   h=SEA-3-open/24*(31+9*noise(x/90,z/90))-2.5*noise(x/19,z/19)
  }
  if(cells.size>60000)cells.clear()
  cells.set(k,h);return h
 }
 function bed(x,z){
  const a=x/STEP,b=z/STEP,i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j
  return (node(i,j)*(1-u)+node(i+1,j)*u)*(1-v)+(node(i,j+1)*(1-u)+node(i+1,j+1)*u)*v
 }
 const under=new T.Group();under.name='Harbor floor';under.visible=false;scene.add(under)
 const n=SIDE+1,geometry=new T.PlaneGeometry(1,1,SIDE,SIDE),position=geometry.getAttribute('position')
 geometry.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(n*n*3),3))
 const floor=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}));floor.frustumCulled=false;under.add(floor)
 // New York sinks retired subway cars as reefs. These rest where they fell.
 const cars=new T.InstancedMesh(new T.BoxGeometry(3,3.4,17,1,1,1),new T.MeshStandardMaterial({color:0x6c3a2c,roughness:.95,map:carSide()}),14)
 const weed=new T.InstancedMesh(blade(),new T.MeshStandardMaterial({color:0x2f5b33,roughness:1,side:T.DoubleSide}),900)
 const rocks=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),new T.MeshStandardMaterial({color:0x4b5148,roughness:1}),160)
 const fish=new T.InstancedMesh(new T.ConeGeometry(.11,.6,4).rotateX(Math.PI/2),new T.MeshStandardMaterial({color:0xb9c6c4,roughness:.35,metalness:.5}),130)
 for(const m of [cars,weed,rocks,fish]){m.frustumCulled=false;under.add(m)}
 const bubbles=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({color:0xcdf3ee,transparent:true,opacity:.3,depthWrite:false}),70);bubbles.frustumCulled=false;under.add(bubbles)
 const foam=Array.from({length:70},()=>({p:new V(0,-999,0),r:0,s:0}));let nextFoam=0,foamWait=0
 function carSide(){
  const c=document.createElement('canvas');c.width=256;c.height=64;const g=c.getContext('2d')
  g.fillStyle='#b9a690';g.fillRect(0,0,256,64);g.fillStyle='#12201e';for(let x=12;x<250;x+=30)g.fillRect(x,14,19,20)
  g.fillStyle='#7a3b22aa';for(let i=0;i<70;i++)g.fillRect(rand(i,3)*256,rand(i,5)*64,2+rand(i,7)*9,3+rand(i,9)*26)
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
 }
 function blade(){const g=new T.PlaneGeometry(.22,2.6,1,4);g.translate(0,1.3,0);const p=g.getAttribute('position');for(let i=0;i<p.count;i++){const y=p.getY(i)/2.6;p.setX(i,p.getX(i)*(1-y*.8)+Math.sin(y*4)*.16);p.setZ(i,Math.cos(y*3)*.12)}g.computeVertexNormals();return g}
 const m4=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),s=new V(),at=new V(),color=new T.Color(),sand=new T.Color(0x6f6a52),silt=new T.Color(0x34443d),centre=new V(1e9,0,0)
 function lay(p){
  const cx=Math.round(p.x/STEP)*STEP,cz=Math.round(p.z/STEP)*STEP,half=SIDE/2,colors=geometry.getAttribute('color')
  centre.set(cx,0,cz)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=cx+(i-half)*STEP,z=cz+(j-half)*STEP,h=node(Math.round(x/STEP),Math.round(z/STEP)),k=j*n+i
   position.setXYZ(k,x,h,z);color.copy(sand).lerp(silt,noise(x/13,z/13));colors.setXYZ(k,color.r,color.g,color.b)
  }
  position.needsUpdate=colors.needsUpdate=true;geometry.computeVertexNormals()
  // Props hang on a fixed world lattice, so a second visit finds them again.
  const scatter=(mesh,cell,fill)=>{
   let c=0;const R=Math.floor(200/cell),ox=Math.floor(cx/cell),oz=Math.floor(cz/cell)
   for(let r=0;r<=R&&c<mesh.count;r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r&&c<mesh.count;j++){
    if(Math.max(Math.abs(i),Math.abs(j))!==r)continue
    const a=ox+i,b=oz+j,x=(a+rand(a,b))*cell,z=(b+rand(b,a+9))*cell,h=bed(x,z)
    if(h>SEA-5||!fill(rand(a+3,b+7),rand(a+11,b+2),x,h,z))continue
    mesh.setMatrixAt(c++,m4.compose(at,q.setFromEuler(e),s))
   }
   for(;c<mesh.count;c++)mesh.setMatrixAt(c,m4.makeScale(0,0,0))
   mesh.instanceMatrix.needsUpdate=true
  }
  scatter(cars,62,(u,v,x,h,z)=>{if(u>.5)return false;at.set(x,h+1.2,z);e.set((v-.5)*.3,v*6.3,(u-.25)*.9);s.setScalar(1);return true})
  scatter(rocks,17,(u,v,x,h,z)=>{if(u>.7)return false;at.set(x,h,z);e.set(u*6,v*6,0);s.set(.5+u*2,.4+v,.6+v*1.8);return true})
  scatter(weed,6.4,(u,v,x,h,z)=>{if(noise(x/26,z/26)<.45)return false;at.set(x,h-.1,z);e.set((u-.5)*.3,v*6.3,0);s.set(1.4,.6+u*1.5,1);return true})
 }
 // The station: a truss, a lit ring, four modules and eight solar wings.
 const dock=new T.Group();dock.name='Orbital dock';dock.position.copy(DOCK);dock.visible=false;scene.add(dock)
 const hull=new T.MeshStandardMaterial({color:0xd5d2ca,roughness:.45,metalness:.35}),dark=new T.MeshStandardMaterial({color:0x24272b,roughness:.6,metalness:.6}),
  gold=new T.MeshStandardMaterial({color:0xb27a35,roughness:.3,metalness:.85}),cell=new T.MeshStandardMaterial({color:0x14224d,roughness:.25,metalness:.6,emissive:0x070d22}),
  lamp=new T.MeshBasicMaterial({color:new T.Color(5,3.3,1.7)}),red=new T.MeshBasicMaterial({color:new T.Color(5,.5,.2)})
 const put=(g,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const m=new T.Mesh(g,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);dock.add(m);return m}
 for(const [z,r,l] of [[-24,4.6,17],[-6,5.6,17],[13,4.6,18],[29,3.4,11]]){put(new T.CylinderGeometry(r,r,l,28),hull,0,0,z,Math.PI/2);for(const o of [-l*.36,l*.36])put(new T.TorusGeometry(r+.1,.28,8,36),gold,0,0,z+o)
  for(let i=0;i<8;i++){const a=i*Math.PI/4+.2;put(new T.BoxGeometry(.5,.5,1.1),lamp,Math.cos(a)*r,Math.sin(a)*r,z,0,0,a)}}
 put(new T.ConeGeometry(3.4,5,28,1,true),dark,0,0,-35,-Math.PI/2)
 put(new T.BoxGeometry(130,1.6,1.6),dark,0,8,0);put(new T.BoxGeometry(2,8,2),dark,0,4,0)
 for(let i=-32;i<=32;i++)put(new T.BoxGeometry(.2,2.4,2.4),gold,i*2,8,0,0,0,i%2?.6:-.6)
 for(const x of [-60,-42,42,60])for(const d of [-1,1]){put(new T.BoxGeometry(11,.14,34),cell,x,8,d*20);for(let k=-3;k<=3;k++)put(new T.BoxGeometry(11.1,.2,.16),gold,x,8,d*20+k*5)}
 const ring=put(new T.TorusGeometry(27,1.9,14,90),hull,0,0,2),glow=put(new T.TorusGeometry(25.2,.16,6,90),lamp,0,0,2)
 for(let i=0;i<4;i++)put(new T.BoxGeometry(44,1,1),dark,0,0,2,0,0,i*Math.PI/4)
 const beacons=[[-65,8,0],[65,8,0],[0,0,36],[0,27,2]].map(p=>put(new T.SphereGeometry(.7,10,8),red,...p))
 dock.updateMatrixWorld(true);dock.traverse(o=>{if(o.isMesh)o.matrixAutoUpdate=false})
 const caster=new T.Raycaster()
 function ray(o,d,max,r=0){
  if(!dock.visible||o.distanceTo(DOCK)>140+max)return null
  caster.set(o,d);caster.far=max+r
  const h=caster.intersectObject(dock,true)[0];if(!h)return null
  const normal=h.face.normal.clone().transformDirection(h.object.matrixWorld);if(normal.dot(d)>0)normal.negate()
  return {distance:Math.max(0,h.distance-r),point:h.point,normal,vessel:false,station:true}
 }
 function burst(p,count=10){for(let i=0;i<count;i++){const b=foam[nextFoam=(nextFoam+1)%foam.length];b.p.set(p.x+(Math.random()-.5)*1.3,p.y+Math.random()*1.4,p.z+(Math.random()-.5)*1.3);b.r=.01+Math.random()*Math.random()*.05;b.s=Math.random()*9}}
 let time=0
 function update(dt,p,deep,speed=0){
  time+=dt;dock.visible=p.y>4500
  if(dock.visible){const on=time%1.6<.25;for(const b of beacons)b.visible=on;glow.visible=true}
  under.visible=deep;if(!deep)return
  if(Math.max(Math.abs(p.x-centre.x),Math.abs(p.z-centre.z))>44)lay(p)
  if((foamWait-=dt)<0){foamWait=speed>6?.05:.35;burst(p,speed>6?3:1)}
  foam.forEach((b,i)=>{b.p.y+=dt*(1.4+b.r*22);b.p.x+=Math.sin(time*3+b.s)*dt*.4;const live=b.p.y<SEA&&b.p.y>-900;bubbles.setMatrixAt(i,m4.compose(at.copy(b.p),q.identity(),s.setScalar(live?b.r:0)))})
  bubbles.instanceMatrix.needsUpdate=true
  for(let i=0;i<fish.count;i++){
   const g=i%5,a=time*(.16+g*.025)+g*1.9+(i-g)*.021,R=15+g*8+Math.sin(i*2.3)*2.4,x=centre.x+Math.cos(a)*R+(g-2)*20,z=centre.z+Math.sin(a)*R+(g%2?24:-18),h=bed(x,z)
   at.set(x,Math.min(SEA-1,h+3+g*2.6+Math.sin(i*1.7+time)*.9),z);e.set(0,-a,Math.sin(time*9+i)*.12);s.setScalar(h<SEA-7?1+(i%3)*.3:0)
   fish.setMatrixAt(i,m4.compose(at,q.setFromEuler(e),s))
  }
  fish.instanceMatrix.needsUpdate=true
 }
 return {bed,ray,update,burst,dock,under,get deep(){return under.visible}}
}
