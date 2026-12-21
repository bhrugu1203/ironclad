// Anatomical joint hierarchy adapted from AEGIS by Mnilax, src/hero.js.
// https://github.com/Mnilax/aegis · https://x.com/mnilax · see LICENSE
import {Forge} from './forge.ts'
import type {XYZ,Finish} from './forge.ts'
import {suits} from '../src/suits.ts'

export type Joint={name:string,parent:string,origin:XYZ,b:Forge}
export class Rig{
  nodes:Joint[]=[]
  id:number
  coat:Finish; trim:Finish; lamp:Finish; strip:Finish
  heavy:boolean
  constructor(id:number){
    this.id=id;const s=suits[id]
    this.coat=[s.shell,id===3?.44:.25,id===3?.54:.63]
    this.trim=[s.trim,.28,.78]
    this.lamp=[s.glow,.2,.45,16]
    this.strip=[s.glow,.17,.5,4.8]
    this.heavy=[2,10].includes(id)
    this.joint('pivot','',[0,1035,0])
    this.joint('hip','pivot',[0,1035,0])
    this.joint('spine','pivot',[0,1120,0])
    this.joint('head','spine',[0,1732,6])
    this.joint('chest','spine',[0,1490,220])
    for(const s of [-1,1]){
      const L=s===1?'L':'R'
      const limb=(name:string,parent:string,x:number,y:number,z=0)=>{
        const b=this.joint(name+L,parent,[x*s,y,z])
        b.side=s
      }
      const x=this.heavy?273:id===0?250:238
      limb('arm','spine',x,1578)
      limb('guard','arm'+L,x,1578)
      limb('elbow','arm'+L,x,1253)
      limb('wrist','elbow'+L,x,966)
      limb('palm','wrist'+L,x,905,49)
      limb('thigh','hip',103,1035)
      limb('knee','thigh'+L,103,584)
      limb('boot','knee'+L,103,139)
      limb('sole','boot'+L,103,0)
      limb('fin','spine',125,1614,-106)
      limb('blade','elbow'+L,x+75,971,1)
    }
  }
  joint(name:string,parent:string,origin:XYZ){
    const b=new Forge()
    b.paint=this.coat[0]
    this.nodes.push({name,parent,origin,b})
    return b
  }
  part(name:string){return this.nodes.find(n=>n.name===name)!.b}
}
