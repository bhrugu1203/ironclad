// Mission markers and race gates have to sit on the city that is drawn.
import assert from 'node:assert/strict'
import {place} from '../src/nyc/map.js'
import {story,trials,par} from '../src/missions.js'
const near=(p,mx,mz,what)=>{const [x,z]=place(mx,mz),d=Math.hypot(p[0]-x,p[2]-z);assert.ok(d<100,what+' is '+Math.round(d)+' m from its landmark')}
const empire=[503,935],chrysler=[1093,207],vanderbilt=[785,204],edge=[-888,1005],tower=[-350,413],liberty=[-651,9098]
near(story[0].start,...tower,'the first launch')
near(story[0].steps.find(s=>s.go&&s.text.includes('Empire')).go,...empire,'the relay')
story[3].steps[0].collect.forEach((p,i)=>near(p,...[chrysler,vanderbilt,empire,edge][i],'charge '+(i+1)))
near(story[4].steps[0].defend,...empire,'the mast')
near(story[8].steps.find(s=>s.go).go,...liberty,'the final fight')
near(trials[0].gates[0],...tower,'Midtown crown')
// Gates are flown one after another, so none may be a whole borough away.
for(const r of [...trials.filter(t=>!t.fast),{id:'courier',gates:story[6].steps[0].gates}])
 r.gates.slice(1).forEach((g,i)=>assert.ok(Math.hypot(...g.map((n,k)=>n-r.gates[i][k]))<2600,r.id+' gate '+(i+2)))
assert.ok(par({gates:story[6].steps[0].gates}).times[1]<story[6].steps[0].time,'the courier can be caught')
console.log('MARKERS OK')
