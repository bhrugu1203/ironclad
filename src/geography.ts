import {Vector3} from 'three'
export type Point=[number,number]
export type Feature={type:string;style:number;h:number;x:number;z:number;points:Point[];w:number;d:number;seed:number}
export const loc={
  times:[0,0],calder:[-350,413],empire:[503,935],chrysler:[1093,207],vanderbilt:[785,204],trade:[378,5505],hudson:[-888,1005],liberty:[-651,9098],
  park:[167,-2610],reservoir:[180,-3750],governors:[1200,8170],roosevelt:[2450,-1690],queens:[4690,-1090],brooklyn:[3460,6520],
  bronx:[2800,-9870],staten:[-4990,16300],coney:[10442,17705],jfk:[21597,2849],laguardia:[7263,-6312],
  brooklynBridge:[2015,5527],manhattanBridge:[2340,5114],gwBridge:[-3230,-10103],williamsburg:[3390,3765],
  harbor:[-1110,7720],lab:[-860,8490],subway:[-440,1180]
} satisfies Record<string,Point>
export function at(key:keyof typeof loc,y:number,dx=0,dz=0){
  const [x,z]=loc[key];return new Vector3(x+dx,y,z+dz)
}
export function inside(points:Point[],x:number,z:number) {
  let pass=false
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const [a,b]=points[i],[c,d]=points[j]
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)pass=!pass
  }
  return pass
}
export const grid=(x:number,z:number,size=512)=>Math.floor(x/size)*10000+Math.floor(z/size)
export function parseCity(bytes:ArrayBuffer){
  const d=new DataView(bytes)
  const items:Feature[]=[],stats:Record<string,number>={}
  let i=0,seed=0
  while(i<bytes.byteLength){
    const type=String.fromCharCode(d.getUint8(i)),style=d.getUint8(i+1),h=d.getUint16(i+2,true)/10,x=d.getInt16(i+4,true),z=d.getInt16(i+6,true),n=d.getUint16(i+8,true)
    const points:Point[]=[],scale=type==='c'?1:.25
    if(!'brtapwc'.includes(type)||n<2||i+10+n*4>bytes.byteLength)throw Error('Corrupt NYC record at '+i)
    i+=10
    let w=0,depth=0
    for(let j=0;j<n;j++){
      const dx=d.getInt16(i,true)*scale,dz=d.getInt16(i+2,true)*scale;i+=4
      points.push([x+dx,z+dz])
      w=Math.max(w,Math.abs(dx));depth=Math.max(depth,Math.abs(dz))
    }
    stats[type]=(stats[type]||0)+1
    items.push({type,style,h,x,z,points,w:w*2,d:depth*2,seed:++seed})
  }
  return {items,stats}
}
export async function fetchCity(){
 const map=await fetch('./map/nyc.bin.gz')
 if(!map.ok)throw Error('Could not load New York')
 let bytes=await map.arrayBuffer()
 if(new Uint8Array(bytes)[0]===31)bytes=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 return parseCity(bytes)
}
export const seeded=(key:number)=>()=>((key=(Math.imul(1664525,key)+1013904223)>>>0)/4294967296)
export const isLandmark=(b:Feature)=>[
 [loc.calder,41,38],[loc.chrysler,38,34],[loc.empire,60,27],[loc.vanderbilt,30,28],[loc.trade,30,30],[loc.hudson,43,27],[loc.liberty,25,25]
].some(([p,w,d]:any)=>Math.abs(b.x-p[0])<(w+b.w*.31)&&Math.abs(b.z-p[1])<(d+b.d*.31))
