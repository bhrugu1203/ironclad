import {rig30} from './gear30.js'
import * as T from 'three'
import {wardrobe20} from './wardrobe20.js'
import {forge,build} from './forge.js'

// Balance and drive geometry. The three jet factors multiply radius, length,
// and pulse frequency, in that order. No aspect of the palette affects balance.
const manifest=[
  ['Firstborn','Mk I · Garage-built',35,102,1,   .165,[1,1,1]],
  ['Redshift','Mk II · Fastest alive',46,146,.83, .19, [.75,1.48,1.72]],
  ['Landslide','Mk III · Heavy lifter',30, 88,1.34,.125,[1.52,.83,.68]],
  ['Nightjar','Feathered hunter',43,138,.92, .17, [.84,1.35,1.58]],
  ['Zenith','Mk VI · Orbital',34,101,1.09,.12, [1.12,.8,1.23]],
  ['Riptide','Mk V · Deep water',37,109,.93, .081,[1.33,.75,.73]],
  ['Smokeglass','Mk IV · Stealth',42,129,.9,  .111,[.6,1.16,.5]],
  ['Skyrend','Raptor strike',49,135,.81, .137,[.9,1.24,2.1]],
  ['Gatecrasher','Mk XI · Siege frame',28, 93,1.44,.207,[1.44,1.22,.78]],
  ['Borealis','Polar light',40,125,.86, .107,[.89,1.53,.61]],
  ['Oathblade','Mk VIII · Nano blades',39,106,1.24,.183,[.72,.96,2.3]],
  ['Overpulse','Pulse reactor',36,152,.95, .253,[1.04,1.45,1.85]],
  ['Keepstone','Living fortress',26, 82,1.55,.14, [1.63,.69,.55]],
  ['Coldsnap','Mk VII · Deep freeze',45,134,.97, .175,[.77,1.42,1.49]],
  ['Arcflash','Storm conductor',41,158,.84, .232,[1.27,1.18,2.6]],
  ['Tailwind','Cyclone sail',48,165,.88, .127,[.74,1.68,1.27]],
  ['Midnight Toll','Gravity bell',31,101,1.47,.182,[1.34,.9,.72]],
  ['Sunforge','Mk X · Solar',42,139,1.07,.148,[1.02,1.39,1.29]],
  ['Deepglide','Sonic glider',47,133,.91, .104,[1.17,1.03,.86]],
  ['Haymaker','Heavyweight',29, 96,1.48,.142,[1.46,.92,.62]],
  ['Starfall','Meteor boots',44,174,.79, .247,[.67,1.78,2.38]],
  ['Falconer','Mk IX · Drone master',36,116,1.13,.101,[.94,1.11,1.42]],
  ['Kaleido','Hologram weaver',41,131,1.04,.154,[1.12,1.33,1.16]],
  ['Stillwater','Time bender',34,126,1.12,.122,[1.39,1.16,1.94]],
  ['Bloodmoon','Energy thief',43,149,.98, .192,[.87,1.55,.93]],
  ['Second Dawn','Guardian wings',44,141,.94,.13,[.88,1.39,.83]],
  ['Ironclad Prime','Mk XII · Flagship',32,101,1.14,.18,[1.38,.83,1.42]]
]

// Gaskets, graphite, shell, edge, accent, underplate, vents, light pipe,
// hot core, frame, visor and joint collar. Keep indices aligned with hero.js.
export const finishes=[
 [0x0a0b0c,0x24282b,0x646b70,0xa3a9ad,0xd9571f,0x33383c,0x07080a,0xff8a2a,0xffe6bf,0x8c6f4e,0xffb35a,0x4a5055],
 [0x0b0c10,0x24262e,0xcfd8e0,0xffffff,0xe2173c,0x5d6670,0x08080b,0xff2e50,0xffd9de,0xe2173c,0x14161c,0x7f8a94],
 [0x0c0a08,0x2e2823,0x6b5c4c,0xa08a6c,0xf2b705,0x3b322a,0x080605,0xffc21f,0xfff2c0,0x8a6f3a,0x1b1712,0x5b4e40],
 [0x060a18,0x1b2a4c,0x172c6b,0x7f9fd8,0xdfe9ff,0x0b1838,0x05070f,0x46a8ff,0xe0f2ff,0x8fb1e8,0x0d1530,0x37558c],
 [0x0d0e12,0x2c2f38,0xf0f1f4,0xb8bcc8,0x202430,0x8b90a0,0x0a0b10,0xb5a2ff,0xf3efff,0xc9b26a,0x161a2e,0x6d7180],
 [0x04110f,0x0c3238,0x0c7380,0x6fc3c0,0xff6b55,0x07424c,0x020c0f,0x2fffdd,0xdcfff6,0x4f9da0,0x06262b,0x2f6f74],
 [0x050607,0x15181a,0x262b2f,0x4a5358,0x39434a,0x101315,0x020303,0x7dffb0,0xe0ffec,0x3a4349,0x0c0e10,0x1c2124],
 [0x120b07,0x3a2a20,0xf2e2c6,0x8a5a34,0x7c3a14,0xb58a5c,0x0e0806,0xffa53a,0xfff0cf,0x6a3c1c,0x1a1410,0x9a6a40],
 [0x0c0706,0x2a1f1d,0x7e2d1a,0xc06a42,0x1c1a1b,0x3e150c,0x080403,0xff4a14,0xffd9b5,0x5a5552,0x120b0a,0x4d2a20],
 [0x080718,0x231c4e,0x34297a,0x8ce8d0,0x2fe0a0,0x171040,0x06051a,0x4dffb8,0xe4fff4,0xb48cff,0x100c2c,0x4b4098],
 [0x0b0708,0x1c1a20,0x17171e,0xb9bcc6,0xd3122e,0x0e0d12,0x050305,0xff2344,0xffd0d2,0xc8ccd6,0x100e14,0x2e2c36],
 [0x12061a,0x351440,0x861a72,0xf08ae0,0xff57d6,0x420c3c,0x0c0414,0xff49e0,0xffe0fa,0xc77bd6,0x1c0a22,0x74386c],
 [0x0c0f0c,0x2c332b,0x93a07e,0xc7cfb2,0xc9a13b,0x4c5644,0x0a0d0a,0xffd45a,0xfff7cf,0x8c7a48,0x181d18,0x636c55],
 [0x07121f,0x1c3a55,0xc3e7f7,0xffffff,0x2b70d2,0x5a93bf,0x061020,0x66ccff,0xe8fbff,0x7fb2d8,0x0d2440,0x5d8fb5],
 [0x0b0c08,0x24261c,0xc9e312,0x8d9a2a,0x15170f,0x5c6a10,0x080906,0xe4ff3c,0xfbffd9,0x3c4028,0x10120b,0x6a751f],
 [0x081420,0x24425e,0x78bdea,0xffffff,0xf6fbff,0x3a7cab,0x071220,0x9ff0ff,0xeffdff,0xcfe6f5,0x12304a,0x5a96bd],
 [0x060409,0x1c1626,0x1a1426,0x5a4a7c,0x6b2bd6,0x0d0916,0x030205,0x9a4dff,0xebdcff,0x7d63b0,0x0a0714,0x33274c],
 [0x0f0b04,0x2b2416,0xf5b51c,0xfff0b8,0x1d1a14,0xa86c08,0x0b0803,0xfff09a,0xfffbe6,0xffffff,0x1c1608,0x8f6a1c],
 [0x050a12,0x172334,0x1f3048,0x9db2c4,0xd3e0ea,0x101c2c,0x03070d,0x2ee6ff,0xdaffff,0x6c879c,0x0a1522,0x32475e],
 [0x080d0a,0x1c2f25,0x1f5238,0xcfc39c,0xf2e8cb,0x123424,0x050806,0xffdf74,0xfff8da,0xa98c4c,0x0c1711,0x3d6b50],
 [0x0a0a20,0x2a3060,0x2033c4,0xdfe6fa,0xfafcff,0x121b70,0x060614,0xff63aa,0xffe6f4,0xa4b2e4,0x0c1030,0x4a5cb8],
 [0x100c07,0x33291c,0xa88a5c,0xd8c398,0x4a3420,0x6a5434,0x0b0805,0xffb232,0xfff4d4,0x7d6236,0x1c150c,0x806a48],
 [0x120c24,0x40365a,0xe8e0fc,0xbfa8f5,0x6f35cc,0x9a86d0,0x0e0820,0x5f7dff,0xdce8ff,0xa87ce6,0xb9a4ff,0x756aa0],
 [0x0a1413,0x24403e,0x3a8f86,0xb7e0d4,0xc4703a,0x1c4f4a,0x06100f,0xffe3a4,0xfffaea,0xd08a50,0x0e2422,0x577f78],
 [0x0a0507,0x24121a,0x2c0f18,0x80404e,0xe51a44,0x180910,0x060204,0xff1744,0xffcdd6,0x8c2a40,0x16070c,0x4c1c2a],
 [0x1c1614,0x4a3f3a,0xf6f0e2,0xffffff,0xe79c86,0xcfc4b4,0x140f0e,0xffd79a,0xfffaf0,0xd99a80,0x3a2620,0xa8927e],
 [0x06090d,0x18212b,0x1f2a36,0x8296a8,0xb07a45,0x111820,0x030507,0x3ee8ff,0xe0fcff,0x5b6c7c,0x0b131b,0x39485a]
]
// These drives affect gameplay independently of optional high-detail geometry.
const hardware={
  'Second Dawn':{carry:.93,tip:'Spread the wings in flight. Release boost to coast.'},
  'Ironclad Prime':{tip:'LMB arcs a wrist grenade. Hold RMB for shoulder fire.'},
  Redshift:{tip:'Coast above 115 km/h to recharge faster.'},
  Landslide:{tip:'Heavy landings send a shockwave across the pavement.'},
  Overpulse:{tip:'Every third palm shot releases a double pulse.'},
  Deepglide:{carry:.86,tip:'Release Shift and hold W to glide at speed.'},
  Haymaker:{gauntlet:1.35,guard:.09,tip:'Punches hit 35% harder. Guard blocks 91% of damage.'},
  Starfall:{throttle:7.8,run:5.4,sprint:9.45,tip:'Reach full thrust faster. Sprint speed is 25% lower.'}
}
export const suits=manifest.map(([title,spec,cruise,boost,damage,charge,jet],i)=>({
 title,spec,cruise,boost,damage,charge,jet,color:finishes[i][7],
 throttle:4.1,run:6.9,sprint:12.6,carry:0,gauntlet:1,guard:.18,...hardware[title]
}))

// Panels are drawn in millimetres. Build a single indexed mesh per joint so
// even the intricate accessory packs are cheap to exhibit in the hangar.
const {sin,cos,PI,max,min,abs,exp}=Math
const TAU=2*PI
const clip=x=>max(0,min(1,x))
const v=(x,y,z)=>new T.Vector3(x,y,z)
const white=new T.Color(0xffffff)
const inks=index=>finishes[index].map((c,i)=>{
    const col=new T.Color(c)
    if(i===7||i===8)col.lerp(white,i===7?.06:.28).multiplyScalar(2.5)
    // Keep every slot distinct, so a repaint can find its vertices again.
    col.b+=i*.0004
    return col
})
// Swap the baked plate colours of a suit that has already been built.
const built=new Map()
export function repaint(index){
  const modules=built.get(index);if(!modules)return
  const fresh=inks(index)
  let mat=null,old=null
  for(const {mesh} of modules)mesh.traverse(m=>{
    const color=m.geometry?.attributes.color
    if(!color||!m.material?.userData.rgb)return
    mat=m.material;old=mat.userData.rgb
    const a=color.array
    for(let i=0;i<a.length;i+=3)for(let k=0;k<old.length;k++){
      const c=old[k]
      if(Math.abs(a[i]-c.r)<1.5e-4&&Math.abs(a[i+1]-c.g)<1.5e-4&&Math.abs(a[i+2]-c.b)<1.5e-4){fresh[k].toArray(a,i);break}
    }
    color.needsUpdate=true
  })
  if(mat)mat.userData.rgb=fresh
}
function panelSet(index){
  const rgb=inks(index)
  const mat=new T.MeshStandardMaterial({metalness:.64,roughness:.27,side:T.DoubleSide,vertexColors:true})
  mat.name='SteelGear'+index
  mat.userData.rgb=rgb
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      float peak=max(vColor.r,max(vColor.g,vColor.b));
      totalEmissiveRadiance+=vColor.rgb*smoothstep(1.05,1.8,peak);
    `)
  }
  const modules=[]
  function part(parent,s,offset,driver){
    const xyz=[],color=[],normals=[],ix=[]
    const mesh=new T.Mesh(new T.BufferGeometry(),mat)
    mesh.position.set(s*offset[0]*.001,offset[1]*.001,offset[2]*.001)
    mesh.name=mat.name
    mesh.castShadow=true
    function add(p,n,c){
      xyz.push(s*p.x*.001,p.y*.001,p.z*.001)
      normals.push(s*n.x,n.y,n.z)
      color.push(c.r,c.g,c.b)
    }
    function surface(c,a,b,d,e){
      const N=v(0,0,0).subVectors(b,a).cross(v(0,0,0).subVectors(d,a))
      if(N.lengthSq()<1e-8)return
      N.normalize()
      const i=xyz.length/3
      add(a,N,rgb[c]);add(b,N,rgb[c]);add(d,N,rgb[c])
      if(s>0)ix.push(i,i+1,i+2);else ix.push(i,i+2,i+1)
      if(e){add(e,N,rgb[c]);if(s>0)ix.push(i,i+2,i+3);else ix.push(i,i+3,i+2)}
    }
    // A convex inset face and three rings form the bevel and return edges.
    function plate(c,poly,z,depth,edge=3,tilt=0,axis=0){
      const center=poly.reduce(([a,b],[x,y])=>[a+x/poly.length,b+y/poly.length],[0,0])
      function map(x,y,h){
        const lift=z+h+tilt*(x-center[0])
        return axis===1?v(lift,y,x):axis===2?v(x,lift,y):v(x,y,lift)
      }
      const r=(f,h)=>poly.map(([x,y])=>map(x+(center[0]-x)*f,y+(center[1]-y)*f,h))
      const face=r(.075,0),lip=r(0,-depth*.18),rear=r(.025,-depth*.8),back=r(.08,-depth)
      const mid=map(...center,0),backMid=map(...center,-depth)
      for(let j=0;j<poly.length;j++){
        const k=(j+1)%poly.length
        surface(c,mid,face[j],face[k]);surface(edge,face[k],face[j],lip[j],lip[k])
        surface(5,lip[k],lip[j],rear[j],rear[k]);surface(edge,rear[k],rear[j],back[j],back[k])
        surface(c,backMid,back[k],back[j])
      }
    }
    // Ring, segmented collar or inset turbine with chamfered front edge.
    function ring(c,x,y,z,r,w,h,n=24,a=0,len=TAU,axis=0){
      function at(i,j,k){
        const angle=a+i*len/n
        const u=(r+j)*cos(angle),b=(r+j)*sin(angle)
        return axis===1?v(x+k,y+b,z+u):axis===2?v(x+u,y+k,z+b):v(x+u,y+b,z+k)
      }
      const wall=(color,i,j,k,l,m)=>surface(color,at(i,j,k),at(i+1,j,k),at(i+1,l,m),at(i,l,m))
      for(let i=0;i<n;i++){
        wall(c,i,-w,0,-w,-h);wall(c,i,-w,0,-w*.16,0)
        wall(c===7?8:3,i,-w*.16,0,0,-h*.15)
        wall(5,i,0,-h*.15,0,-h);wall(c,i,0,-h,-w,-h)
      }
      if(len<TAU)for(const e of [0,n])surface(3,at(e,-w,-h),at(e,0,-h),at(e,0,0),at(e,-w,0))
    }
    function done(){
      const g=mesh.geometry
      g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
      g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
      g.setAttribute('color',new T.Float32BufferAttribute(color,3))
      g.setIndex(ix)
      g.computeBoundingSphere()
      modules.push({mesh,parent,driver,s})
    }
    return {plate,ring,done}
  }
  return {part,modules,rgb,mat}
}

// The new fittings use the same local coordinates as the Blender anchors.
// At assembly time each moving unit rides out with its matching Titan panel.
// Drivers start from their rest transforms even after an interrupted swap.
function flightPack(index,{limbs,spine},part){
  const n=index-18
  // Each cross section runs from the leading edge to the trailing edge.
  const shapes=[
    [[-65,4],[-28,94],[97,115],[73,16],[11,-92],[-47,-62]],
    [[-82,69],[-36,96],[58,96],[80,69],[80,-52],[33,-93],[-61,-81],[-82,-39]],
    [[-52,-13],[-26,83],[108,148],[42,-31],[2,-111]],
    [[-65,54],[-5,101],[71,70],[75,-19],[19,-104],[-56,-49]],
    [[-61,26],[4,91],[87,139],[56,-25],[2,-103],[-46,-48]],
    [[-81,16],[-68,75],[-13,97],[59,85],[81,47],[71,-26],[38,-85],[-29,-89],[-74,-49]],
    [[-65,56],[-31,85],[102,111],[47,-32],[8,-117],[-23,-56]]
  ]
  const [capWidth,capDepth,cuffWidth,shinWidth,accent]=[
    [117,44,86,79,4],[147,79,109,91,4],[106,41,81,75,3],[126,58,96,81,9],
    [118,48,88,77,4],[129,59,94,83,9],[111,44,84,75,4]
  ][n]
  const profile=shapes[n]
  const resize=(h,w=1)=>profile.map(([x,y])=>[x*w,y*h])
  for(const limb of limbs){
    const {s}=limb
    // Keep each joint in one draw. A separate mesh is only required when
    // two stages on a joint physically move relative to one another.
    const mount=(joint,at,drive)=>{
      const back=joint===spine,cap=joint===limb.guard,boot=joint===limb.knee
      const end=back?1.11:cap?1.22:boot?.48:.98
      return part(joint,s,at,(m,side,k,state)=>{
        m.position.set(s*at[0]*.001,at[1]*.001,at[2]*.001)
        m.rotation.set(0,0,0)
        drive(m,k)
        const t=state.assembly
        if(t>0&&t<end){
          const u=T.MathUtils.smoothstep(t,0,.38)*(1-T.MathUtils.smoothstep(t,end-(cap?.46:boot?.45:.4),end))
          m.position.x+=s*u*(cap?.264:back?.12:boot?.07:.14)
          m.position.y+=u*(cap?.17:back?.08:boot?-.12:-.04)
          m.position.z+=u*(cap?.064:back?.28:boot?.19:.16)
          m.rotation.z+=s*u*(cap?-.67:back?-.14:boot?-.17:.26)
        }
      })
    }
    const cap=mount(limb.guard,[0,0,0],(m,k)=>{
      m.position.y+=k.hit*.026
      m.rotation.z=s*(.038*k.glide+.1*k.hit)
    })
    const side=(kit,c,xy,x,d,b=3,tilt=0)=>kit.plate(c,xy,x,d,b,tilt,1)
    side(cap,5,resize(1.05,1.26),capWidth-6,capDepth,1)
    side(cap,2,resize(.99,1.18),capWidth,capDepth*.52,3)
    const cuff=mount(limb.elbow,[0,-135,0],(m,k)=>{
      m.rotation.z=s*(.043*k.glide+.086*k.hit)
      m.rotation.x=-(.081+n*.009)*k.hit
      m.position.x+=s*.009*k.hit
    })
    side(cuff,2,resize(1.07,.77),cuffWidth,37,3,.057)
    const shin=mount(limb.knee,[0,-195,0],(m,k)=>{
      m.rotation.x=-(.064+.019*n)*k.glide
      m.rotation.z=s*.063*k.brake
    })
    side(shin,5,resize(1.33,.84),shinWidth-4,38,1,.04)
    side(shin,2,resize(1.25,.78),shinWidth,23,3,.04)
    for(const [joint,w] of [[shin,shinWidth],[cuff,cuffWidth]]){
      side(joint,accent,[[-27,37],[16,74],[36,50],[8,-51],[-10,-69]],w+4,10,5,.05)
      side(joint,7,[[-14,34],[-4,53],[10,32],[-9,-33]],w+7,7,7,.05)
    }
    if(n===0){
      // Manta. A pair of swept wings scissor out from under the dorsal
      // shells. The flexible trailing ribs open further into a bank.
      side(cap,accent,[[-61,1],[-29,68],[82,87],[34,62]],capWidth+4,11,3)
      for(let j=0;j<3;j++){
        const a=46-j*23
        side(cap,j===1?7:1,[[a,-1],[a+27,37],[a+43,41],[a+6,-21]],capWidth+7,17,1)
      }
      for(let j=0;j<2;j++){
        const {plate:p,done}=mount(spine,[138,423-j*76,154+j*22],(m,k)=>{
          const open=clip(k.glide+.19*k.hit+.18*k.brake)
          m.rotation.z=s*(-.95-.17*j+(.83-.12*j)*open)
          m.rotation.x=-.19-.26*k.brake
          m.rotation.y=-s*(.47-.23*open+.14*j)
          m.position.z+=open*.052
        })
        const length=j?319:438
        p(5,[[-32,37],[58,85],[length,-32],[length*.48,-90],[1,-74]],35,47,3)
        p(2,[[-21,28],[62,84],[length-8,-32],[length*.44,-56],[-3,-48]],44,30,3)
        p(9,[[20,42],[61,82],[length-10,-32],[length*.59,1]],48,19,3)
        p(4,[[length*.61,4],[length-4,-31],[length*.74,-21]],54,13,5)
        p(7,[[47,-38],[length*.82,-33],[length*.43,-45]],49,11,7)
        done()
      }
    }else if(n===1){
      // Citadel. Broad rescue pauldrons with recessed status lamps.
      side(cap,4,[[-95,42],[-41,94],[66,94],[91,66],[88,30],[-72,8]],capWidth+4,19,3)
      for(const [joint,w] of [[cap,capWidth],[cuff,cuffWidth],[shin,shinWidth]]){
        for(let i=0;i<3;i++){
          const y=5-i*21,l=joint===cap?61:27
          side(joint,1,[[-l,y],[l,y+3],[l-3,y-9],[-l+5,y-12]],w+11,15,3)
        }
      }
      const {plate:p,ring:r,done}=mount(spine,[131,401,155],(m,k)=>{
        m.rotation.z=-s*(.05+.24*k.brake+.12*k.hit)
        m.rotation.x=.1+.29*k.glide
        m.position.y+=.04*k.hit
      })
      p(1,[[-58,-123],[-58,79],[-24,120],[52,120],[76,78],[76,-121],[32,-148],[-39,-148]],72,97,5)
      p(2,[[-55,37],[-55,94],[-26,137],[48,137],[72,94],[72,34]],80,55,3)
      p(4,[[-55,72],[72,72],[72,51],[-55,51]],85,17,9)
      for(let j=0;j<4;j++){
        const y=23-j*23
        p(3,[[-42,y],[52,y],[56,y-17],[-43,y-17]],79,24,1)
      }
      r(1,9,-98,82,44,36,23,8)
      r(7,9,-98,86,33,8,11,8)
      p(8,[[-5,-92],[23,-92],[23,-104],[-5,-104]],89,9,7)
      done()
    }else if(n===2){
      // Comet. Twin variable-rake rudders, each with a stripe running
      // from its root right along the machined edge to the tip.
      side(cap,4,[[-41,-8],[11,82],[117,150],[38,12],[4,-34]],capWidth+5,16,3)
      side(cap,7,[[15,-5],[68,80],[48,31]],capWidth+8,12,7)
      for(let j=0;j<2;j++){
        const {plate:p,done}=mount(spine,[127+j*44,422-j*65,155+j*15],(m,k)=>{
          m.rotation.z=-s*(.15+.22*j+.45*k.brake)
          m.rotation.x=.28+.73*k.glide+.19*k.boost
          m.rotation.y=s*(.13*j-.12*k.hit)
        })
        const y=236-72*j
        p(2,[[-35,-73],[-20,112],[46,y],[63,y-2],[48,-114],[4,-154]],36,64,3)
        p(4,[[-17,114],[46,y-4],[33,26],[5,-77]],43,23,9)
        p(1,[[40,54],[55,y-5],[46,-99],[25,-128]],46,18,3)
        p(7,[[37,42],[51,y-16],[38,-68],[30,-94]],50,12,7)
        done()
      }
    }else if(n===3){
      // Warden. Hexagonal sockets and paired tracking vanes.
      for(const [joint,w,r] of [[cap,capWidth,69],[cuff,cuffWidth,49]]){
        joint.ring(9,w+8,7,0,r,10,16,6,.52,TAU,1)
        joint.ring(1,w+11,7,0,r-10,r-20,14,6,.52,TAU,1)
        joint.ring(7,w+13,7,0,r*.44,7,13,6,.52,TAU,1)
      }
      const {plate:p,ring:r,done}=mount(spine,[137,389,151],(m,k)=>{
        m.rotation.z=-s*(.12+.32*k.glide+.15*k.hit)
        m.rotation.x=.23*k.glide
        m.rotation.y=s*.18*sin(k.t*1.52)*k.glide
      })
      p(5,[[-42,-90],[-43,65],[2,129],[48,109],[58,14],[43,-83],[0,-137]],62,75,3)
      p(2,[[-39,86],[16,179],[60,158],[49,47],[1,-12]],58,54,9)
      p(9,[[39,71],[67,196],[79,198],[76,59]],42,32,1)
      p(7,[[58,147],[66,184],[74,184],[70,147]],46,10,7)
      for(let j=0;j<3;j++){
        r([1,9,7][j],4,4,73+j*4,[61,52,36][j],[31,8,11][j],23,6,.52)
      }
      for(let j=0;j<2;j++){
        const y=-73-j*21
        p(3,[[-29,y],[37,y],[32,y-9],[-23,y-9]],67,12,9)
      }
      done()
    }else if(n===4){
      // Prism. Three independently hinged ceramic facets per side.
      side(cap,4,[[-52,21],[59,104],[94,109],[47,-11],[13,-66]],capWidth+4,18,3)
      side(cap,7,[[-33,23],[75,96],[36,47]],capWidth+8,8,7)
      for(let j=0;j<3;j++){
        const {plate:p,done}=mount(spine,[134,399-j*29,157+j*24],(m,k)=>{
          m.rotation.z=-s*(.18+.31*j+(.22+.28*j)*k.glide+.1*k.hit)
          m.rotation.x=.23+.38*k.glide-.07*j
          m.rotation.y=-s*(.14+.27*k.brake)
        })
        const y=228-j*19
        p(5,[[-46,29],[-28,126],[21,y],[54,59],[6,-107]],29,41,3)
        p(2,[[-41,34],[-21,131],[18,y-5],[15,64],[4,-83]],32,20,3)
        p(4,[[21,y-2],[51,69],[10,-64]],34,21,9)
        p(7,[[17,150],[18,33],[7,-32]],38,15,7)
        done()
      }
    }else if(n===5){
      // Halcyon. Counter-rotating impellers in fixed nacelles. The fan
      // axis runs through the bearing so spin never shifts the casing.
      cap.ring(9,capWidth+8,8,0,79,17,24,16,0,TAU,1)
      cap.ring(1,capWidth+12,8,0,58,48,19,16,0,TAU,1)
      cap.ring(7,capWidth+15,8,0,43,6,12,16,0,TAU,1)
      const casing=mount(spine,[135,401,162],(m,k)=>{
        m.rotation.x=.22+.37*k.glide
      })
      casing.plate(2,[[-73,68],[-34,121],[42,121],[79,54],[57,-137],[4,-157],[-52,-132]],53,81,3)
      casing.ring(1,0,0,68,92,87,31,20)
      casing.ring(9,0,0,89,95,16,42,20)
      casing.ring(7,0,0,85,79,6,28,20)
      casing.done()
      const fan=mount(spine,[135,401,162],(m,k)=>{
        m.rotation.set(.22+.37*k.glide,0,k.rotor*s)
      })
      for(let j=0;j<8;j++){
        const point=(a,r)=>[cos(a+j*PI/4)*r,sin(a+j*PI/4)*r]
        fan.plate(j%2?3:4,[point(0,16),point(.17,70),point(.49,68),point(.29,17)],79,9,9)
      }
      fan.ring(2,0,0,90,25,22,25,12)
      fan.ring(8,0,0,92,12,10,12,12)
      fan.done()
    }else{
      // Eclipse. Low silhouette in cruise, split edges lift for braking.
      side(cap,1,[[-61,52],[108,111],[41,34],[-6,-15]],capWidth+6,25,3)
      side(cap,4,[[-43,36],[89,89],[17,38]],capWidth+9,13,9)
      for(let j=0;j<2;j++){
        const {plate:p,done}=mount(spine,[122+j*39,404-j*73,151+j*36],(m,k)=>{
          m.rotation.z=-s*(.47+j*.49+.5*k.brake+.18*k.hit)
          m.rotation.x=.26+.76*k.glide-.19*k.brake
          m.rotation.y=s*(-.33+.14*k.glide)
        })
        const x=j?147:87,y=j?155:191
        p(5,[[-52,-22],[-13,99],[x,y],[52,-35],[-9,-135]],37,49,1)
        p(2,[[-48,-17],[-14,84],[x-8,y-6],[25,-6],[-8,-106]],43,26,3)
        p(1,[[x,y],[41,-24],[-3,-112]],47,23,9)
        p(4,[[x-9,y-15],[28,-27],[7,-46]],50,13,9)
        p(7,[[-26,-17],[-9,66],[x-23,y-35],[6,42]],47,10,7)
        done()
      }
    }
    cap.done();cuff.done();shin.done()
  }
}

function buildAccessories(index,bones){
  const kit=panelSet(index)
  fitStock(index,bones,kit)
  return forge(index,bones,kit)
}
function fitStock(index,bones,kit){
  const {head,spine,limbs,hip}=bones
  const {part,modules}=kit
  const fitted=wardrobe20(index,bones,kit)
  if(index>=25)return rig30(index,bones,kit)
  if(index>=18){
    flightPack(index,bones,part)
    return modules
  }
  if(index>=15){
    // Compact hardpoints. The helmet, face, neck and primary armour belong
    // to the same Titan rig. Nothing swings across the optics or the jaw.
    for(const limb of limbs){
      const s=limb.s
      if(index===15){
        // Stratos — nested carbon flight surfaces under a ceramic fairing.
        const {plate:p,done}=part(spine,s,[153,405,123],(m,s,k)=>{
          m.rotation.z=s*(-.23-1.11*k.glide-.21*k.hit)
          m.rotation.x=.14+.67*k.glide
          m.position.z=.123+.035*k.glide
        })
        p(1,[[-35,3],[24,87],[56,84],[63,-158],[22,-190],[-22,-99]],47,58,3)
        p(2,[[-24,32],[11,85],[48,86],[45,-149],[11,-160],[-19,-87]],52,31,3)
        for(let j=0;j<2;j++){
          const h=196-j*57,x=24+j*39,z=46-j*15
          p(5,[[x-22,-59],[x-8,h-43],[x+20,h],[x+37,8],[x+8,-120]],z,21,3)
          p(2,[[x-15,-5],[x-5,h-33],[x+14,h-7],[x+23,37],[x+9,-58]],z+2,12,4)
          p(4,[[x-5,56],[x+9,h-42],[x+6,21]],z+5,9,5)
          p(7,[[x+15,72],[x+17,h-21],[x+21,88]],z+8,7,7)
        }
        done()
        const cuff=part(limb.elbow,s,[61,-137,0],(m,s,k)=>m.rotation.x=-.13*k.hit-.15*k.glide)
        cuff.plate(2,[[-56,19],[-21,66],[48,127],[40,-129],[-17,-108]],21,42,3,0,1)
        cuff.plate(4,[[-20,-56],[33,99],[22,-48],[1,-74]],24,9,3,0,1)
        cuff.done()
      }else if(index===16){
        // Onyx — pivoted three-layer pauldrons and a flush turbine cap.
        const {plate:p,ring:r,done}=part(limb.guard,s,[42,0,1],(m,s,k)=>{
          m.rotation.z=s*(.023+.18*k.glide+.16*k.hit)
          m.position.y=.006+k.hit*.032
        })
        for(let j=0;j<3;j++){
          const y=78-j*59,w=117-j*6,x=56+j*7
          p(5,[[-w,y],[-50,y+41],[53,y+38],[w,y+7],[w-13,y-56],[32,y-80],[-w+12,y-50]],x,54,1,0,1)
          p(2,[[-w+5,y],[-43,y+38],[36,y+34],[w-3,y],[w-15,y-38],[18,y-60],[-w+19,y-40]],x+4,18,3,.04,1)
          p(j===2?9:3,[[-w+18,y-38],[18,y-58],[w-14,y-36],[w-18,y-44],[15,y-68],[-w+20,y-45]],x+8,16,5,0,1)
        }
        r(1,84,5,1,63,29,25,24,0,TAU,1)
        r(9,94,5,1,53,8,7,24,0,TAU,1)
        r(7,96,5,1,42,4,7,24,0,TAU,1)
        done()
        const back=part(spine,s,[136,353,142],(m,s,k)=>m.rotation.x=.13+.33*k.glide)
        back.plate(1,[[-45,-73],[-37,134],[22,136],[47,-37],[13,-89]],60,73,3)
        for(let j=0;j<6;j++){
          const y=99-j*23
          back.plate(3,[[-31,y-3],[24,y+17],[26,y+4],[-33,y-16]],68,25,9)
        }
        back.done()
      }else{
        // Helios — paired ceramic heat exchangers unfold behind the shoulders.
        const {plate:p,ring:r,done}=part(spine,s,[128,399,147],(m,s,k)=>{
          m.rotation.z=s*(-.09-.44*k.glide-.19*k.hit)
          m.rotation.x=.38*k.glide
        })
        p(2,[[-32,93],[21,124],[67,54],[55,-49],[1,-148],[-31,-58]],54,77,9)
        r(1,9,23,61,64,33,23,16)
        r(10,9,23,78,56,12,28,16)
        r(7,9,23,81,39,13,16,24)
        for(let j=0;j<6;j++){
          const a=j*PI/3
          r(4,9,23,85,54,16,9,5,a,.71)
          r(8,9,23,89,29,9,4,4,a,.57)
        }
        done()
        for(let i=0;i<2;i++){
          const panel=part(limb.elbow,s,[60,-122,i*41-20],(m,s,k)=>{
            m.rotation.z=s*(.07-.22*k.hit)
            m.rotation.x=(i?1:-1)*(.18+.21*k.glide+.24*k.hit)
          })
          panel.plate(i?9:2,[[-27,48],[17,93],[30,-47],[4,-143],[-20,-58]],24,35,3,0,1)
          panel.plate(4,[[-10,38],[10,56],[4,-98],[-5,-55]],27,8,10,0,1)
          panel.done()
        }
      }
    }
    return modules
  }
  const orbit=[4,11].includes(index)
  if(orbit){
    const rings=index===4?1:2
    for(let j=0;j<rings;j++){
      const {ring,plate,done}=part(spine,1,[0,461,257+j*37],(m,s,k)=>{
        m.rotation.z=(j?-1:1)*k.t*(index===4?.38:1.55)
        m.rotation.x=(j?-1:1)*(.08+.55*k.glide+.17*k.hit)
        m.scale.setScalar(1+.15*k.hit+.07*k.boost)
      })
      const r=index===4?367:310-j*70,n=index===4?6:3+j*2
      for(let i=0;i<n;i++){
        const a=i*TAU/n,w=TAU/n
        ring(5,0,0,0,r,26,23,19,a,w*.92)
        ring(4,0,0,4,r-3,13,6,18,a+.04,w*.78)
        ring(7,0,0,6,r-16,6,7,18,a+.035,w*.67)
        ring(7,0,0,-24,r-15,7,5,18,a+.025,w*.7)
        ring(9,0,0,11,r+6,37,44,4,a+.02,w*.08)
      }
      ring(2,0,0,0,67,61,44,8);ring(7,0,0,4,43,9,10,12)
      plate(8,[[0,18],[-18,0],[0,-18],[18,0]],5,5)
      done()
    }
  }
  for(const limb of limbs){
    const {s,guard,elbow,knee}=limb
    // Frames along the pectoral crease and core. Use the same light colour as
    // the nozzles, without masking the core or changing the shot origin.
    if(index>0&&!fitted)paired(spine,[0,369,-199],null,(P,R)=>{
      if([4,5,11,14].includes(index)){
        const n=index===5?10:index===14?8:28
        const flare=index===4?94:index===11?88:82
        P(9,[[47,36],[129,101],[185,90],[165,48],[80,11]],9,-18,3,.43)
        P(4,[[68,30],[139,83],[176,81],[83,22]],7,-12,3,.43)
        R(1,0,0,-13,flare,32,-27,n,-1.47,2.94)
        R(9,0,0,-17,flare-4,10,-10,n,-1.45,2.90)
        R(7,0,0,-18,flare-19,5,-12,n,-1.2,2.4)
        if(index===5||index===14){
          for(let j=0;j<3;j++){
            const x=89+j*17
            P(1,[[x,-28],[x+11,-26],[x+18,5],[x+7,6]],(x-91)*.43-6,-16,3,.36)
          }
        }
      }else if([2,8,12].includes(index)){
        P(5,[[48,-45],[80,-65],[151,-35],[188,42],[156,68],[75,29]],-3,-34,3,.36)
        P(index===2?3:2,[[61,-31],[86,-50],[150,-28],[175,34],[154,53],[88,22]],-11,-23,9,.36)
        for(let j=0;j<3;j++){
          const x=92+j*15
          P(1,[[x,-29+j*5],[x+9,-25+j*5],[x+28,23+j*7],[x+19,22+j*7]],-22+j*6,-10,5,.36)
          P(7,[[x,-22+j*5],[x+5,-20+j*5],[x+22,15+j*7],[x+17,12+j*7]],-25+j*6,-8,7,.36)
        }
      }else{
        const extra=index===9||index===13
        const l=index===10?171:195
        P(index===6?1:9,[[32,62],[l,124],[l-12,80],[72,11]],8,-29,3,.46)
        P(index===6?7:4,[[52,57],[l-7,112],[l-23,91],[76,34]],2,-23,4,.46)
        if(extra||index===7||index===10){
          for(let j=0;j<2;j++){
            const y=j*26
            P(extra?3:5,[[49,-26-y],[149,27-y],[128,-4-y],[30,-55-y]],-7+7*j,-29,9,.31)
            P(7,[[67,-24-y],[133,12-y],[99,-12-y],[56,-34-y]],-13+7*j,-18,7,.31)
          }
        }
      }
    })
    // Structures retract under acceleration and extend in hover or hard braking.
    function paired(j,at,drive,build){
      const p=part(j,s,at,drive)
      build(p.plate,p.ring)
      p.done()
    }
    const yaw=(m,s,k)=>m.rotation.set(.02-.18*k.glide,s*(-.11-.19*k.glide),s*(.23*k.hit-.1*k.boost))
    const fold=(m,s,k)=>m.rotation.set(-.07-.35*k.glide+.08*k.hit,-s*.2,s*(-.23+.46*k.glide+.24*k.hit))
    if([1,3,7,9,13].includes(index)){
      // Different airfoils, spans, camber and articulated hinges for each family.
      const count=({1:1,3:1,7:2,9:5,13:4})[index]
      for(let j=0;j<count;j++){
        const factor=count>1?j/(count-1):0
        const len=({1:315,3:565,7:438,9:447,13:320})[index]*(1-factor*.32)
        const broad=({1:55,3:104,7:72,9:41,13:54})[index]
        const sweep=({1:1.26,3:.47,7:.74,9:1.09,13:1.33})[index]
        paired(spine,[100,421-j*18,220+j*24],(m,s,k)=>{
          const fan=({1:.32,3:.27,7:.54,9:1.42,13:1.08})[index]
          m.rotation.set(-.2*k.glide+factor*.24,-s*(.34-.28*k.glide+.08*k.boost),s*(
            sweep-fan*factor*(.65+.42*k.glide)-k.glide*.37-k.boost*.27+k.hit*.18+
            k.glide*sin(k.t*(index===9?4.7:2)+j*.66)*(.028+.086*factor)))
        },(P,R)=>{
          const l=len,w=broad
          P(5,[[-50,-37],[l*.49,-w],[l*.96,-w*.27],[l,6],[l*.56,w*.61],[40,58],[-45,42]],0,25)
          if(index===3){
            P(2,[[0,-5],[l*.27,-171],[l*.68,-63],[l,8],[150,62]],9,18)
            P(4,[[46,8],[l*.26,-140],[l*.6,-58],[l*.8,-12],[l*.31,11]],14,6,9)
            P(5,[[l*.29,-107],[l*.57,-57],[l*.38,-48]],19,7,1)
          }else{
            P(2,[[-21,-26],[l*.47,-w*.85],[l*.91,-w*.24],[l+5,7],[l*.38,w*.61],[14,45]],7,18)
            P(j%2?4:9,[[l*.21,-w*.47],[l*.5,-w*.75],[l*.9,-w*.24],[l*.42,-w*.03]],12,9)
          }
          P(7,[[31,26],[l*.45,w*.56],[l+2,7],[l*.7,6],[l*.43,w*.34],[38,16]],14,10,7)
          P(4,[[0,10],[l*.44,w*.54],[l-17,7],[l*.53,w*.15]],-26,4)
          R(1,0,0,19,45,38,47,10);R(7,0,0,23,27,6,6,12)
        })
      }
    }
    if(index===6){
      for(let j=0;j<3;j++){
        paired(spine,[68+j*34,462-j*6,211+j*19],(m,s,k)=>{
          m.rotation.set(-.12-.56*k.glide+.09*sin(k.t*4-j),-s*.1,s*(.04+j*.15+.67*k.glide+.19*k.hit))
        },(P)=>{
          const l=529-j*79
          P(2,[[-45,-18],[20,-l],[54,-l+72],[50,-22],[0,43]],0,16,5)
          P(5,[[13,-l+78],[47,-l+102],[39,-70],[-7,-87]],7,9)
          P(7,[[33,-l+137],[43,-l+145],[34,-98],[25,-133]],11,6,7)
        })
      }
    }
    if(index===5||index===8){
      paired(spine,[110,396,239],yaw,(P,R)=>{
        const boiler=index===8
        const r=boiler?106:82
        P(1,[[-r,-117],[-r+8,-154],[45,-176],[r,-97],[r,124],[51,171],[-56,157],[-r,87]],83,138)
        P(2,[[-r+10,-97],[12,-151],[r-15,-113],[r-10,87],[27,119],[-r+9,86]],102,42)
        for(let j=0;j<(boiler?6:3);j++){
          const y=boiler?-93+j*29:-83+j*44
          P(0,[[-42,y],[-40,y+21],[56,y+25],[49,y+4]],107,8,1)
          P(7,[[-29,y+4],[-28,y+15],[37,y+18],[36,y+7]],111,7,7)
        }
        R(5,0,111,113,r*.65,r*.57,77,12)
        R(7,0,111,117,r*.48,9,11,18)
        R(3,0,-164,0,r*.91,r*.26,42,12,0,TAU,2)
        R(7,0,-193,0,r*.69,10,18,16,0,TAU,2)
      })
    }
    if(index===14){
      paired(spine,[261,520,227],(m,s,k)=>{
        m.rotation.set(.19+k.glide*.74,-s*.16,s*(3.25*k.t+2.7*k.boost+1.4*k.hit))
      },(P,R)=>{
        R(1,0,0,7,148,34,48,36);R(4,0,0,13,139,14,9,36);R(7,0,0,13,123,6,14,36)
        R(2,0,0,21,49,43,56,12);R(7,0,0,26,30,9,14,12)
        for(let j=0;j<9;j++){
          const a=j*TAU/9
          const polar=(r,b)=>[r*cos(a+b),r*sin(a+b)]
          P(j%2?2:9,[polar(32,0),polar(112,.25),polar(123,.62),polar(43,.28)],0,16)
        }
      })
      paired(spine,[140,432,201],null,P=>P(1,[[-42,-31],[116,39],[141,96],[63,119],[-47,40]],6,51))
    }

    if(index===10){
      // Three independent lames overlap as the arm rises.
      for(let j=0;j<3;j++){
        paired(guard,[54,55-j*61,0],(m,s,k)=>{
          m.rotation.z=s*(.12+j*.09+.18*k.hit+.21*k.glide)
        },P=>{
          const w=129-j*7
          P(5,[[-w,2],[-w+33,-71],[w-18,-75],[w,1],[w-22,27],[-w+11,27]],101,46,3,0,1)
          P(2,[[-w+3,4],[-w+30,-52],[w-21,-53],[w-12,7],[20,23]],112,17,5,0,1)
          P(4,[[-w+27,-42],[w-20,-45],[w-11,-32],[-w+23,-31]],116,7,9,0,1)
          P(2,[[0,31],[109,2],[97,-61],[6,-54]],-w,22,3,.18)
        })
      }
      paired(hip,[123,28,8],fold,P=>{
        P(2,[[-49,16],[-16,-218],[94,-259],[56,-5]],91,39,3,0,1)
        P(5,[[-27,-57],[-7,-170],[65,-204],[51,-84]],103,22,9,0,1)
      })
    }
    if(index===2||index===12){
      const large=index===12
      paired(guard,[36,0,0],(m,s,k)=>{
        m.rotation.z=s*(.06+.21*k.hit-.1*k.glide)
      },(P,R)=>{
        const h=large?155:121,r=large?172:147,y=large?130:104
        P(5,[[-100,74],[-44,127],[128,99],[h,35],[h,-119],[81,-162],[-67,-87]],r,2*r)
        for(const z of [-1,1]){
          P(2,[[-86,66],[-39,119],[115,90],[h-9,28],[h-14,-103],[63,-128],[-53,-85]],z*(r+4),z*30,3)
          const plate=large?9:4
          P(plate,[[0,82],[109,76],[h-23,27],[h-34,-39],[8,-35]],z*(r+11),z*26,1)
          P(5,[[-49,-75],[64,-121],[h-16,-100],[h-16,-53],[51,-72]],z*(r+12),z*24,3)
          P(large?9:3,[[-40,-75],[71,-111],[h-19,-90],[h-20,-76],[64,-91]],z*(r+17),z*14,5)
          P(3,[[-78,63],[-32,106],[h-32,83],[63,80],[-22,86]],z*(r+11),z*24,5)
          for(let j=0;j<3;j++){
            const x=18+26*j
            P(7,[[x,-16],[x+10,-16],[x+23,40],[x+13,40]],z*(r+18),z*20,7)
          }
        }
        R(1,h+1,-28,0,y,y-9,63,large?8:12,0,TAU,1)
        R(2,h+6,-28,0,y-18,39,20,large?8:12,0,TAU,1)
        R(7,h+14,-28,0,y-55,9,23,large?8:12,0,TAU,1)
        if(large){
          P(2,[[-137,-25],[-139,88],[-22,118],[112,92],[114,-36]],158,67,3,0,2)
          for(let j=0;j<5;j++){
            const z=-90+j*40
            P(1,[[7,z],[107,z-9],[107,z+11],[0,z+23]],161,9,3,0,2)
          }
        }
      })
    }
    // A hard visor and rim remain attached to the head through all turns.
    if([1,3,6,7,8,9,10,12,13,14].includes(index))paired(head,[0,0,0],null,(P,R)=>{
      if(index===10){
        P(9,[[0,170],[68,199],[196,315],[160,216],[34,145]],-137,-18,3,.32)
        P(4,[[25,167],[117,219],[157,269],[98,196]],-146,-8,4,.32)
        P(5,[[12,187],[106,123],[122,159],[38,229]],-114,-77,9,.57)
      }else if(index===1||index===3||index===7||index===9||index===13){
        const lift=({1:88,3:22,7:41,9:116,13:142})[index]
        const span=({1:91,3:157,7:186,9:107,13:65})[index]
        P(2,[[-41,83],[span,127+lift],[span*.6,163+lift],[-37,177]],110,36,3,.1,1)
        P(4,[[-22,104],[span*.83,151+lift],[-28,163]],115,16,5,.1,1)
        P(7,[[-14,115],[span*.6,142+lift],[-14,136]],119,12,7,.1,1)
        if(index===13)P(3,[[-2,210],[71,180],[53,317],[4,271]],-80,-63,4,.21)
      }else if(!fitted){
        P(1,[[0,92],[89,95],[105,153],[0,166]],-147,-65,3,.27)
        P(7,[[0,115],[94,126],[84,138],[0,126]],-152,-20,7,.27)
      }
      R(1,107,105,6,39,35,28,12,0,TAU,1)
      R(7,112,105,6,29,6,12,12,0,TAU,1)
    })
    if(!fitted&&(index===5||index===8||index===12))paired(head,[0,0,0],null,(P,R)=>{
      P(5,[[0,13],[53,13],[68,67],[2,89]],-152,-59,3,.22)
      R(1,69,55,-123,32,28,49,12,0,TAU,1)
      R(9,74,55,-123,24,7,14,12,0,TAU,1)
      for(let j=0;j<3;j++){
        const y=30+j*13
        P(1,[[2,y],[41,y],[43,y+8],[2,y+8]],-156,-18,5,.22)
      }
    })
    if(index>0)paired(elbow,[0,-118,0],(m,s,k)=>{
      m.rotation.z=s*(.06*k.glide+.17*k.hit)
      m.position.x=s*(.008*k.glide+.019*k.hit)
    },(P,R)=>{
      if(orbit||index===5||index===14){
        const n=index===14?8:22
        R(2,105,0,0,86,42,42,n,0,TAU,1)
        R(3,111,0,0,72,9,10,n,0,TAU,1)
        R(7,116,0,0,60,8,15,n,0,TAU,1)
        R(7,106,0,0,28,21,24,9,0,TAU,1)
      }else if([2,8,12].includes(index)){
        const h=index===12?150:120
        if(index===12){
          // Atlas has an offset, sprung cuff. The carriage spans the gap through extension.
          P(1,[[-48,55],[47,50],[55,-26],[23,-74],[-37,-63]],106,78,3,0,1)
          P(5,[[-56,26],[-47,65],[56,64],[56,5],[19,-27],[-49,-24]],98,34,3,0,1)
        }
        P(2,[[-90,42],[-41,118],[66,108],[107,45],[93,-73],[0,-151],[-83,-99]],h,57,3,0,1)
        P(5,[[-61,19],[-31,85],[54,67],[78,40],[41,-77],[0,-96],[-47,-55]],h+8,15,3,0,1)
        for(let j=0;j<4;j++){
          const y=-52+j*28
          P(7,[[-32,y],[48,y],[54,y+9],[-33,y+12]],h+13,11,7,0,1)
        }
      }else{
        const l=index===10?226:index===3?192:143
        P(2,[[-34,-127],[-62,29],[17,105],[109,l],[77,-14]],93,31,3,.22,1)
        P(4,[[-25,-88],[-44,23],[9,73],[67,l*.72],[41,3]],98,9,5,.22,1)
        P(7,[[34,-26],[73,l*.48],[58,l*.52],[15,3]],105,12,7,.22,1)
      }
    })
    if(index>0&&index!==4&&index!==11)paired(knee,[0,-190,0],null,(P,R)=>{
      const h=[1,3,7,13].includes(index)?189:113
      P(5,[[-43,-138],[-36,83],[29,120],[h,87],[73,-57]],92,39,3,.14,1)
      P(2,[[-32,-110],[-23,58],[11,101],[h-14,81],[63,-32]],97,12,3,.14,1)
      P(7,[[-15,-57],[h*.76,61],[h*.78,72],[11,13]],104,11,7,.14,1)
    })
  }
  return modules
}

// Arc patterns on active gauntlets. Flight exhaust is attached in hero.js.
const drives=[
  [3,0,.2,.11,11],[2,1.3,.04,.16,18],[6,0,.31,.23,7],
  [2,-.4,.15,.25,-11],[4,.3,.49,.19,7],[3,2,.22,.21,13],
  [1,.75,.19,.12,-13],[4,-1.7,.1,.11,23],[6,.2,.4,.14,-17],
  [5,2,.09,.13,11],[2,.06,.12,.41,18],[3,-2.5,.11,.21,-18],
  [8,0,.28,.14,6],[4,-.78,.13,.22,19],[7,.98,.12,.08,-24],
  [5,-2.14,.36,.086,26],[4,.74,.49,.30,-8],[8,1.07,.28,.126,15],
  [2,-.63,.32,.32,-7],[6,.16,.09,.38,9],[3,2.32,.08,.102,28],
  [4,-1.16,.41,.13,-13],[6,-.54,.48,.17,16],[8,1.91,.15,.092,-19],[3,-1.69,.23,.23,-12], [7,1.73,.11,.14,18], [5,-.32,.19,.32,-24]
]
function ribbonsGeometry(){
  const p=[],indices=[]
  for(let i=0;i<8;i++){
    for(let j=0;j<=32;j++){
      const n=p.length/3
      p.push(-1,j/32,i,1,j/32,i)
      if(j<32)indices.push(n,n+1,n+2,n+1,n+3,n+2)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setIndex(indices)
  return geo
}
function driveFx(rig){
  const geometry=ribbonsGeometry()
  const t={value:0},tint={value:new T.Color()},shape={value:new T.Vector4()},rate={value:1}
  function material(){
    const material=new T.ShaderMaterial({
      uniforms:{t,tint,shape,rate},
      transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
      vertexShader:`
       uniform vec4 shape;
       uniform float t,rate;
       varying vec3 v;
       void main(){
         float side=position.x, x=position.y, lane=position.z;
         float count=shape.x;
         float pulse=t*rate;
         vec3 p;
         float angle=(lane+x*.82)*6.283185/count+pulse*.41;
         float q=.5+.5*sin(pulse*.9+lane*2.);
         float taper=sin(x*3.141593);
         float drum=sin(angle*(2.+floor(count*.6))-pulse);
         float radius=.108*(.74+.28*q+.22*shape.z*drum)+side*(.012+.033*shape.w)*(.53+.47*taper);
         p=vec3(radius*cos(angle),radius*sin(angle),-.038-q*.037-.017*x*shape.y);
         v=vec3(side,.98+.91*q,.22+.78*taper);
         if(lane>=count)p=vec3(0.);
         gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
       }`,
       fragmentShader:`
         uniform vec3 tint;
         varying vec3 v;
         void main(){
           // Covered MSAA samples on narrow ribbons may extrapolate past
           // the edge. An additive plume must never subtract from the sky.
           float fade=max(0.,1.-v.x*v.x)*max(v.y,0.)*clamp(v.z,0.,1.);
           gl_FragColor=vec4(mix(tint,vec3(1.),.14*clamp(v.z,0.,1.)),fade);
         }`
    })
    material.name='Drive ribbons'
    return material
  }
  const arc=material()
  function attach(parent,material){
    const mesh=new T.Mesh(geometry,material)
    mesh.visible=false
    mesh.frustumCulled=false
    parent.add(mesh)
    return mesh
  }
  const hands=[]
  for(const palm of rig.palms)hands.push(attach(palm,arc))
  return {set(i){
    const [count,winding,wave,width,speed]=drives[i]
    tint.value.setHex(suits[i].color)
    shape.value.set(count,winding,wave,width)
    rate.value=speed
  },update(time,fire,left,dual,hit,fist){
    t.value=time
    for(let i=0;i<hands.length;i++){
      const m=hands[i]
      m.visible=fire>.04&&(dual||i===left)
      if(!m.visible)continue
      // The leading edge of a closed hand is the knuckle row. A palm
      // discharge keeps the original emitter origin and forward axis.
      if(fist){
        m.position.set(0,-.045,.025)
        m.rotation.x=-PI*.5
        m.scale.setScalar(.29+.21*fire+.21*hit)
      }else{
        m.position.set(0,0,0)
        m.rotation.x=0
        m.scale.setScalar(.28+.62*fire+.82*hit)
      }
      m.rotation.z=(i?-1:1)*time*rate.value*.18
    }
  }}
}

// A pose set per suit: left/right arm pitch, outward opening, elbow bend,
// knee differential, shoulder roll, oscillation, release arc and recoil.
// These describe a whole motion (wind-up, transfer, return) rather than a tint.
const movement=[
  [ .06, .04, .02, .04, .05, .02, 3.2, .08, .03],
  [-.17,-.22,-.16,-.10, .02,-.05, 6.8,-.12, .04],
  [ .35, .28, .09, .43, .16, .03, 2.8, .14, .16],
  [ .86,-.18,-.08, .09, .21, .19, 3.9, .18, .07],
  [ .23, .23, .36, .34, .18, .02, 3.5, .26, .08],
  [-.12,-.12, .23, .11, .26,-.04, 2.4,-.17, .11],
  [-.25, .46,-.05, .61, .22,-.23, 3.3, .11, .05],
  [ .02, .02, .55, .07, .08, .06, 5.3,-.25, .05],
  [ .38, .43, .01, .59, .12, .01, 4.5, .24, .20],
  [ .02, .14, .26, .16, .27, .14, 2.9,-.21, .07],
  [ .52,-.09, .04, .52, .33, .24, 4.4, .19, .09],
  [ .58, .63, .18, .07, .04,-.11, 6.1,-.28, .06],
  [ .12, .11, .11, .73, .14,-.03, 2.6,-.13, .22],
  [-.18, .42, .11, .03, .17,-.16, 5.6, .28, .08],
  [ .20,-.16, .29, .21, .32, .09, 6.8,-.14, .13],
  [-.23,-.24, .12, .14, .17,-.14, 7.7, .23, .046],
  [ .45, .29, .20, .58, .24, .08, 2.7,-.14, .154],
  [ .16, .46, .42, .25, .16,-.09, 4.1, .25, .088],
  [ .03, .04, .63, .18, .07, .01, 2.2,-.19, .053],
  [ .48, .55, .14, .62, .29, .06, 2.5, .15, .203],
  [-.11,-.18,-.07, .02, .12,-.07, 8.3, .11, .049],
  [ .19, .48, .24, .33, .28,-.15, 3.8,-.25, .122],
  [ .27, .09, .38, .11, .19, .13, 5.2, .22, .074],
  [ .31, .33, .19, .48, .11, .02, 4.7,-.09, .136],
  [ .64,-.22, .02, .22, .26, .21, 3.1,-.28, .065],
  [.17,.21,.65,.16,.13,.087,3.54,.21,.124], [.43,.56,.18,.41,.13,.18,4.35,-.18,.19]
]
export function suitRig(rig){
  const {spine,head,limbs}=rig
  const packages=new Map(),jets=driveFx(rig)
  const k={t:0,glide:0,boost:0,hit:0,rotor:0,brake:0}
  let idx=-1,parts=[],recovery=0,flight=0
  function set(index){
    if(idx===index)return
    for(const {mesh,parent} of parts)parent.remove(mesh)
    idx=index
    if(!packages.has(index)){packages.set(index,buildAccessories(index,rig));built.set(index,packages.get(index))}
    parts=packages.get(index)
    for(const {mesh,parent} of parts)parent.add(mesh)
    recovery=flight=k.rotor=k.brake=0
    jets.set(index)
    build(index,rig)
  }
  function pose(state,dt){
    if(idx<0)set(0)
    const {time:t=0,fly=0,speed=0,boost=0,phase=0,action='idle',fire=0}=state
    const [left,right,open,bend,knee,roll,freq,sweep,kick]=movement[idx]
    const posed=state.statue||state.showcase
    const inAir=posed?0:clip(+fly)
    const beat=sin(t*freq)
    const active=/^(pulse|beam|flame|salvo|chest|shock|fracture|punch|cross|uppercut|parry|kick|slam)$/.test(action)
    const contact=clip(phase)
    const wind=active?sin(PI*min(1,contact*2.7)):0
    const release=active?sin(PI*clip((contact-.21)/.79)):0
    const cycle=active?clip(max(wind,release)):0
    const fist=action==='punch'||action==='cross'||action==='uppercut'
    const solo=action==='pulse'||fist
    const palm=solo||/^(beam|flame|fracture|shock)$/.test(action)
    const attack=posed?0:max(fire,cycle)
    // The trigger alternates, but the melee clip determines which fist leads.
    const hand=fist?(action==='cross'?0:1):action==='parry'?1:action==='pulse'||fire?state.hand|0:0
    const strength=clip(.31+speed*.021+.33*boost)
    const ease=Math.min(.09,Math.max(0,dt||0))
    recovery=posed?0:max(attack,recovery*exp(-ease*16))
    flight=posed?0:flight+(inAir*strength-flight)*(1-exp(-ease*11))
    const clean=1-clip(max(recovery,state.dive||0,abs(sin((state.flip||0)*.5)),abs(sin((state.roll||0)*.5))))
    const sail=flight*clean*inAir*(action==='sweep'?1-clip(phase*6)*clip((1-phase)*9):1)
    k.t=t;k.glide=posed?(state.statue?.02:.13):flight;k.boost=boost;k.hit=recovery
    if(idx>=18){
      const braking=clip(max(state.arrest||0,abs(state.drift||0),state.airReturn||0))
      k.brake=posed?0:k.brake+(braking-k.brake)*(1-exp(-ease*16))
      // Integrate speed rather than multiplying the animation clock by it.
      if(idx===26)k.rotor=(k.rotor+ease*(.28+24*k.hit))%TAU
      if(idx===23)k.rotor=state.statue?0:(k.rotor+ease*(.52+flight*(3.25+3.1*boost)))%TAU
    }
    for(const {mesh,driver,s} of parts)driver?.(mesh,s,k,state)
    jets.update(t,palm||fire?recovery:0,hand,!solo,release,fist)
    if(posed)return
    // Keep the head aimed forward even as the torso banks and recoils.
    const recoil=kick*(release-.38*wind)
    const bank=sail*(roll+.23*open*beat)
    spine.rotation.z+=bank
    spine.rotation.y+=sweep*(hand===0?1:-1)*(.44*wind-.25*release)
    spine.rotation.x+=recoil
    head.rotation.z-=bank*.66
    head.rotation.x-=recoil*.53
    for(let i=0;i<limbs.length;i++){
      const {arm,thigh,knee:shin,elbow,wrist,s}=limbs[i]
      const flap=sin(freq*t+s*1.5)
      // Keep the emitted arc level. Each suit changes how the wrist locks,
      // which shoulder leads the opening and how the knees counterbalance.
      if(action==='sweep'&&idx!==0){
        const openArm=sin(PI*clip((contact-.062)/.165))
        const settle=sin(PI*clip((contact-.865)/.135))
        const spin=sin(PI*clip((contact-.18)/.714))
        const drive=i?right:left
        arm.rotation.x+=drive*(.37*openArm-.68*settle)
        arm.rotation.z+=s*(sweep*openArm+.73*open*settle)
        elbow.rotation.x+=bend*(.25*openArm+.64*settle)
        wrist.rotation.y+=s*(drive*settle+sweep*spin)
        wrist.rotation.z+=s*open*spin*sin(freq*contact*1.65)
        thigh.rotation.x+=knee*spin*(.38+s*.56)
        shin.rotation.x-=knee*spin*(.77+.28*sin(freq*contact+s))
      }
      const flex=sail*knee*(.41+.38*flap+.19*s)
      const wave=sail*(.07*beat+open*.26*flap)
      thigh.rotation.x+=flex
      shin.rotation.x-=flex*1.3
      arm.rotation.x+=sail*(i?right:left)+wave*.41
      arm.rotation.z+=s*(sail*open+wave)
      elbow.rotation.x+=bend*sail*(.89+.19*flap)
      if(attack>0){
        const amplitude=sweep*(wind-.48*release)
        const lead=hand===i?1:.6
        arm.rotation.z+=s*amplitude*lead
        arm.rotation.x+=recoil*lead
        elbow.rotation.x+=.62*wind*bend-.42*recoil
        wrist.rotation.y+=amplitude*.43*s

        // Per-drive sequencing. Vary the support arm and wrist path most so
        // the extended palm still tracks the crosshair at full extension.
        const returnArc=sin(PI*clip((contact-.53)/.47))
        const support=solo&&hand!==i?1:.19
        const follow=release*support,rev=wind*support
        switch(idx){
          case 0: elbow.rotation.x+=.19*rev;break
          case 1: arm.rotation.z-=s*.29*follow;elbow.rotation.x+=.43*rev;break
          case 2: arm.rotation.x+=.38*rev;elbow.rotation.x+=.5*follow;break
          case 3: arm.rotation.z+=s*(.53*rev-.18*follow);break
          case 4: wrist.rotation.z+=s*.78*cycle;arm.rotation.z+=s*.34*follow;break
          case 5: elbow.rotation.x+=.49*follow;arm.rotation.x-=.33*follow;break
          case 6: arm.rotation.x+=.64*rev;arm.rotation.z-=s*.23*follow;break
          case 7: arm.rotation.z+=s*.57*follow;elbow.rotation.x-=.12*rev;break
          case 8: elbow.rotation.x+=.64*rev+.25*returnArc;break
          case 9: arm.rotation.z+=s*.41*rev;wrist.rotation.z+=s*.66*release;break
          case 10: arm.rotation.x+=.64*rev-.36*follow;wrist.rotation.z+=s*.5*wind;break
          case 11: elbow.rotation.x+=.21*release*sin(TAU*contact*3);break
          case 12: arm.rotation.x+=.31*follow;elbow.rotation.x+=.7*rev+.41*follow;break
          case 13: wrist.rotation.y-=s*.57*wind;arm.rotation.z+=s*.41*follow;break
          case 15: arm.rotation.z+=s*.37*rev;elbow.rotation.x+=.22*returnArc;wrist.rotation.z-=s*.66*follow;break
          case 16: arm.rotation.x+=.34*rev;elbow.rotation.x+=.57*rev+.25*returnArc;wrist.rotation.z+=s*.18*follow;break
          case 17: arm.rotation.z+=s*(.55*follow-.34*rev);wrist.rotation.y+=s*.42*returnArc;break
          case 14: arm.rotation.z+=s*.22*follow*sin(2*TAU*contact);wrist.rotation.z+=1.2*s*release;break
          case 18: arm.rotation.z+=s*(.47*follow+.26*rev);elbow.rotation.x-=.15*follow;break
          case 19: arm.rotation.x+=.23*rev;elbow.rotation.x+=.64*rev+.34*follow;wrist.rotation.z+=s*.24*returnArc;break
          case 20: arm.rotation.x-=.42*follow;wrist.rotation.y+=s*(.35*wind-.21*returnArc);break
          case 21: arm.rotation.z+=s*(.39*rev-.18*follow);elbow.rotation.x+=.38*follow;break
          case 22: wrist.rotation.z+=s*(.43*wind-.52*release);arm.rotation.z+=s*.32*follow;break
          case 23: elbow.rotation.x+=.37*rev+.19*returnArc;wrist.rotation.z+=s*.56*cycle;break
          case 25: arm.rotation.z+=s*.32*follow;elbow.rotation.x-=.22*rev;break
          case 26: wrist.rotation.z+=s*.25*follow;arm.rotation.x+=.32*rev;break
          case 24: arm.rotation.z-=s*.29*rev;arm.rotation.x+=.54*follow;wrist.rotation.y-=s*.31*release;break
        }
      }
    }
  }
  return {set,pose}
}
