// Adapted for IRONCLAD from AEGIS by Mnilax · https://github.com/Mnilax/aegis · https://x.com/mnilax · LICENSE
import * as THREE from 'three'
import {roomPanel} from './rooms27.js'
import {linkArchitecture,cityUniforms,cityBays,facadeLight} from './architecture21.js'
const runway={x:-356}
// One compact set of rectangular solids drives both rendering and scene queries.
// An undamaged lot has 1–4 structural boxes and a few rooftop props. Its actual
// cell grid only exists after the first hit. All quantities are in metres.
const V = THREE.Vector3;
const rnd = seed => {
  let s = (seed * 2654435761) >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
};
const ceil = Math.ceil, floor = Math.floor, min = Math.min, max = Math.max;
const clamp = (v,lo,hi) => max(lo,min(v,hi));

// Small, repeatable room sets for the downtown street frontage. The details
// are painted once; mullions and carved stone sit in front as real geometry.
function streetAtlas(g,layer,random) {
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  function gradient(x,y,x1,y1,...colors) {
    const grad=g.createLinearGradient(x,y,x1,y1);
    colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));
    return grad;
  }
  function glow(x,y,r,alpha=1) {
    const grad=g.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,'rgba(255,244,192,'+alpha+')');
    grad.addColorStop(.24,'rgba(255,168,75,'+alpha*.6+')');
    grad.addColorStop(1,'rgba(245,110,18,0)');
    fill(x-r,y-r,2*r,2*r,grad);
  }
  function poly(c,...coords) {
    g.fillStyle=c;g.beginPath();g.moveTo(coords[0],coords[1]);
    for(let i=2;i<coords.length;i+=2)g.lineTo(coords[i],coords[i+1]);
    g.closePath();g.fill();
  }
  if(layer===9) {
    fill(0,0,512,512,'#6a5a46');
    for(let y=0;y<512;y+=32)for(let x=y%64?-64:0;x<512;x+=128) {
      fill(x,y,127,31,gradient(x,y,x,y+32,'#958575','#d2c4ac','#e0d1b9','#d6c5a6'));
      fill(x,y,128,31,'rgba(75,55,43,'+random()*.15+')');
      fill(x+1,y+1,1,29,'rgba(255,249,210,.48)');
      fill(x+1,y+29,126,1,'rgba(240,230,200,.4)');
      fill(x+2,y,13,31,gradient(x,y,x+13,y,'#2c201537','#ab987400'));
      for(let j=0;j<20;j++)fill(x+random()*123,y+random()*30,random()*7,random()*2,'#593e2812');
    }
    for(let i=0;i<12000;i++)fill(512*random(),512*random(),1,1,random()>.5?'#5c453136':'#fffde224');
  }
  if(layer===10||layer===11) {
    // Each bay is a separate painted interior. Darker edges approximate the
    // occlusion of the recessed reveal, highlights are masked for glass.
    const hotel=layer===10, side=hotel?128:256;
    for(let j=0;j<512;j+=side)for(let i=0;i<512;i+=side) {
      g.save();g.translate(i,j);g.scale(side/256,side/256);
      g.beginPath();g.rect(0,0,256,256);g.clip();
      const on=!hotel||random()>.65, ash=on?'#86644b':'#3e434e';
      fill(0,0,256,256,gradient(0,0,0,256,'#191821',ash,'#251d20'));
      poly(on?'#70503a':'#30333a',0,0,256,0,216,54,40,54);
      poly('#312c2c',0,256,256,256,216,198,40,198);
      fill(40,54,176,145,gradient(40,54,40,199,'#302828',ash,'#3b2b24'));
      fill(42,56,172,3,on?'#ae8851':'#4a4346');
      for(const mid of [24,128,232]) {
        fill(mid-1,0,2,36,'#211b14');
        if(on){glow(mid,39,42,.66);fill(mid-9,38,18,4,'#ffecb3')}
      }
      if(hotel) {
        const w=17+random()*58;
        for(const x of [0,256-w]){
          fill(x,0,w,256,on?'#775945':'#272831');
          for(let k=0;k<w;k+=11)fill(x+k,0,10,256,gradient(x+k,0,x+k+11,0,'#1d1b21',on?'#a58961':'#575363','#211f2e'));
        }
        fill(99,80,54,44,'#30211e');fill(101,83,49,38,'#716048');fill(106,87,39,29,'#3c403f');
        fill(59,168,120,23,'#312625');
        fill(78,159,86,17,'#918071');
        if(on){
          const x=random()>.5?64:190;
          fill(x-2,145,4,36,'#201719'); glow(x,138,59);
          poly('#fff1b8',x-11,120,x+11,120,x+17,143,x-17,143);
        }
        if(random()>.57)for(let k=0,n=12+random()*132;k<n;k+=4)fill(0,k,256,3,'#81736aca');
      }else {
        const cafe=i===0&&j>0;
        for(let y=80;y<166;y+=23) {
          fill(48,y,158,5,'#311f1c');
          fill(48,y-2,158,2,'#a67a4c');
          for(let k=0;k<16;k++) {
            const x=50+k*9.5,h=6+random()*12;
            fill(x,y-h,5,h,['#5a3320','#82643c','#c09b6c','#2d403d'][floor(random()*4)]);
            fill(x+1,y-h-2,3,3,'#ba9c67');
          }
        }
        fill(32,162,183,43,gradient(32,162,32,205,'#49362c','#201c1f','#372a26'));
        fill(30,158,188,5,'#a5835c');
        for(let k=0;k<6;k++)fill(36+k*29,166,2,37,'#a87942');
        for(const x of [42,191]) {
          fill(x,120,3,38,'#33201c');glow(x,116,43);
          poly('#ffdd8f',x-10,103,x+10,103,x+15,123,x-15,123);
        }
        for(const x of [29,148,220]){
          fill(x,213,3,43,'#181619');fill(x-21,203,44,13,cafe?'#662c22':'#302224');
          fill(x-20,202,41,3,'#926343'); fill(x-16,186,32,13,'#392622');
        }
        for(let k=0;k<60;k++) {
          const x=(i===0?230:22);
          fill(x+random()*27-13,134+random()*70,random()*9,random()*10,'#22372a');
        }
      }
      fill(0,0,256,256,gradient(0,0,0,256,'#070711ba','#1a140b00','#0709110c','#05060a90'));
      fill(0,0,256,256,gradient(0,0,256,0,'#070711c7','#0d0a0800','#0d0a0800','#070711b0'));
      g.restore();
    }
  }
  if(layer===12) {
    const labels=['A S T O R I A','THE  LOUNGE','CAFÉ   NATIVO','H A R B O R','BOOKS  &  CO.','NORTH BANK','MAISON  RUE','BROADWAY'];
    const colors=['#104b3d','#303b37','#6a2a27','#133349','#513c34','#2b3544','#423434','#1c453c'];
    g.textBaseline='middle';g.textAlign='center';
    labels.forEach((text,i)=>{
      const y=64*i;
      fill(0,y,512,64,gradient(0,y,0,y+64,'#111419',colors[i],colors[i],'#101518'));
      for(const yy of [y+4,y+59])fill(1,yy,510,1,'#e1ba76');
      g.font=(i===0?'bold 52px Georgia':i===2||i===6?'italic bold 40px Georgia':'bold 37px Georgia');
      g.fillStyle='#160f08';g.fillText(text,257,y+37,383);
      g.fillStyle=gradient(0,y+5,0,y+55,'#c89f5b','#fff5c3','#efca82');g.fillText(text,256,y+34,383);
      for(const x of [34,478]) {
        poly('#f6d28f',x,y+16,x+4,y+30,x+17,y+32,x+4,y+34,x,y+48,x-4,y+34,x-17,y+32,x-4,y+30);
      }
    });
  }
  if(layer===13) {
    fill(0,0,512,512,gradient(0,0,512,0,'#742a23','#a82a22','#aa2e23','#681c1b'));
    for(const x of [13,484])fill(x,0,11,512,'#f1bf70');
    g.textBaseline='middle';g.textAlign='center';
    for(let i=0;i<5;i++){
      g.save();g.translate(256,54+i*102);g.scale(3.9,1);
      g.font='bold 92px Georgia';g.fillStyle='#43170f';g.fillText('HOTEL'[i],2,5);
      g.fillStyle='#ffe2a5';g.fillText('HOTEL'[i],0,0);g.restore();
    }
  }
  if(layer===14) {
    fill(0,0,512,512,'#ebebeb');
    for(let i=0;i<2200;i++) {
      const x=random()*512,y=random()*512,w=random()*11,h=random()*55;
      fill(x,y,w,h,gradient(x,y,x,y+h,'rgba(48,34,29,'+random()*.17+')','#110e0900'));
    }
    for(let i=0;i<8000;i++)fill(random()*512,random()*512,1,1,'#4e433d47');
  }
  if(layer===15) {
    fill(0,0,512,512,'#7c7470');
    // Crushed expansion joints still follow the former structural grid.
    for(let i=0;i<512;i+=128){
      fill(i,0,3,512,'#312a28');fill(0,i,512,3,'#433c39');
      fill(i+3,0,1,512,'#b3a28e');fill(0,i+3,512,1,'#afa08e');
    }
    for(let k=0;k<88;k++) {
      const x=random()*512,y=random()*512,r=10+random()*84;
      const ash=g.createRadialGradient(x,y,0,x,y,r);
      ash.addColorStop(0,random()>.3?'#1f1b18bb':'#a595815a');ash.addColorStop(1,'#1c1c1c00');
      fill(x-r,y-r,2*r,2*r,ash);
    }
    for(let i=0;i<3360;i++){
      const x=random()*512,y=random()*512,r=.41+random()**4*9;
      poly('#130e0c88',x-r,y+2,x+1,y+r,x+r,y+1,x+r*.6,y-r*.5);
      poly(random()>.65?'#ad9f8d':'#64584f',x-r,y,x,y+r*.3,x+r,y,x+r*.6,y-r*.63);
    }
    for(let i=0;i<60;i++){
      let x=random()*512,y=random()*512;
      g.beginPath();g.moveTo(x,y);
      for(let k=0;k<5;k++)g.lineTo(x+=random()*17,y+=random()*25-12);
      g.strokeStyle='#1c1816';g.lineWidth=.84+random()*2.2;g.stroke();
    }
  }
  const a=g.getImageData(0,0,512,512).data;
  if(layer===10||layer===11)
    for(let i=0;i<a.length;i+=4)a[i+3]=a[i]>174?36:layer===10?123:104;
  return a;
}

// Six types of street facade, retail base, exposed interior and roof membrane.
// Alpha stores window reflectivity and lamp masks, not optical transparency.
function atlas() {
  const n=512, layers=19;
  if(typeof document==='undefined') return new THREE.DataArrayTexture(new Uint8Array(4*layers),1,1,layers);
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=n;
  const g=canvas.getContext('2d',{willReadFrequently:true});
  const pixels=new Uint8Array(n*n*4*layers), random=rnd(8371);
  const rect=(x,y,w,h,c) => {g.fillStyle=c;g.fillRect(x,y,w,h)};
  const masonry=['#4d697c','#dbc6a1','#994f3c','#715249','#49515b','#bca18a','#6f6d66','#453b39','#878481'];
  for (let s=0;s<16;s++) {
    if(s>=9) {
      pixels.set(streetAtlas(g,s,random),s*n*n*4);
      continue;
    }
    const brick=s===2||s===5, tower=s===0||s===3||s===4, interior=s===7, shop=s===6;
    rect(0,0,n,n,masonry[s]);
    if(brick) {
      for(let j=0;j<n;j+=3) for(let i=-(j%2)*4;i<n;i+=8) {
        rect(i,j,7,2,random()>.4?'rgba(60,18,12,.19)':'rgba(240,212,160,.15)');
        rect(i,j+2,8,1,'rgba(242,224,182,.12)');
      }
    }
    for(let j=0;j<n;j+=64) for(let i=0;i<n;i+=64) {
      if(s===8) {
        rect(i,j,64,64,'rgba(25,21,25,'+(random()*.12)+')');
        rect(i,j,64,1,'#696463'); rect(i,j,1,64,'#686461');
        rect(i,j+1,63,1,'#969390');
        for(let k=0;k<12;k++) rect(i+random()*56,j+random()*58,random()*7,random()*5,'rgba(0,0,0,.055)');
        continue;
      }
      if(s===1) {
        for(let k=0;k<64;k+=8) rect(i,j+k,64,1,'rgba(117,89,59,.38)');
        rect(i+2,j,2,64,'#f5dfb8');rect(i+5,j,2,64,'#9f8464');
        rect(i+57,j,2,64,'#886946');rect(i+60,j,2,64,'#ffe3b7');
        rect(i+8,j,48,64,'rgba(74,45,35,.35)');
      }
      const cols=shop ? 1 : tower ? (s===4 ? 2 : 4) : interior ? 1 : 2;
      if (tower) {
        rect(i,j,64,4,'#263643');rect(i,j+3,64,1,'#a4afb6');
        rect(i,j+55,64,9,s===4?'#72777d':'#293542');
        rect(i,j+62,64,2,'#191f26');
      }
      for(let k=0;k<cols;k++) {
        const cell=64/cols;
        const x=i+k*cell+(tower?1:brick?6:s===1?8:3), y=j+(tower?5:shop?13:interior?7:9);
        const w=cell-(tower?2:brick?12:s===1?16:6), h=tower?(s===4?39:49):shop?49:interior?51:42;
        const on= !interior && random() < (shop?.54:tower?.143:.165);
        const lamps=['#f1c081','#fddea9','#b9cad1','#ffcd89','#e6ad71'];
        const light=lamps[floor(random()*lamps.length)];
        if(!tower) {
          rect(x-2,y-3,w+5,h+7,'rgba(32,20,18,.42)');
          rect(x-2,y-1,w+4,h+3,'#413e40');
          if(brick) { rect(x-3,y-4,w+6,3,'#d2b99e');rect(x-3,y+h+1,w+6,3,'#dbcab2'); }
        }
        rect(x,y,w,h,'#18232f');
        // Opaque frames, translucent blue panes and low-alpha warm lamps.
        const pane=g.createLinearGradient(x,y,x,y+h);
        const cool=s===0?'#678fa3':s===4?'#4f6478':'#63778d';
        pane.addColorStop(0,on?light:interior?'#1a1112':s===3?'#987462':cool);
        pane.addColorStop(1,on?'#80432c':interior?'#392925':s===3?'#46292a':'#222f40');
        g.clearRect(x+1,y+1,w-2,h-2);
        g.globalAlpha=on?.13:interior?1:.42+random()*.17;
        rect(x+1,y+1,w-2,h-2,pane);g.globalAlpha=1;
        if(random()<.42||interior) {
          const height=floor(random()*h*.58);
          rect(x+1,y+1,w-2,height,'rgba(168,161,145,.48)');
          for(let b=0;b<height;b+=3) rect(x+1,y+1+b,w-2,1,'rgba(48,44,49,.23)');
        }
        if(!tower||s===4) {
          rect(x,y+floor(h*.42),w,2,'#202732');
          rect(x+floor(w*.5),y,1,h,'#212634');
        }
        if(tower) {
          rect(x-1,y-1,1,h+2,s===3?'#d6a366':'#afbfca');
          if(s===4)rect(x,y+h+4,w,1,'#bfc5c8');
        }
        if (on||interior) {
          for(let l=0;l<3;l++) {
            const dh=floor(random()*h*.4);
            rect(x+1+random()*(w-6),y+h-dh,3+random()*2,dh,'rgba(34,29,26,.65)');
          }
          if(on)rect(x+3,y+3,w-6,1,'rgba(255,241,182,.13)');
        }
      }
      if(interior) {
        // A four-metre interior bay. Leave traces of the old dark layer
        // behind the translucent plaster as smoke stains. Keep the same
        // number of random samples to preserve all later atlas layers.
        const door=random(),warm=(i*3+j*5)%448<213;
        const coat=g.createLinearGradient(0,j,0,j+64);
        coat.addColorStop(0,'#26262af5');
        coat.addColorStop(.15,warm?'#b29a82ef':'#82909eef');
        coat.addColorStop(.5,warm?'#867461db':'#66717ce6');
        coat.addColorStop(1,'#2d2e35e0');
        rect(i,j,64,64,coat);
        rect(i,j+4,64,2,'#34302e');
        rect(i,j+6,64,1,'#c6b8a8');
        rect(i,j+46,64,14,'#312a278c');
        rect(i,j+45,64,2,'#32343a');rect(i,j+45,64,1,'#9b8a75');
        rect(i,j+60,64,4,'#25272a');
        rect(i+2,j,2,60,'#4e4b46');
        if(door<.63) {
          const x=i+(door<.34?11:35);
          rect(x-2,j+20,24,44,'#4a403a');
          rect(x,j+21,21,43,'#242526');
          rect(x+1,j+23,18,39,warm?'#624136':'#3e4d59');
          rect(x+2,j+23,1,39,'#9b8970');
          rect(x+6,j+26,8,11,'#232a31');
          rect(x+7,j+27,6,9,door<.17?'#d19456':'#424e59');
          rect(x+17,j+44,1,4,'#2a2521');rect(x+14,j+45,4,1,'#d7c6a6');
          rect(x+3,j+15,15,3,'#363435');rect(x+4,j+16,12,1,'#a39175');
        }else{
          for(let k=0;k<3;k++){
            rect(i+9+k*17,j+14,16,24,'#48403c');
            rect(i+10+k*17,j+15,14,22,'#1f252c');
            rect(i+11+k*17,j+16,13,6,'#46505b');
          }
        }
        for(let l=0;l<40;l++){
          const x=i+random()*62,y=j+random()*62;
          rect(x,y,random()*4,random()*1.5,'rgba(35,26,22,.30)');
        }
        rect(i+7,j+8,1,6+random()*30,'#342f31');
        if(random()>.5)rect(i+5,j+7,2,46,'#bbb09c');
      }
      if(shop) {
        const signs=['LINEA','COFFEE','HOUSE','BANK','NORTH','MARKT','HALL','STUDIO'];
        rect(i,j,64,12,['#194344','#803624','#1d2739','#383135'][floor(random()*4)]);
        g.fillStyle='#ffe6b3';g.textAlign='center';g.font='bold 8px Arial';
        g.fillText(signs[floor(random()*signs.length)],i+32,j+9);
        rect(i+1,j+10,63,2,'#a68355');rect(i+1,j+12,63,3,'#292627');
      }
    }
    pixels.set(g.getImageData(0,0,n,n).data,s*n*n*4);
  }
  // The old layer's random stream also seeds the facade and rooftop layers.
  // Overwrite it only after those have been painted.
  for(const [i,s] of [7,16,17,18].entries())pixels.set(roomPanel(g,i,rnd),s*n*n*4);
  const tex=new THREE.DataArrayTexture(pixels,n,n,layers);
  tex.colorSpace=THREE.SRGBColorSpace;
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  tex.magFilter=THREE.LinearFilter; tex.minFilter=THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps=true;tex.anisotropy=4;tex.needsUpdate=true;
  return tex;
}

export function architectureMaterial(scene,field) {
  const sky=scene.userData.steelSky;
  const tex=atlas();
  const mat=new THREE.MeshLambertMaterial({vertexColors:true});
  mat.onBeforeCompile=shader=>{
    linkArchitecture(shader,scene,field);
    shader.uniforms.citySkin={value:tex};
    if(sky)shader.uniforms.citySky={value:sky};
    shader.vertexShader='attribute vec3 skinUVW; varying vec3 faceUVW,faceWorld,faceDir;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        faceUVW=skinUVW;
        faceWorld=(modelMatrix*vec4(position,1.0)).xyz;
        faceDir=mat3(modelMatrix)*normal;`);
    shader.fragmentShader='uniform sampler2D citySky; uniform highp sampler2DArray citySkin; varying vec3 faceUVW,faceWorld,faceDir;\n'+cityUniforms+shader.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
        vec3 layer=faceUVW;
        layer.z=floor(layer.z+.5);
        bool roomGlass=(layer.z==10.||layer.z==11.);
        if(roomGlass){
          float cells=layer.z==10.?4.:2.;
          vec3 slope=normalize(cameraPosition-faceWorld);
          vec2 offset=vec2(dot(slope.xz,vec2(faceDir.z,-faceDir.x)),-slope.y);
          vec2 coords=layer.xy*cells;
          layer.xy=(floor(coords)+clamp(fract(coords)*.80+.10-.093*offset,.008,.992))/cells;
        }
        if(layer.z==9.)layer.xy*=4.;
        if(layer.z==15.)layer.xy=faceWorld.xz*.19;
        if(layer.z==7.)layer.xy*=8.;
        vec2 dxCity=dFdx(layer.xy), dyCity=dFdy(layer.xy);
        if (layer.z>=0.0 && layer.z<6. && faceWorld.y<4. && layer.y>-.125) layer.z=6.;
        vec4 wall=vec4(1.);
        if(layer.z==7.){
          // Explicit derivatives keep mip selection stable across bay borders.
          vec2 bay=floor(layer.xy);
          float panel=mod(bay.x+bay.y*3.+floor(bay.x/4.)*2.,4.);
          vec2 st=fract(layer.xy);
          float slice=panel<.5?7.:15.+panel;
          wall=textureGrad(citySkin,vec3(st,slice),dxCity,dyCity);
          wall.rgb*=.79+.21*smoothstep(.0,.08,min(st.x,1.-st.x));
        }else if(layer.z>=7.)wall=textureGrad(citySkin,layer,dxCity,dyCity);
        if(layer.z==15.){
          vec2 tile=faceWorld.xz*1.25;
          vec2 seam=abs(fract(tile+.5)-.5);
          float aa=clamp(length(fwidth(tile)),.001,.09);
          float line=1.-smoothstep(.001,.005+aa,min(seam.x,seam.y));
          vec3 grit=textureGrad(citySkin,vec3(faceWorld.xz*.61,14.),dxCity*3.21,dyCity*3.21).rgb;
          wall.rgb*=mix(vec3(.77),vec3(1.16),grit)*(1.-line*.51*(1.-smoothstep(.012,.08,aa)));
        }
        ${cityBays}
        diffuseColor.rgb *= wall.rgb;
        if(faceWorld.y<67. && layer.z<10. && layer.z!=-2.){
          vec2 wearCoord=vec2(faceWorld.x+faceWorld.z,-faceWorld.y)*.105;
          vec3 patina=textureLod(citySkin,vec3(wearCoord,14.),1.2).rgb;
          diffuseColor.rgb*=mix(vec3(1.),patina*1.21,.72*(1.-smoothstep(20.,67.,faceWorld.y)));
        }`)
      .replace('#include <opaque_fragment>',`
        ${facadeLight(sky)}
        if (wall.a<0.995 && roomGlass) {
          vec3 viewRay=normalize(faceWorld-cameraPosition);
          vec3 reflected=reflect(viewRay,normalize(faceDir));
          float horizon=reflected.y+faceWorld.y*.0014;
          float skyline=floor((reflected.x+reflected.z)*15.0+(faceWorld.x+faceWorld.z)*.021);
          float h=fract(sin(skyline*31.473)*195.41)*.26;
          float sky=smoothstep(h-.06,h+.055,horizon);
          float sun=max(dot(reflected,vec3(-.43,.45,-.78)),0.);
          vec3 dome=mix(vec3(.91,.59,.41),vec3(.20,.43,.73),smoothstep(.0,.55,horizon));
          ${sky?`vec2 skyUV=vec2(atan(reflected.x,-reflected.z)*.159154943+.678,.5+max(0.,asin(clamp(reflected.y,-1.,1.))-.047)*.318309886);
          dome=mix(dome,textureLod(citySky,skyUV,1.45).rgb,.68);`:''}
          dome+=vec3(2.,.94,.35)*pow(sun,24.);
          vec3 refl=mix(vec3(.052,.066,.09)*(1.+h*2.),dome,sky);
          float gloss=smoothstep(.13,.43,wall.a)*(1.-smoothstep(.62,.96,wall.a));
          float fresnel=1.-abs(dot(viewRay,normalize(faceDir)));
          float pane=fract(sin(dot(floor(faceUVW.xy*vec2(12.,8.)),vec2(35.15,7.71)))*1628.6);
          float lightBand=.58+.42*step(.32,pane);
          outgoingLight+=gloss*refl*vColor.rgb*(.155+wall.r*.67+fresnel*fresnel*.39)*(roomGlass?.73:1.);
          if(roomGlass)outgoingLight+=wall.rgb*vec3(.69,.58,.48);
          outgoingLight*=mix(1.,lightBand,.58*gloss);
          outgoingLight+=wall.rgb*vec3(1.85,1.36,.85)*(1.-smoothstep(.14,.37,wall.a));
        }
        if(layer.z==7.) outgoingLight+=wall.rgb*vec3(.213,.231,.251);
        if(layer.z==15.) outgoingLight+=wall.rgb*vec3(.09,.10,.117);
        if(layer.z==12.||layer.z==13.)outgoingLight+=wall.rgb*.92;
        if(layer.z==-2.)outgoingLight+=vColor.rgb*4.9;
        if(layer.z==-4.){
          vec3 ray=reflect(normalize(faceWorld-cameraPosition),normalize(faceDir));
          float edge=pow(max(0.,1.-abs(dot(normalize(faceDir),normalize(faceWorld-cameraPosition)))),3.);
          outgoingLight+=vColor.rgb*(vec3(.39,.42,.49)+vec3(.59,.38,.28)*smoothstep(-.4,.51,ray.y));
          outgoingLight+=edge*vec3(.115,.12,.17);
        }
        if(layer.z==-3.){
          // Brush and edge glints on the recessed launch rails.
          vec3 ray=reflect(normalize(faceWorld-cameraPosition),normalize(faceDir));
          float gloss=pow(max(0.,dot(ray,normalize(vec3(.05,.074,-1.)))),28.);
          float rail=pow(max(0.,cos(ray.x*6.2)),22.);
          float grit=textureLod(citySkin,vec3(faceWorld.xz*.19,14.),1.25).r;
          float track=abs(faceWorld.x-(${runway.x.toFixed(1)}));
          float stripe=smoothstep(.97,.995,cos(track*7.7+ray.x*3.));
          float edgeLight=exp(-pow(abs(track-2.51)*4.,2.));
          float exitLight=1.-smoothstep(21.,103.,faceWorld.z);
          float seam=smoothstep(.96,.995,cos((faceWorld.z-120.)*10.216));
          outgoingLight*=.22+.33*grit;
          float brushed=gloss*(.051+.16*stripe+.093*seam+.94*edgeLight+exitLight*.28)+.078*rail;
          float channel=pow(max(0.,1.-abs(track-.31)*4.5),.35)+.5*pow(max(0.,1.-abs(track-.73)*11.),.5);
          float vane=pow(max(0.,1.-abs(ray.x)*8.),3.);
          brushed+=channel*(.11+vane*1.35)*(.06+gloss)*(1.+1.9*exitLight);
          outgoingLight+=mix(vec3(.08,.14,.27),vec3(1.05,.74,.43),gloss)*(.14+.59*grit)*brushed;
        }
        if(layer.z<0. && vColor.r>.9 && vColor.g<.14) outgoingLight+=vColor.rgb*3.;
        outgoingLight*=.61+.39*smoothstep(0.,33.,faceWorld.y);
        #include <opaque_fragment>`);
  };
  mat.addEventListener('dispose',()=>tex.dispose());
  return mat;
}

// Axis-aligned solid. Coordinates are ordered X,Y,Z, then X,Y,Z maxima.
const box=(x,y,z,w,h,d)=>[x-w/2,y,z-d/2,x+w/2,y+h,z+d/2];
const normals=[[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0],[0,-1,0]];
const corners=[[5,1,3,7],[0,4,6,2],[4,5,7,6],[1,0,2,3],[6,7,3,2],[0,1,5,4]];
export class Batch {
  constructor() {
    this.pos=[];this.norm=[];this.tint=[];this.uv=[];this.idx=[];
  }
  solid(b,color,types=null,offset=0,skip=-1,room=null) {
    for(let f=0;f<6;f++) {
      if(f===skip)continue;
      const layer=types?types[f]:-1;
      const i=this.pos.length/3;
      for(const p of corners[f]) {
        const x=b[(p&1)?3:0],y=b[(p&2)?4:1],z=b[(p&4)?5:2];
        this.pos.push(x,y,z);this.norm.push(...normals[f]);
        this.tint.push(color.r,color.g,color.b);
        if(room&&layer===7){
          // Keep the side of a doorway away from the fracture boundary.
          const cell=f<2?(z-room.back)/room.stepZ:(x-room.base)/room.stepX
          this.uv.push(cell*(f===0||f===3?-1:1)/8+offset,-y/32,layer)
        }else this.uv.push((f<2?z:x)*(f===0||f===3?-1:1)/32+offset,(f<4?-y:z)/32,layer);
      }
      this.idx.push(i,i+1,i+2,i+2,i+3,i);
    }
  }
  panel(b,f,layer,u,v,w,h,color) {
    const start=this.pos.length/3, p=corners[f];
    for(let i=0;i<4;i++) {
      const bits=p[i];
      this.pos.push(b[bits&1?3:0],b[bits&2?4:1],b[bits&4?5:2]);
      this.norm.push(...normals[f]);this.tint.push(color.r,color.g,color.b);
      this.uv.push(u+(i===1||i===2?w:0),v+(i<2?h:0),layer);
    }
    this.idx.push(start,start+1,start+2,start+2,start+3,start);
  }
  mesh(mat,compact=false) {
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(this.pos,3));
    if(compact){
      // The city palette is bounded in linear RGB. Axial facade normals
      // round-trip exactly. Keep positions and tiled facade UVs at full
      // precision, as well as the new oblique facets of damaged interiors.
      const n=new Int8Array(this.norm.length),c=new Uint8Array(this.tint.length);
      for(let i=0;i<n.length;i++){
        n[i]=Math.round(this.norm[i]*127);
        c[i]=Math.round(this.tint[i]*255);
      }
      geometry.setAttribute('normal',new THREE.BufferAttribute(n,3,true));
      geometry.setAttribute('color',new THREE.BufferAttribute(c,3,true));
    }else{
      geometry.setAttribute('normal',new THREE.Float32BufferAttribute(this.norm,3));
      geometry.setAttribute('color',new THREE.Float32BufferAttribute(this.tint,3));
    }
    geometry.setAttribute('skinUVW',new THREE.Float32BufferAttribute(this.uv,3));
    geometry.setIndex(this.idx);
    const mesh=new THREE.Mesh(geometry,mat);
    mesh.castShadow=mesh.receiveShadow=true;
    return mesh;
  }
}
const grey=new THREE.Color(0x888987), dark=new THREE.Color(0x49494a), light=new THREE.Color(0xc1bfba);
const alarm=new THREE.Color(0xff351a);
const trim=['#809aab','#e3c9a3','#ba947a','#bc9367','#515c6d','#d4bca3'].map(c=>new THREE.Color(c));
export const palettes=[
  [0xc6faff,0x99bec6,0xf1f6ff,0x9ad2d6,0xdcd6f1],
  [0xfff3df,0xfbdbc6,0xe7e5e6],
  [0xefa397,0xfad791,0xded4e2,0xb8b1bb],
  [0xffd1ac,0xe4baaf,0xb49d95,0xfef0d5],
  [0x88969d,0xbfc1bf,0xa2abbd,0x6d737b],
  [0xfff7ef,0xcac2b4,0xc3aba2]
];
