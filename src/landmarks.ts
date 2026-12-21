import * as T from 'three'
import {loc,at} from './geography.ts'
import type {Point} from './geography.ts'
import {Buildings,polygon,rectangle} from './structures.ts'
import {Steel,mount} from './kit.ts'

const V=(x:number,y:number,z:number)=>new T.Vector3(x,y,z)
const stone=0xc5b79f,silver=0xbdc9ce,bone=0xfff5d9,cyan=0x74e9ff
export function monuments(scene:T.Scene,city:Buildings){
 const kit=new Steel()
 const box=kit.block.bind(kit)
 function steps(site:Point,stages:number[][],style:number,color=bone){
   const [x,z]=site;let y=0
   for(let [w,d,top] of stages){
     city.landmark(x,z,w,d,y,top-y,style,color)
     box(x,top-.6,z,w+.6,1.25,d+.6,style===1?stone:silver)
     if(style===1||style===4)for(let sign of [-1,1]){
       const hh=top-y
       for(let u=-w/2+1;u<w/2;u+=4.1)
         box(x+u,y+hh/2,z+sign*d/2,.66,hh,.95,style===1?stone:silver)
       for(let u=-d/2+1;u<d/2;u+=4.1)
         box(x+sign*w/2,y+hh/2,z+u,.95,hh,.66,style===1?stone:silver)
     }
     y=top
   }
 }
 function mast([x,z]:Point,base:number,top:number,r:number){
   let height=top-base
   for(let j=0;j<9;j++){
    let w=r*(1-j*.11),y=base+height*j/9
    box(x,y+height/18,z,w,height/9+.24,w,j>5&&j%2?0xab5144:silver)
    if(j%2===0)box(x,y,z,w*1.2,.52,w*1.2,0xff4225,0,true)
   }
   box(x,top,z,1,1.45,1,0xff3926,0,true)
   city.insert({...polygon(rectangle(x,z,r*.41,r*.41),top,1,1),baseY:base,special:true})
 }
 // Limestone setback silhouette, a terraced observation deck and its antenna.
 steps(loc.empire,[[128,59,26],[110,54,61],[91,52,86],[74,48,104],[66,43,224],[61,42,246],[55,39,272],[47,36,295],[37,33,318],[30,30,326],[21,21,339],[14,14,369],[9,9,381]],1)
 mast(loc.empire,381,443.2,4.6)
 for(let [y,w] of [[296,44],[319,34],[331,26],[345,16],[357,16],[365,16]]){
   let [x,z]=loc.empire
   box(x,y,z,w,1.5,Math.min(w,37),0xffb35c,0,true)
 }
 // Nested stainless steel arcs and triangular crown insets.
 steps(loc.chrysler,[[82,55,39],[63,48,73],[48,42,178],[43,39,215],[37,37,237]],1)
 const [cx,cz]=loc.chrysler
 for(let i=0;i<7;i++){
   let r=23-i*2.7,y=232+i*8.2
   const roof=new T.Mesh(new T.CylinderGeometry(r*.56,r,13,8),new T.MeshStandardMaterial({color:silver,roughness:.23,metalness:.65}))
   roof.position.set(cx,y+6,cz);roof.rotation.y=Math.PI/8;scene.add(roof)
   for(let k=0;k<4;k++){
     let a=k*Math.PI/2
     const on=(u:number,h:number,f:number)=>V(cx+Math.cos(a)*u+Math.sin(a)*f,y+h,cz+Math.cos(a)*f-Math.sin(a)*u)
     let last=on(-r*.85,0,r*.55)
     for(let j=1;j<=16;j++){
        let u=j*Math.PI/16
        const p=on(-r*.85*Math.cos(u),r*.74*Math.sin(u),r*.55)
        kit.bar(last,p,.83,j%2?0xffe4ae:0xf5faf9,true)
        if(j%2===0)kit.bar(p,on(-r*.47*Math.cos(u),0,r*.56),.76,0x3c5360)
        last=p
     }
   }
   city.insert({...polygon(rectangle(cx,cz,r*1.55,r*1.55),y+13,1,5),special:true})
 }
 mast(loc.chrysler,288,319,5)
 // One World Trade Center: eight tall, alternating triangular faces.
 const [tx,tz]=loc.trade
 steps(loc.trade,[[64,64,56]],4)
 const bottom=rectangle(tx,tz,64,64),top=rectangle(tx,tz,45.25,45.25,Math.PI/4)
 const batch=city.landmarks
 function facet(a:T.Vector3,b:T.Vector3,c:T.Vector3){
   const normal=b.clone().sub(a).cross(c.clone().sub(a)).normalize()
   const forward=normal.dot(a.clone().sub(V(tx,a.y,tz)))>0
   if(!forward)normal.negate()
   const i=batch.pos.length/3
   for(let v of [a,b,c]){
     batch.pos.push(...v.toArray());batch.norm.push(...normal.toArray());batch.tint.push(.62,.81,.93)
     batch.uv.push((v.x*normal.z-v.z*normal.x)/32,-v.y/32,0)
   }
   batch.idx.push(i,i+(forward?1:2),i+(forward?2:1))
   kit.bar(a,c,1.16,silver)
 }
 for(let i=0;i<4;i++){
    let [x,z]=bottom[i],[u,v]=bottom[(i+1)%4],[a,b]=top[(i+1)%4],[e,f]=top[(i+2)%4]
    facet(V(x,56,z),V(u,56,v),V(a,417,b));facet(V(a,417,b),V(e,417,f),V(u,56,v))
 }
 city.insert({...polygon(top,417,0,1),special:true})
 box(tx,415,tz,46,7,46,silver,Math.PI/4);mast(loc.trade,418,541,6)
 for(let j=0;j<16;j++){
   let a=j*Math.PI/8
   kit.bar(V(tx+17*Math.cos(a),417,tz+17*Math.sin(a)),V(tx,466,tz),.38,0x808a94)
 }
 steps(loc.hudson,[[104,69,46],[66,58,312],[54,48,355],[42,38,369],[31,27,383],[14,18,395]],0,0xb2d9ec)
 box(-866,339,1028,58,3,31,0x738490,.42)
 steps(loc.vanderbilt,[[67,60,100],[57,55,301],[48,48,342],[34,36,364],[18,26,397]],4,0xc7e0ee)
 mast(loc.vanderbilt,397,427,2)
 // Calder Tower is playable. Its upper deck is a physical landing surface.
 const [x,z]=loc.calder
 steps(loc.calder,[[78,64,31],[66,55,185],[62,49,278],[59,48,322]],0,0x9fc3d5)
 for(const s of [-1,1]){
   for(const t of [-1,1]){
     box(x+s*30,170,z+t*24,3.8,314,3.8,0x303a47)
     box(x+s*31,170,z+t*25.9,.87,314,.59,cyan,0,true)
   }
   const fin=mount(scene,'tower','Fin',x+s*31,285,z,1.35)
   fin.scale.y=2.28
   mount(scene,'tower','Mast',x+s*28,325,z-21,1.02)
   mount(scene,'tower','Pier',x+s*24,0,z,1)
 }
 mount(scene,'tower','Vault',x,282,z,.975)
 box(x,323,z,71,3,67,0x243745)
 city.insert({...polygon(rectangle(x,z,71,67),324.5,0,1),baseY:321,special:true})
 const pad=new T.Mesh(new T.CylinderGeometry(22,25,1.8,64),new T.MeshStandardMaterial({color:0x48515c,metalness:.38,roughness:.42}))
 pad.position.set(x,325.4,z);scene.add(pad)
 city.insert({...polygon(rectangle(x,z,39,39),326.3,0,1),baseY:324,special:true})
 for(let j=0;j<60;j++){
   let a=j*Math.PI/30
   box(x+20*Math.sin(a),326.35,z+20*Math.cos(a),1.79,.13,.47,cyan,a,true)
   box(x+16*Math.sin(a),326.34,z+16*Math.cos(a),1.72,.08,.65,0xf3b93c,a)
 }
 for(let s of [-1,1])box(x+s*4,326.38,z,2,.1,16,0xf7edce)
 box(x,326.38,z,8,.1,2,0xfff2ce)
 kit.build(scene)
 statue(scene,city)
 timesSquare(scene)
 city.finish()
}
function statue(scene:T.Scene,buildings:Buildings){
 const group=new T.Group();group.position.copy(at('liberty',0));group.rotation.y=1.1;scene.add(group)
 const green=0x67b4a1
 function mesh(g:T.BufferGeometry,x:number,y:number,z:number,c=green){
   const m=new T.Mesh(g,new T.MeshStandardMaterial({color:c,metalness:.24,roughness:.7}))
   m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;group.add(m);return m
 }
 function stem(a:T.Vector3,b:T.Vector3,r:number,R:number,c=green){
   const m=mesh(new T.CylinderGeometry(R,r,a.distanceTo(b),12),0,0,0,c)
   m.position.lerpVectors(a,b,.5);m.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize())
 }
 for(const [y,r,h,R] of [[0,33,10,24],[10,19,8,15],[18,13,22,10],[40,13,3,13],[43,10,3,10]])mesh(new T.CylinderGeometry(R,r,h,4),0,y+h*.5,0,stone).rotation.y=.785
 for(let j=0;j<11;j++){
   let a=j*Math.PI*2/11
   mesh(new T.BoxGeometry(21,4,31),Math.cos(a)*25,3,Math.sin(a)*25,0x8d9680).rotation.y=-a+.3
 }
 // Drape strips run down the shifting weight-bearing leg.
 const pts=[[8,46],[7.6,50],[6.4,60],[4.6,64],[5,70],[6,73],[4.8,75],[2,76]]
 mesh(new T.LatheGeometry(pts.map(([x,y])=>new T.Vector2(x,y)),36),0,0,0)
 for(let j=0;j<24;j++){
   const a=j*Math.PI/12
   stem(V(Math.sin(a)*7.72,46,Math.cos(a)*7.72),V(Math.sin(a+.45)*4.8,68,Math.cos(a+.45)*4.8),.65,.36)
 }
 mesh(new T.SphereGeometry(3.35,20,16),0,78,1).scale.y=1.33
 mesh(new T.CylinderGeometry(3.6,3.6,1,20),0,80,1)
 for(let j=0;j<7;j++){
   let a=(j-3)*.49
   stem(V(0,80,1),V(7.4*Math.sin(a),80+5.8*Math.cos(a),.6),.98,.13)
 }
 stem(V(-4,72,0),V(-7,80,2),3.4,1.8)
 stem(V(-7,80,2),V(-7.6,88,3),1.69,1.04)
 stem(V(-7.6,87,3),V(-7.6,91,3),1,2.4,0x619b7a)
 mesh(new T.SphereGeometry(1.72,12,8),-7.6,92,3,0xffb132).scale.y=1.54
 stem(V(4,72,1),V(7,64,2),2.8,2.2)
 stem(V(7,64,2),V(5,67,6),2,1.4)
 mesh(new T.BoxGeometry(5,8,1),5,68,5,0x528e82).rotation.z=-.34
 const [x,z]=loc.liberty
 for(const [w,h] of [[50,9],[25,46],[12,75],[5,82]])buildings.insert({...polygon(rectangle(x,z,w,w),h,1,4),special:true})
}
function timesSquare(scene:T.Scene){
 const words=['ORBIT','NYC','RUSH','NIGHT / 84','01','FLUX','RIVIERA','FILM WEEK','REX','OCEAN']
 for(let i=0;i<24;i++){
   let canvas=document.createElement('canvas');canvas.width=256;canvas.height=384
   const c=canvas.getContext('2d')!
   let bg=c.createLinearGradient(0,0,220,370)
   bg.addColorStop(0,['#ff3d0a','#1b37bd','#9803ce','#113946','#fd8e12','#010514'][i%6]);bg.addColorStop(1,['#ffe45c','#12f1ff','#ff4e9e','#00ed85'][i%4])
   c.fillStyle=bg;c.fillRect(0,0,256,384)
   c.strokeStyle='#ffffff76';c.lineWidth=5
   for(let j=0;j<10;j++){c.beginPath();c.arc(128,130,33+j*7,0,j*.76);c.stroke()}
   c.fillStyle='white';c.font='900 37px Arial';c.textAlign='center';c.fillText(words[i%10],128,284,240)
   c.font='bold 14px Arial';c.fillText('M A N H A T T A N',128,319)
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
   const m=new T.Mesh(new T.PlaneGeometry(17,26),new T.MeshBasicMaterial({map,color:new T.Color(1.8,1.8,1.8),side:T.DoubleSide}))
   m.position.set(i%2?27:-27,20+Math.floor(i/12)*29,(Math.floor(i/2)%6)*28-66)
   m.rotation.y=i%2?-1.26:1.26;scene.add(m)
 }
}
