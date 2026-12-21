// Adapted for IRONCLAD from AEGIS by Mnilax · https://github.com/Mnilax/aegis · https://x.com/mnilax · LICENSE
import * as THREE from 'three'
import {bridgeDemolition} from './bridges.js'
function texture(size, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  // Both asphalt canvases are read back for deterministic surface grain.
  const ctx = canvas.getContext('2d',{willReadFrequently:size>=512})
  paint(ctx, size)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  return map
}

export function roadTexture(random, bridge = false) {
  const map = texture(bridge ? 512 : 1536, (ctx, n) => {
    const s = bridge ? 18 : 104
    const rect = (x, y, w, h, c) => {
      ctx.fillStyle = c
      ctx.fillRect(x, y, w, h)
    }
    ctx.scale(n / s, n / s)
    rect(0, 0, s, s, '#44474c')
    function street() {
      for (const lane of [-6, -2, 2, 6]) {
        for (const wheel of [-.86, .86]) {
          for (let i = 0; i < 9; i++) {
            rect(lane + wheel - .6 + random() * .65, 0, .65, s, '#080c1410')
          }
        }
      }
      const stop = bridge ? 0 : 10
      for (const side of [-1, 1]) {
        rect(side * .15 - .06, stop, .12, s - 2 * stop, '#eaba64')
        rect(side * 7.65 - .08, stop, .16, s - 2 * stop, '#cac8be')
        for (let y = stop + 1; y < s - stop; y += 6) {
          rect(side * 4 - .085, y, .17, 2.8, '#d1d2cc')
        }
        if (bridge) continue
        for (let y = 21; y < s - 17; y += 24) {
          // storm drains
          rect(side * 8.3 - .36, y, .72, .95, '#27292e')
          for (let k = 1; k <= 5; k++) rect(side * 8.3 - .33, y + .15*k, .66, .036, '#777a7d')
        }
        for (let k = 0; k < 4; k++) rect(side * (8.1 + k * .2) - .12, stop, .24, s - 2*stop, '#12182c2a')
      }
      if (bridge) return
      for (const y of [10.2, s - 13.8]) {
        for (let x = -7.8; x < 8; x += 1.05) rect(x, y, .58, 3.6, '#d4d3c9')
      }
      for (const turn of [0, 1]) {
        ctx.save()
        if (turn) {ctx.translate(0, s); ctx.rotate(Math.PI)}
        rect(.18, s-15.35, 7.5, .38, '#e5e1d5')
        for (const x of [2, 6]) {
          rect(x-.11, s-25, .22, 4, '#d3d0c8')
          ctx.fillStyle = '#d3d0c8'
          ctx.beginPath()
          ctx.moveTo(x, s-19)
          ctx.lineTo(x-.65, s-21.5)
          ctx.lineTo(x+.65, s-21.5)
          ctx.fill()
        }
        ctx.restore()
      }
    }
    if (bridge) {
      ctx.translate(9, 0)
      street()
      ctx.translate(-9, 0)
      rect(0, 0, s, .08, '#242833')
    } else {
      for (let i = 0; i < 4; i++) {
        street()
        ctx.translate(s, 0)
        ctx.rotate(Math.PI * .5)
      }
      rect(9,9,86,86,'#9a9996')
      rect(9.22,9.22,85.56,85.56,'#797b7c')
      for (let x = 0; x < 38; x++) for (let y = 0; y < 38; y++) {
        const g = 145 + Math.floor(random() * 16)
        rect(9.26+x*2.25,9.26+y*2.25,2.215,2.215,'rgb('+ (g+3)+','+ (g+2)+','+g+')')
      }
      for (let i = 0; i < 4; i++) {
        rect(9.8, 9.8, 3.5, .6, '#c09a5c')
        for (let k = 0; k < 28; k++) {
          const x = 1 + random()*6, y = 19 + random()*65
          rect(x, y, .2 + random()*1.3, .2+random()*2.5, '#12152419')
        }
        ctx.translate(s, 0)
        ctx.rotate(Math.PI * .5)
      }
    }
    const pixels = ctx.getImageData(0, 0, n, n)
    for (let i = 0; i < pixels.data.length; i += 4) {
      const f = (random()-.5) * 23
      pixels.data[i] += f; pixels.data[i+1] += f; pixels.data[i+2] += f
    }
    ctx.putImageData(pixels, 0, 0)
  })
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  if (!bridge) map.repeat.set(16,7)
  return map
}

export function leafTexture(random) {
  // A translucent edge made from overlapping clusters, with the interior
  // deliberately opaque to retain depth cues between neighbouring trees.
  return texture(256, (c, n) => {
    const clusters = []
    for (let i = 0; i < 115; i++) {
      const a = random()*Math.PI*2, r = Math.sqrt(random())*96
      clusters.push([128 + r*Math.cos(a), 134+r*Math.sin(a)])
    }
    clusters.sort((a,b)=>b[1]-a[1])
    for (const [x,y] of clusters) {
      const value = Math.floor(80+100*(1-y/n)+random()*65)
      c.fillStyle = 'rgb('+value+','+value+','+value+')'
      c.beginPath(); c.arc(x, y, 12+random()*6, 0, 6.29); c.fill()
      for (let j = 0; j < 60; j++) {
        const a = random()*6.29, r = Math.sqrt(random())*24
        c.fillStyle = random()<.43?'#ffffff6c':'#070d1944'
        c.fillRect(x+Math.cos(a)*r,y+Math.sin(a)*r, 1+random()*4, 1+random()*4)
      }
    }
  })
}
export function span(scene,group,paint,stone){
 const objects=[],bridges=[],pools=[],matrix=new THREE.Matrix4(),pos=new THREE.Vector3(),quat=new THREE.Quaternion(),size=new THREE.Vector3(),color=new THREE.Color(),euler=new THREE.Euler(),up=new THREE.Vector3(0,1,0)
 const pool=(geo,mat,shadows=true)=>{let p={geo,mat,shadows,data:[],tint:[]};pools.push(p);return p}
 const solid=new THREE.MeshLambertMaterial(),cube=new THREE.BoxGeometry()
 const box=pool(cube,solid),glow=pool(cube,new THREE.MeshBasicMaterial()),frame=pool(cube,solid)
 const bridgeRoad=pool(new THREE.PlaneGeometry().rotateX(-Math.PI/2),new THREE.MeshLambertMaterial({map:roadTexture(()=>.42,true)}))
 const edgeTrim=null,orb=null
  function object(x,y,z,w,h,d,kind) {
    const obj = {x,y,z,w,h,d,kind,dead:false,parts:[],id:-objects.length-1}
    objects.push(obj)
    if (kind==='bridge') bridges.push(obj)
    return obj
  }
  // Moving cars and curb decorations use some of the same meshes. Separate
  // the largest shared pools so a traffic update no longer resends thousands
  // of static railings, lamp parts and storefront props to the GPU.
  function put(type, owner, x,y,z,w,h,d,tint, rot=null) {
    // A collapsing truss updates a narrow range of bridge slots every frame.
    // Keep these ranges separate from lamps, pavement and car bodies.
    if(owner?.kind==='bridge'&&(type===box||type===glow))
      type=type.bridge??(type.bridge=pool(type.geo,type.mat,type.shadows))
    if(owner?.moving&&(type===box||type===edgeTrim||type===orb||type===glow))
      type=type.live??(type.live=pool(type.geo,type.mat,type.shadows))
    const i = type.data.length/16
    matrix.compose(pos.set(x,y,z),rot || quat.identity(),size.set(w,h,d))
    matrix.toArray(type.data,16*i)
    color.set(tint).toArray(type.tint,i*3)
    if (owner) owner.parts.push({type,i})
  }
  const rot = (rx,ry,rz) => quat.setFromEuler(euler.set(rx,ry,rz,'YXZ'))
  function beam(owner,x,y,z,X,Y,Z,diameter,tint,type=box) {
    pos.set(X-x,Y-y,Z-z)
    const length = pos.length()
    const direction = quat.setFromUnitVectors(up,pos.normalize())
    put(type,owner,(x+X)/2,(y+Y)/2,(z+Z)/2,diameter,length,diameter,tint,direction)
  }
  function makeBridge(x) {

    const steel = 0x435162, pale = 0xddd3b9
    const roadHeight = z=>15*Math.min(1, Math.max(0, (188-Math.abs(z))/116))
    for(const side of [-1,1]) {
      for(let i=0;i<30;i++) {
        const a = side*(i<9?i*8:72+(i-9)*116/21)
        const b = side*(i<9?i*8+8:72+(i-8)*116/21)
        const z = (a+b)*.5, h = roadHeight(z), dz = Math.abs(a-b)
        const tilt = -Math.atan((roadHeight(b)-roadHeight(a))/(b-a))
        const len = Math.hypot(b-a,roadHeight(b)-roadHeight(a))
        const span = object(x,h-1,z,20,2,dz,'bridge')
        span.paint=paint
        span.slope = (roadHeight(b)-roadHeight(a))/(b-a)
        put(frame,span,x,h-1.04,z,20,1.91,len+.08,steel,rot(tilt,0,0))
        put(bridgeRoad,span,x,h+.022,z,18,1,len+.055,0xffffff,rot(tilt,0,0))
        for(const sign of [-1,1]) {
          const edge = x+sign*9.42
          put(box,span,x+sign*.16,h+.045,z,.145,.012,len+.025,0xe9aa3e,rot(tilt,0,0))
          put(box,span,x+sign*4,h+.045,z,.18,.012,len*.51,0xe5e4d9,rot(tilt,0,0))
          put(box,span,edge,h+.32,z,1.12,.65,len+.04,pale,rot(tilt,0,0))
          put(box,span,edge,h+1.03,z,.15,.19,len+.03,steel,rot(tilt,0,0))
          put(box,span,edge,h+.61,z,.15,.96,.16,steel)
          put(box,span,edge+sign*.56,h-1.5,z,.22,.55,len+.03,paint,rot(tilt,0,0))
          const face=x+sign*10.05
          put(box,span,face,h-.26,z,.16,.23,len+.04,paint,rot(tilt,0,0))
          for (let k=0;k<3;k++) {
            const u = a+(b-a)*k/3, v = a+(b-a)*(k+1)/3
            beam(span,face,roadHeight(u)-(k%2?.39:1.34),u,face,roadHeight(v)-(k%2?1.34:.39),v,.145,paint)
          }
          put(glow,span,face+sign*.12,h-.23,z,.1,.14,.25,0xffd17e)
          if(i<13 && i%3===0) {
            put(box,span,edge,h+3.3,z,.12,6.6,.12,steel)
            put(glow,span,edge-sign*.46,h+6.6,z,1.12,.18,.31,0xffdea6)
          }
        }
        if (i>=10 && i%4===2 && h>3) {
          for(const sign of [-1,1]) {
            const p=object(x+sign*6,(h-2)/2,z,2.7,h-2,2.7,'bridge')
            p.pier=span
            put(frame,p,p.x,p.y,p.z,p.w,p.h,p.d,0xab9b8d)
          }
        }
      }
    }
    // Twin pylons leave the full avenue clear, even above deck height.
    for (const sign of [-1,1]) {
      const edge = x+sign*10.8
      for (const s of [-1,1]) {
        const z=52*s, tower = object(edge,31,z,3.3,76,4.3,'bridge')
        // Granite footings and open latticework. Breaking a tower takes its
        // cable half with it, leaving no unsupported hanging rods.
        const trim = stone?0x84684b:0x293d53
        put(frame,tower,edge,-3.85,z,6,4.7,8,0x615b58)
        put(frame,tower,edge,.55,z,5.6,4.2,7.2,0x96928b)
        put(frame,tower,edge,3.7,z,5,2.6,6.7,0xafaaa0)
        put(frame,tower,edge,5,z,5.45,.6,7.2,0xcac1b0)
        put(box,tower,edge,-3.65,z,6.1,.56,8.1,0x3f4647)
        for(let k=0;k<5;k++) put(box,tower,edge,-1.24+k*.78,z,5.67,.06,7.26,0x746e69)
        // Breaks line up with the horizontal chords of the truss.
        tower.steelAt=tower.parts.length
        tower.outward=sign
        for(const t of [-1,1]) for(const [lo,hi] of [[5.25,26.4],[26.4,46.8],[46.8,67.75]]) {
          const mid=(lo+hi)*.5
          put(frame,tower,edge,mid,z+t*1.93,2.84,hi-lo,.84,paint)
          put(box,tower,edge,mid,z+t*2.38,2.98,hi-lo,.17,trim)
          for(const side of [-1,1]) put(box,tower,edge+side*1.27,mid,z+t*2.5,.32,hi-lo,.26,paint)
        }
        for(let j=0;j<=9;j++) {
          const y = 6+j*6.8
          put(box,tower,edge,y,z,3.17,.64,5.25,paint)
          put(box,tower,edge,y+.36,z,3.24,.095,5.34,trim)
          if (j===9) break
          for (const side of [-1,1]) {
            const bx = edge+side*1.31
            beam(tower,bx,y+.15,z-1.78,bx,y+6.75,z+1.78,.31,paint)
            beam(tower,bx,y+.15,z+1.78,bx,y+6.75,z-1.78,.31,paint)
            put(box,tower,bx,y+3.44,z,.44,.85,.71,trim)
          }
        }
        put(box,tower,edge,67.85,z,3.82,.64,5.58,paint)
        put(box,tower,edge,68.4,z,3.11,.5,4.83,trim)
        put(glow,tower,edge,68.87,z,.65,.54,.65,0xff4427)
        put(glow,tower,edge+sign*1.64,13.55,z,.18,.38,2.43,0xffb04b)
        // Central catenary and diagonal backstays.
        tower.cablesAt=tower.parts.length
        // The backstay bends around the bank anchorage after the tower falls.
        for(let j=0;j<12;j++){
          const a=j/12,b=(j+1)/12
          beam(tower,edge,66-58*a,s*(52+73*a),edge,66-58*b,s*(52+73*b),.48,paint)
        }
        tower.hangersAt=tower.parts.length
        for (let j=0;j<13;j++) {
          const u=j/13, v=(j+1)/13
          const top=23+43*u*u, end=23+43*v*v
          beam(tower,edge,top,z*u,edge,end,z*v,.48,paint,frame)
          beam(tower,edge,top,z*u,x+sign*9.8,15,z*u,.115,steel)
          if(j%2) beam(tower,edge,66-58*u,s*(52+73*u),x+sign*9.8,roadHeight(52+73*u),s*(52+73*u),.13,steel)
        }
      }
    }
  }

 makeBridge(0)
 for(const p of pools){
    const n=p.data.length/16
    p.base=new Float32Array(p.data)
    const mesh=p.mesh=new THREE.InstancedMesh(p.geo,p.mat,n)
    mesh.instanceMatrix.array.set(p.base)
    mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(p.tint),3)
    mesh.castShadow=mesh.receiveShadow=p.shadows
    group.add(mesh)
 }
 const breaks=bridgeDemolition(scene,group,bridges)
 return {breaks,bridges}
}
