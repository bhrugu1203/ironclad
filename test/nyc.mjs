import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {parse,buildMap,inCore,lonLat,SEA} from '../src/nyc/map.js'
let t=performance.now()
const map=buildMap(parse(gunzipSync(readFileSync('src/nyc/nyc.bin.gz'))))
console.log('map built in',Math.round(performance.now()-t),'ms',map.buildings.length,'buildings',map.roads.length,'roads')
assert(map.buildings.length>50000)
// Dry land and water at places everyone knows.
for(const [name,lon,lat,dry] of [['Times Square',-73.9855,40.758,1],['Central Park lawn',-73.9665,40.7812,1],
  ['Reservoir',-73.9625,40.7855,0],['Hudson',-74.015,40.75,0],['Upper Bay',-74.035,40.66,0],['Battery Park',-74.0156,40.7038,1],
  ['Liberty Island',-74.0448,40.6896,1],['Prospect Park',-73.9695,40.6625,1],['JFK',-73.7831,40.6439,1]]){
  const p=lonLat(lon,lat);assert.equal(map.ground(...p),dry?0:SEA,name)
}
for(const b of map.buildings)assert(!inCore((b.x0+b.x1)/2,(b.z0+b.z1)/2),'building over the district')
// A tall building stops a fast pilot and carries a landing.
const tall=map.buildings.filter(b=>b.h>200&&b.tiers.length===1)[0],s=tall.tiers[0]
const cx=(s.x0+s.x1)/2,cz=(s.z0+s.z1)/2
const roof=map.ray({x:cx,y:s.y1+50,z:cz},{x:0,y:-1,z:0},100,.38)
assert(roof&&roof.normal[1]===1&&Math.abs(roof.distance-49.62)<.01)
const wall=map.ray({x:s.x0-6,y:40,z:cz},{x:1,y:0,z:0},300,.38)
assert(wall&&wall.normal[1]===0&&wall.distance<60)
assert.equal(map.ray({x:s.x0-6,y:s.y1+9,z:cz},{x:1,y:0,z:0},30,.38),null)
t=performance.now()
for(let i=0;i<20000;i++)map.ray({x:-3000+i*.1,y:30,z:-1500-i*.05},{x:.7,y:-.1,z:.7},4,.38)
console.log('collision ray',((performance.now()-t)/20).toFixed(1),'us')
t=performance.now();for(let i=0;i<20000;i++)map.ground(-3000+i*.2,-1700)
console.log('ground query',((performance.now()-t)/20).toFixed(1),'us')
t=performance.now();let n=0;for(let i=-4;i<0;i++)for(let j=-5;j<-2;j++)n+=map.trees(i,j).length
console.log(n,'trees in 12 chunks,',Math.round(performance.now()-t),'ms')
console.log('NYC OK: coastline, landmarks on land, roofs, walls and clear airspace')
