// Progression rules without a browser: levels, saves, upgrades, contracts.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {rmSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {embed19} from '../scripts/embed19.mjs'
const out='test/.career.bundle.mjs'
await build({entryPoints:['src/career.js'],bundle:true,format:'esm',platform:'neutral',mainFields:['module','main'],outfile:out,logLevel:'error',define:{...embed19(undefined,true),DEBUG:'true'}})
const C=await import(pathToFileURL(resolve(out)).href);rmSync(out)
const memory=new Map();globalThis.localStorage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)}
for(let l=1;l<40;l++){assert.equal(C.levelOf(C.levelFloor(l)),l);assert.equal(C.levelOf(C.levelFloor(l+1)-1),l)}
for(let i=0;i<6;i++)assert.equal(C.price(i),0)
for(let i=7;i<27;i++)assert(C.price(i)>C.price(i-1),'later suits cost more')
const a=C.contractsFor('2026-12-21');assert.equal(new Set(a.map(c=>c[0])).size,3);assert.deepEqual(a,C.contractsFor('2026-12-21'))
const days=new Set();for(let d=1;d<29;d++)days.add(C.contractsFor('2026-02-'+d).map(c=>c[0]).join());assert(days.size>12,'contracts vary')
const day=()=>'2026-12-21',c=C.makeCareer({day})
assert.equal(c.owns(6),false);assert.equal(c.buy(6),false,'not enough credits')
c.pay(0,20000);assert(c.buy(6)&&c.owns(6)&&!c.buy(6))
assert.equal(c.upgrade(20,0),false,'locked suits cannot be upgraded')
const before=c.data.credits;assert(c.upgrade(6,2));assert.equal(before-c.data.credits,C.upgradeCost(0));assert.equal(c.levels(6)[2],1)
for(let i=0;i<4;i++)c.upgrade(6,2);assert.equal(c.upgrade(6,2),false,'upgrades stop at the top')
const [key,,limit]=a[0];const cr=c.data.credits;c.count(key,limit);assert.equal(c.daily()[0].paid,true);assert(c.data.credits>=cr+400)
c.count('defeats',50);assert(c.data.done.includes('first')&&c.data.done.includes('fifty'))
c.paint(6,'shell',0x123456);c.save()
const d=C.makeCareer({day});assert(d.owns(6));assert.equal(d.data.paint[6].shell,0x123456);assert.equal(d.data.credits,c.data.credits)
d.paint(6,'shell',null);assert.equal(d.data.paint[6],undefined)
for(const junk of ['null','[]','{"xp":"9","owned":"x","up":{"3":[99,-1]},"paint":{"2":{"shell":"red"}},"board":[null],"daily":{"day":3}}','{"credits":-5}']){const x=C.clean(JSON.parse(junk));assert(x.xp===0&&x.credits===600&&x.owned.length===6);if(x.up[3])assert.deepEqual(x.up[3],[5,0,0,0])}
console.log('CAREER OK')
