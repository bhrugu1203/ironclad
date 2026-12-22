// ORA, the helmet voice. Short lines with a queue, so an urgent warning can
// cut in and small talk never piles up behind it.
const lines={
 boost:['Boost is at nineteen percent. I counted.','You are now paying for speed in battery.'],
 empty:['Reactor empty. Gravity says hello.','We are out of boost. Coast for a second.'],
 hurt:['Armor at a third. Maybe dodge the next one.','That was the good shoulder plate.'],
 critical:['Armor critical. Break line of sight, now.','One more like that and I need a new pilot.'],
 mach:['Mach one. Half of Queens just looked up.','We broke the sound barrier. It started it.'],
 high:['Two thousand meters. The pigeons gave up.'],
 orbit:['Edge of space. No traffic, no parking either.','The sky just ran out. Nice view, though.'],
 back:['Air again. My sensors missed it.'],
 dive:['Underwater. The suit is sealed. The harbor is not clean.','Depth lights on. Please do not touch anything.'],
 surface:['We are up. I will be tasting river for a week.'],
 wreck:['That building was insured. Probably.','Structural collapse. Let us not make it a habit.','City Hall is typing.'],
 missile:['Missile lock. Dodge late, not early.','Incoming. Break hard.'],
 beam:['Core beam charging. Get out of its line.'],
 dash:['He is rushing. Side-step.'],
 wave:['Wave clear. They sent the paperwork for another.','Clean work. More on the way.'],
 rain:['Rain. Good thing one of us is waterproof.'],
 snow:['Snow over the boroughs. Mind the icing on the thrusters.'],
 idle:['Rex, the city is that way. All of it.','Holding position. I can do this all day. You cannot.','Quiet night. I do not trust it.','Calder Tower called. The roof wants to know if we are coming back.'],
 land:['Superhero landing. Bad for the knees, great for morale.'],
 place:n=>['Below us: '+n+'.',n+'. Try not to land on anyone.',n+' on the scope.']
}
export const tips=[
 'Hold Shift to boost. Straight boost keeps climbing past the speed of sound.',
 'Every suit has its own signature power. Press F to use it.',
 'Hold Q just before a hit lands to parry it.',
 'Press T in the air to dive and break the street below.',
 'Punches, blasts and falling towers all count against Syndicate crews.',
 'Upgrades belong to one suit. Pick a favorite.',
 'The glowing chest of a siege robot takes more than double damage.',
 'Dodge late: missiles turn well when they are far away.',
 'Contracts change every day at midnight.',
 'Your best trial run comes back as a ghost to race against.',
 'Boost empties the reactor. Let go for a second and it refills.',
 'The harbor is deep enough to dive. Hold C over open water.'
]
export function makeOra({el,sound,label=c=>c}){
 const text=el.querySelector('p'),who=el.querySelector('b')
 let queue=[],left=0,level=0,last={},clock=0,idle=0,script=null,step=0,held=0,onDone=null
 function show(item){
  who.textContent=item.who;text.textContent=item.text;level=item.level
  el.dataset.who=item.who==='ORA'?'ora':'hale';el.hidden=false
  el.classList.remove('in');void el.offsetWidth;el.classList.add('in')
  left=item.hold??Math.max(2.6,1.3+item.text.length*.052);if(item.level<3)sound?.()
 }
 function say(message,{level:l=1,who:w='ORA',hold}={}){
  const item={text:message,level:l,who:w,hold}
  if(left<=0||l>level)show(item)
  else if(l>=1&&queue.length<4)queue.push(item)
 }
 // A line from a set, not more often than the given gap in seconds.
 function cue(name,{gap=25,level:l=1,arg}={}){
  if(clock-(last[name]??-1e9)<gap)return false
  last[name]=clock
  const set=typeof lines[name]==='function'?lines[name](arg):lines[name]
  say(set[Math.floor(Math.random()*set.length)],{level:l});return true
 }
 function hush(){queue=[];left=0;level=0;el.hidden=true}
 const lesson=[
  ['Good evening, Rex. Let us check the suit. Hold '+label('KeyW')+' and '+label('ShiftLeft').replace(/^(Shift|Control|Alt)(Left|Right)$/,'$1')+' to launch.',s=>s.flying&&s.speed>25],
  ['Smooth. Look with the mouse, climb with Space, sink with C.',s=>s.alt>150||s.age>9],
  ['Now keep Shift held and go straight. I want a big number.',s=>s.speed>90],
  ['Good. Click for palm blasters. Aim at something ugly.',s=>s.firing],
  ['Press '+label('Signature')+' for the signature power. Every suit has a different one.',s=>s.power],
  [label('KeyE')+' in the air dives into the street. The street loses.',s=>s.slam||s.age>14],
  ['That is the tour. Missions are in the menu. The city is all yours.',s=>s.age>4]
 ]
 function teach(done){script=lesson;step=0;held=0;onDone=done;say(script[0][0],{level:2,hold:60})}
 function update(dt,s){
  clock+=dt
  if(script){
   held+=dt
   if(script[step][1]({...s,age:held})&&held>1.4){
    held=0
    if(++step>=script.length){script=null;hush();onDone?.()}
    else{left=0;say(script[step][0],{level:2,hold:step===script.length-1?5:60})}
   }
  }
  if(left>0&&(left-=dt)<=0){level=0;if(queue.length)show(queue.shift());else el.hidden=true}
  idle=s.speed>2||s.busy?0:idle+dt
  if(idle>28&&!script){idle=0;cue('idle',{gap:80,level:0})}
 }
 return {say,cue,hush,teach,update,stop(){script=null;hush()},get teaching(){return !!script},get text(){return el.hidden?'':text.textContent}}
}
