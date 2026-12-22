import * as T from 'three'
// Photo mode: time stops, the camera comes off its rig, the display hides.
const looks=[['Natural',''],['Noir','grayscale(1) contrast(1.25)'],['Amber','sepia(.35) saturate(1.35) contrast(1.06)'],['Cold','saturate(.75) hue-rotate(-12deg) contrast(1.12)'],['Vivid','saturate(1.55) contrast(1.08)']]
const V=T.Vector3
export function photoMode({camera,canvas,render,floor,anchor,done}){
 const bar=document.getElementById('photoBar'),keys=new Set()
 let on=false,look=0,yaw=0,pitch=0,roll=0,drag=null,shift=1
 const set=n=>{look=(n+looks.length)%looks.length;canvas.style.filter=looks[look][1];bar.querySelector('[data-look] span').textContent=looks[look][0]}
 function open(){
  const e=new T.Euler().setFromQuaternion(camera.quaternion,'YXZ');yaw=e.y;pitch=e.x;roll=0
  on=true;keys.clear();bar.hidden=false;set(0)
 }
 function close(){on=false;bar.hidden=true;canvas.style.filter='';drag=null;keys.clear();done()}
 function save(){
  render()
  const c=document.createElement('canvas');c.width=canvas.width;c.height=canvas.height
  const g=c.getContext('2d');g.filter=looks[look][1]||'none';g.drawImage(canvas,0,0)
  c.toBlob(b=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='ironclad-'+new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)})
  bar.classList.remove('flash');void bar.offsetWidth;bar.classList.add('flash')
 }
 function key(e,down){
  if(!on)return false
  if(e.ctrlKey||e.metaKey)return true
  if(!down){keys.delete(e.code);return true}
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(e.code)&&e.code!=='Tab')e.preventDefault()
  if(!e.repeat){
   if(e.code==='Escape'||e.code==='Digit9')close()
   else if(e.code==='Enter'){e.preventDefault();save()}
   else if(e.code==='KeyF')set(look+1)
   else keys.add(e.code)
  }
  return true
 }
 canvas.addEventListener('pointerdown',e=>{if(on){drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)}})
 canvas.addEventListener('pointermove',e=>{if(!on||!drag)return;const k=camera.fov*.00006;yaw+=(e.clientX-drag[0])*k;pitch=T.MathUtils.clamp(pitch+(e.clientY-drag[1])*k,-1.5,1.5);drag=[e.clientX,e.clientY]})
 canvas.addEventListener('pointerup',()=>drag=null)
 canvas.addEventListener('wheel',e=>{if(on){e.preventDefault();camera.fov=T.MathUtils.clamp(camera.fov+e.deltaY*.03,12,95)}},{passive:false})
 bar.querySelector('[data-look]').onclick=()=>set(look+1)
 bar.querySelector('[data-save]').onclick=save
 bar.querySelector('[data-exit]').onclick=close
 function update(dt){
  const h=k=>+keys.has(k)
  roll+=(h('KeyE')-h('KeyQ'))*dt*.7
  camera.rotation.set(pitch,yaw,-roll,'YXZ')
  shift=h('ShiftLeft')?4:1
  const move=new V(h('KeyD')-h('KeyA'),0,h('KeyS')-h('KeyW')).applyQuaternion(camera.quaternion);move.y+=h('Space')-h('KeyC')
  camera.position.addScaledVector(move,dt*9*shift)
  // Stay near the pilot, so the scene around the frame remains loaded.
  const from=camera.position.clone().sub(anchor);if(from.length()>140)camera.position.copy(anchor).add(from.setLength(140))
  camera.position.y=Math.max(camera.position.y,floor(camera.position.x,camera.position.z)+.25)
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
 }
 return {open,close,update,key,save,get active(){return on},get look(){return looks[look][0]}}
}
