import {suits,finishes,repaint} from './suits.js'
// Pilot progression: XP, credits, suit licences, upgrades, paint, daily
// contracts and achievements. Everything is stored in this browser.
const storageKey='ironclad.career.v1'
export const starters=[0,1,2,3,4,5]
export const tracks=[
 ['Thrusters','thrust','Cruise and boost speed','+3%'],
 ['Weapons','weapon','Damage from every attack','+6%'],
 ['Plating','plate','Damage taken','−6%'],
 ['Reactor','core','Boost drain','−7%']
]
export const TOP=5
export const price=i=>starters.includes(i)?0:i===26?9000:900+Math.round((i-5)*170/50)*50
export const upgradeCost=level=>250*(level+1)*(level+2)/2
export const levelOf=xp=>Math.floor((1+Math.sqrt(1+xp/62.5))/2)
export const levelFloor=l=>250*l*(l-1)
export const ranks=['Test pilot','Street watch','Night patrol','Borough guard','Harbor ace','Skyline captain','City shield','Iron veteran','Syndicate breaker','Living legend']

// Paint slots edit the plates of a suit. The light slot also drives its glow.
export const slots=[['shell','Armor',[2]],['trim','Trim',[4]],['under','Frame',[1,5]],['light','Light',[7,8]]]
export const inks=[0xc8321f,0x7f1420,0xe8842a,0xf2c230,0x7fa23a,0x1f6b4d,0x2a9d9a,0x3f86d8,0x23407f,0x6a48b8,0xc74f8e,0xe9e4da,0x9aa0a6,0x4c5157,0x191b1e,0x7a5236]

export const contracts=[
 ['defeats','Defeat 20 Syndicate fighters',20],['km','Fly 25 km',25],['collapses','Bring down 2 buildings',2],
 ['waves','Clear 4 patrol waves',4],['gates','Pass 25 gates',25],['rescues','Save 3 people',3],
 ['cars','Wreck 15 cars',15],['missions','Finish 2 missions',2],['air','Down 10 drones or gunships',10],['trials','Finish a time trial',1]
]
export const achievements=[
 ['recovery','Full inventory','Recover all 12 Calder components in free flight','components',12,1200],
 ['first','First blood','Defeat a Syndicate fighter','defeats',1,100],
 ['fifty','Street sweeper','Defeat 50 fighters','defeats',50,500],
 ['five','No sleep','Defeat 500 fighters','defeats',500,2500],
 ['mach','Broke the window','Pass 1,235 km/h','best.speed',1235,400],
 ['high','Thin air','Climb above 2,000 m','best.altitude',2000,400],
 ['space','Out of town','Reach the edge of space','best.altitude',9000,800],
 ['deep','Harbor floor','Dive 8 m under the harbor','best.depth',8,300],
 ['wrecker','Zoning violation','Bring down 10 buildings','collapses',10,500],
 ['far','Frequent flyer','Fly 250 km','km',250,800],
 ['save','Someone to call','Save 10 people','rescues',10,600],
 ['wave10','Still standing','Reach wave 10 in Survival','best.survival',10,1000],
 ['ace','Ace','Down 25 aircraft in one dogfight','best.dogfight',25,1000],
 ['gold','Golden hour','Win a gold trial medal','golds',1,600],
 ['collector','Full rack','License 12 suits','owned',12,1500],
 ['tuned','Overbuilt','Fully upgrade one suit','maxed',1,1500],
 ['hale','Broken glass','Finish the story','story',9,5000]
]
const base=suits.map(s=>({cruise:s.cruise,boost:s.boost,damage:s.damage,charge:s.charge,color:s.color}))
const stock=finishes.map(f=>[...f])
const fresh=()=>({v:1,xp:0,credits:600,owned:[...starters],up:{},paint:{},done:[],count:{},best:{},story:0,medals:{},board:[],flags:{},daily:null})
const num=(n,d=0)=>Number.isFinite(n)&&n>=0&&n<1e12?n:d
const record=o=>o&&typeof o==='object'&&!Array.isArray(o)?o:{}
export function clean(raw){
 const d=fresh(),r=record(raw)
 d.xp=num(r.xp);d.credits=num(r.credits,600);d.story=Math.min(9,Math.floor(num(r.story)))
 if(Array.isArray(r.owned))d.owned=[...new Set([...starters,...r.owned.filter(i=>Number.isInteger(i)&&suits[i])])]
 for(const i in record(r.up))if(suits[i]&&Array.isArray(r.up[i]))d.up[i]=tracks.map((_,k)=>Math.min(TOP,Math.floor(num(r.up[i][k]))))
 for(const i in record(r.paint))if(suits[i]){
  const p={};for(const [id] of slots){const c=r.paint[i]?.[id];if(Number.isInteger(c)&&c>=0&&c<=0xffffff)p[id]=c}
  if(Object.keys(p).length)d.paint[i]=p
 }
 for(const g of ['count','best','medals'])for(const k in record(r[g]))d[g][k]=num(r[g][k])
 if(Array.isArray(r.done))d.done=achievements.map(a=>a[0]).filter(id=>r.done.includes(id))
 if(Array.isArray(r.board))d.board=r.board.filter(b=>b&&num(b.score)).slice(0,10).map(b=>({score:num(b.score),wave:num(b.wave),suit:suits[b.suit]?b.suit:0,day:String(b.day||'').slice(0,10)}))
 for(const k in record(r.flags))d.flags[k]=!!r.flags[k]
 if(typeof r.daily?.day==='string'&&Array.isArray(r.daily.have))d.daily={day:r.daily.day.slice(0,10),have:[0,1,2].map(i=>num(r.daily.have[i])),paid:[0,1,2].map(i=>!!r.daily.paid?.[i])}
 return d
}
export const today=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')
export function contractsFor(day){
 let seed=0;for(const c of day)seed=seed*31+c.charCodeAt(0)>>>0
 const bag=contracts.map((_,i)=>i),out=[]
 while(out.length<3){seed=Math.imul(seed^seed>>>13,1274126177)+out.length>>>0;out.push(contracts[bag.splice(seed%bag.length,1)[0]])}
 return out
}

export function makeCareer({enabled=true,stats,toast=()=>{},changed=()=>{},day=today}={}){
 let store=null,data=fresh(),dirty=false,wait=0,last=null
 if(enabled)try{store=globalThis.localStorage;data=clean(JSON.parse(store.getItem(storageKey)||'{}'))}catch{}
 function save(){if(!dirty)return;dirty=false;try{store?.setItem(storageKey,JSON.stringify(data))}catch{store=null}}
 function touch(){dirty=true;changed()}
 function apply(i){
  const s=suits[i],b=base[i],u=data.up[i]??[0,0,0,0]
  s.cruise=b.cruise*(1+.03*u[0]);s.boost=b.boost*(1+.03*u[0]);s.damage=b.damage*(1+.06*u[1])
  s.armor=1-.06*u[2];s.charge=b.charge*(1-.07*u[3])
 }
 function coat(i){
  const p=data.paint[i]??{}
  for(const [id,,keys] of slots)for(const k of keys){
   let c=p[id]??stock[i][k]
   // The second frame tone stays a step darker so panel lines remain readable.
   if(p[id]!==undefined&&id==='under'&&k===1)c=(c>>16&255)*.62<<16|(c>>8&255)*.62<<8|(c&255)*.62
   finishes[i][k]=c
  }
  suits[i].color=p.light??base[i].color
  repaint(i)
 }
 suits.forEach((_,i)=>{apply(i);if(data.paint[i])coat(i)})
 function pay(xp,credits){
  const from=levelOf(data.xp)
  data.xp+=xp;data.credits+=credits
  const to=levelOf(data.xp)
  if(to>from){data.credits+=250*(to-from);toast('Level '+to,ranks[Math.min(ranks.length-1,Math.floor((to-1)/2))]+'   /   +'+250*(to-from)+' credits','level')}
  touch()
 }
 const lookup=k=>k==='owned'?data.owned.length:k==='story'?data.story:k==='maxed'?Object.values(data.up).filter(u=>u.every(n=>n>=TOP)).length:
  k==='golds'?Object.values(data.medals).filter(n=>n>=3).length:k.startsWith('best.')?data.best[k.slice(5)]??0:data.count[k]??0
 function check(){
  for(const [id,title,,key,limit,credits] of achievements)if(!data.done.includes(id)&&lookup(key)>=limit){
   data.done.push(id);toast(title,'Achievement   /   +'+credits+' credits','award');pay(credits,credits)
  }
 }
 function daily(){
  const d=day()
  if(data.daily?.day!==d){data.daily={day:d,have:[0,0,0],paid:[false,false,false]};touch()}
  return contractsFor(d).map(([key,title,limit],i)=>({key,title,limit,have:Math.min(limit,data.daily.have[i]),paid:data.daily.paid[i]}))
 }
 const rates={components:[120,150],defeats:[25,15],waves:[80,50],collapses:[40,15],cars:[2,1],km:[6,3],rescues:[120,90],gates:[4,2],air:[10,10]}
 function count(key,n=1){
  if(!(n>0))return
  data.count[key]=(data.count[key]??0)+n
  const [xp,cr]=rates[key]??[0,0]
  if(xp)pay(xp*n,cr*n)
  daily().forEach((c,i)=>{
   if(c.key!==key||data.daily.paid[i])return
   data.daily.have[i]+=n
   if(data.daily.have[i]>=c.limit){data.daily.paid[i]=true;toast(c.title,'Contract done   /   +400 credits','award');pay(300,400)}
  })
  check();touch()
 }
 function best(key,n){if(n>(data.best[key]??0)){data.best[key]=n;touch();check();return true}return false}
 // Sample the shared play statistics, so every mode earns without extra calls.
 function update(dt,depth=0){
  if((wait-=dt)>0)return
  wait=1
  const s=stats?.read('session');if(!s)return
  if(last){
   count('defeats',s.defeats-last.defeats);count('waves',s.incidents-last.incidents)
   count('collapses',s.collapses-last.collapses);count('cars',s.cars-last.cars)
   const km=(s.flight-last.flight)/1000;if(km>0)count('km',km)
  }
  last=s
  best('speed',s.speed*3.6);best('altitude',s.altitude);if(depth>0)best('depth',depth)
  save()
 }
 check()
 return {
  update,count,best,pay,save,daily,lookup,apply,
  get data(){return data},get level(){return levelOf(data.xp)},get persistent(){return !!store},
  get rank(){return ranks[Math.min(ranks.length-1,Math.floor((levelOf(data.xp)-1)/2))]},
  owns:i=>data.owned.includes(i),levels:i=>data.up[i]??[0,0,0,0],
  buy(i){
   if(data.owned.includes(i)||data.credits<price(i))return false
   data.credits-=price(i);data.owned.push(i);check();touch();save();return true
  },
  upgrade(i,k){
   const u=data.up[i]??=[0,0,0,0],cost=upgradeCost(u[k])
   if(!data.owned.includes(i)||u[k]>=TOP||data.credits<cost)return false
   data.credits-=cost;u[k]++;apply(i);check();touch();save();return true
  },
  paint(i,id,color){
   const p={...data.paint[i]}
   if(color==null)delete p[id];else p[id]=color
   if(id==null||!Object.keys(p).length)delete data.paint[i];else data.paint[i]=p
   coat(i);touch();save()
  },
  finish(id,rank){if(rank>(data.medals[id]??0)){data.medals[id]=rank;touch();check();save()}},
  chapter(n){if(n>data.story){data.story=n;touch();check();save();return true}return false},
  score(entry){data.board=[...data.board,{...entry,day:day()}].sort((a,b)=>b.score-a.score).slice(0,10);touch();save()},
  flag(name,on){if(on!==undefined&&data.flags[name]!==on){data.flags[name]=on;touch();save()}return !!data.flags[name]}
 }
}
