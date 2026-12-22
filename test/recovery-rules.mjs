import assert from 'node:assert/strict'
import {Vector3 as V} from 'three'
import {sites,crossed,recover} from '../src/nyc/recovery.js'
import {LIMITS} from '../src/nyc/map.js'

assert.equal(new Set(sites.map(s=>s.id)).size,12)
for(const s of sites){
  assert(s.x>LIMITS.x0&&s.x<LIMITS.x1&&s.z>LIMITS.z0&&s.z<LIMITS.z1&&s.y>0)
}
assert(crossed(new V(-40,100,20),new V(40,100,20),new V(0,100,20)))
assert(!crossed(new V(-40,100,20),new V(40,100,20),new V(0,120,20)))
assert(!crossed(new V(22,0,0),new V(23,0,0),new V()))
assert(crossed(new V(),new V(),new V()))
const career={data:{flags:{}},flag(k){return this.data.flags[k]},n:0,count(k){assert.equal(k,'components');this.n++},save(){}}
assert(!recover(career,'no_such_component'))
for(const s of sites){
  assert(recover(career,s.id))
  career.data=JSON.parse(JSON.stringify(career.data))
  assert(!recover(career,s.id))
}
assert.equal(career.n,12)
console.log('PASS recovery sweep, locations and duplicate claims')
