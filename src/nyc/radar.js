import {LIMITS,lonLat,place} from './map.js'

// Heading-up chart in the HUD. It reuses the painted region image, so it
// costs one small canvas copy ten times a second.
const areas=[
  ['Times Square',-73.9857,40.7580,420],['Central Park',-73.9665,40.7812,1300],['Midtown',-73.9790,40.7560,1500],
  ['Hudson Yards',-74.0015,40.7538,500],['Chelsea',-74.0010,40.7465,700],['Greenwich Village',-73.9990,40.7335,800],
  ['East Village',-73.9830,40.7270,700],['SoHo',-74.0010,40.7240,500],['Lower East Side',-73.9860,40.7155,700],
  ['Financial District',-74.0095,40.7075,900],['Upper West Side',-73.9760,40.7870,1100],['Upper East Side',-73.9570,40.7730,1100],
  ['Harlem',-73.9440,40.8110,1700],['Roosevelt Island',-73.9510,40.7615,450],['Liberty Island',-74.0445,40.6892,350],
  ['Governors Island',-74.0170,40.6895,650],['Long Island City',-73.9450,40.7460,1000],['Williamsburg',-73.9550,40.7130,1300],
  ['DUMBO',-73.9890,40.7030,500],['Downtown Brooklyn',-73.9860,40.6920,900],['Prospect Park',-73.9690,40.6600,1000],
  ['Coney Island',-73.9780,40.5750,1500],['JFK Airport',-73.7800,40.6430,2600],['LaGuardia',-73.8740,40.7770,1100]
].map(([name,lon,lat,r])=>{const [x,z]=lonLat(lon,lat);return {name,x,z,r}})
const boroughs=[['Manhattan',-73.9900,40.7400],['Manhattan',-73.9650,40.7750],['Manhattan',-73.9430,40.8150],['Manhattan',-74.0080,40.7120],
  ['Brooklyn',-73.9500,40.6500],['Brooklyn',-73.9500,40.7000],['Brooklyn',-73.9750,40.5900],['Queens',-73.8700,40.7300],['Queens',-73.9250,40.7600],
  ['Queens',-73.8000,40.6700],['The Bronx',-73.9000,40.8400],['New Jersey',-74.0400,40.7400],['New Jersey',-74.0100,40.7900],['New Jersey',-73.9750,40.8350],
  ['Staten Island',-74.0900,40.6200]].map(([name,lon,lat])=>{const [x,z]=lonLat(lon,lat);return {name,x,z}})
const nearest=(list,x,z)=>list.reduce((a,b)=>Math.hypot(b.x-x,b.z-z)<Math.hypot(a.x-x,a.z-z)?b:a)
export function where(x,z,water=false){
  const borough=nearest(boroughs,x,z).name,hit=areas.filter(a=>Math.hypot(a.x-x,a.z-z)<a.r).sort((a,b)=>Math.hypot(a.x-x,a.z-z)/a.r-Math.hypot(b.x-x,b.z-z)/b.r)[0]
  return {borough,area:hit?.name??(water?'Open water':borough)}
}
const tower=place(-350,413)
export function radar(nyc,host){
  const box=document.createElement('div');box.id='radar'
  box.innerHTML='<canvas width="336" height="336" aria-hidden="true"></canvas><b></b><small></small>'
  host.append(box)
  const canvas=box.firstChild,c=canvas.getContext('2d'),area=box.children[1],borough=box.children[2]
  const sx=nyc.region.width/(LIMITS.x1-LIMITS.x0),sz=nyc.region.height/(LIMITS.z1-LIMITS.z0)
  let clock=0
  return {
    update(dt,pos,yaw,goal){
      if((clock-=dt)>0)return
      clock=.09
      const S=canvas.width,h=S/2,span=pos.y>500?2600:900,k=h/span
      c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,S,S);c.save()
      c.beginPath();c.roundRect(3,3,S-6,S-6,18);c.clip()
      c.fillStyle='#1c1b19';c.fillRect(0,0,S,S)
      c.translate(h,h);c.rotate(yaw);c.scale(k,k);c.translate(-pos.x,-pos.z)
      c.globalAlpha=.86
      // Draw only the part of the chart under the dial.
      const r=span*1.45,x0=Math.max(LIMITS.x0,pos.x-r),z0=Math.max(LIMITS.z0,pos.z-r),x1=Math.min(LIMITS.x1,pos.x+r),z1=Math.min(LIMITS.z1,pos.z+r)
      if(x1>x0&&z1>z0)c.drawImage(nyc.region,(x0-LIMITS.x0)*sx,(z0-LIMITS.z0)*sz,(x1-x0)*sx,(z1-z0)*sz,x0,z0,x1-x0,z1-z0)
      c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='color-dodge';c.fillStyle='#8a8a8a';c.fillRect(0,0,S,S)
      c.restore();c.save();c.translate(h,h)
      const pin=(x,z,color,size)=>{
        const dx=(x-pos.x)*k,dz=(z-pos.z)*k,a=Math.cos(yaw),b=Math.sin(yaw);let u=dx*a-dz*b,v=dx*b+dz*a
        const l=Math.hypot(u,v),m=h-16;if(l>m){u*=m/l;v*=m/l}
        c.fillStyle=color;c.beginPath();c.moveTo(u,v-size);c.lineTo(u+size,v);c.lineTo(u,v+size);c.lineTo(u-size,v);c.fill()
      }
      pin(tower[0],tower[1],'#ff4a2b',11)
      if(goal)pin(goal.x,goal.z,'#ffc629',11)
      c.fillStyle='#fff';c.strokeStyle='#04121d';c.lineWidth=3
      c.beginPath();c.moveTo(0,-15);c.lineTo(10,11);c.lineTo(0,5);c.lineTo(-10,11);c.closePath();c.stroke();c.fill()
      c.restore()
      c.strokeStyle='#f4efe6';c.lineWidth=5;c.beginPath();c.roundRect(3,3,S-6,S-6,18);c.stroke()
      const place=where(pos.x,pos.z,nyc.isWater(pos.x,pos.z))
      if(area.textContent!==place.area)area.textContent=place.area
      const second=place.area===place.borough?'New York':place.borough
      if(borough.textContent!==second)borough.textContent=second
    }
  }
}
