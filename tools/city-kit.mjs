// Adapt freely licensed AEGIS utility meshes to the IRONCLAD city palette.
// Input: a local checkout of https://github.com/Mnilax/aegis
// Original by Mnilax · https://x.com/mnilax · see LICENSE.
import fs from 'node:fs'
import path from 'node:path'
const input=process.argv[2]
fs.mkdirSync('public/city',{recursive:true})
for(const name of ['architecture21','district20','street','tower','vehicles21','people21']){
 const b=fs.readFileSync(path.join(input,'models/glb',name+'.glb'))
 const end=b.readUInt32LE(12)+20
 const doc=JSON.parse(b.subarray(20,end))
 doc.asset.copyright=[doc.asset.copyright,'AEGIS by Mnilax | https://github.com/Mnilax/aegis | https://x.com/mnilax | AEGIS Attribution License 1.0 | Adapted for IRONCLAD'].filter(Boolean).join(' · ')
 // Make a district-specific variant. Keep the named rigid parts for the runtime LOD manager.
 for(const m of doc.materials){
   const p=m.pbrMetallicRoughness||={}
   const c=p.baseColorFactor||=[1,1,1,1]
   const glaze=/glass|opal|ice|glow/i.test(m.name)
   const warm=/cedar|copper|bronze|brass|patina|honey/i.test(m.name)
   const tint=warm?[1.18,.91,.67]:glaze?[.54,1.1,1.34]:name==='people21'?[1,.95,.92]:[.84,.94,1.06]
   for(let k=0;k<3;k++)c[k]=Math.min(1,c[k]*tint[k])
   if(glaze){p.roughnessFactor=.126;p.metallicFactor=.31}
 }
 for(const n of doc.nodes){
  if(n.matrix)continue
  const scale=n.scale||[1,1,1]
  const adj=name==='tower'?[1.06,1.12,1.06]:name==='street'?[.98,1.07,.98]:name==='district20'?[1.04,.97,1.04]:name==='architecture21'?[1,1.13,1]:name==='people21'?[1.05,1,1.05]:[1.025,.995,1.025]
  n.scale=scale.map((v,k)=>adj[k]*v)
 }
 let json=Buffer.from(JSON.stringify(doc))
 json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)])
 const out=Buffer.concat([b.subarray(0,20),json,b.subarray(end)])
 out.writeUInt32LE(out.length,8);out.writeUInt32LE(json.length,12)
 fs.writeFileSync('public/city/'+name+'.glb',out)
}
