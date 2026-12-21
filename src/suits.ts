export interface Suit {
  mark:string; name:string; role:string; shell:number; trim:number; glow:number
  speed:number; hull:number; watts:number; cooldown:number
  ability:string; blurb:string; xp:number
}
function suit(mark:string,name:string,role:string,shell:number,trim:number,glow:number,speed:number,hull:number,watts:number,cooldown:number,ability:string,blurb:string,xp:number):Suit{
  return {mark,name,role,shell,trim,glow,speed,hull,watts,cooldown,ability,blurb,xp}
}
export const suits=[
 suit("I","Prototype","Foundry",0xcd391b,0x9da9b5,0x65eaff,96,135,100,8,"Torch","Twin wrist burners ignite targets within 85 m. Built by Rex in a Queens garage.",0),
 suit("II","Interceptor","Pursuit",0xe8eef2,0x1c65ce,0x51bcff,235,82,95,6,"Slipstream","Vector vanes kick you past Mach 2. Use a burst to break an enemy lock.",120),
 suit("III","Juggernaut","Heavy lift",0xc79522,0x3d474c,0xffa84b,108,270,145,5,"Magnetic grapple","Lift a nearby car and throw it with a second tap. No car nearby? Slam the ground.",250),
 suit("IV","Phantom","Stealth",0x262938,0x565675,0xc78dff,170,104,125,14,"Optical cloak","Fold light around the hull and mute the engines for seven seconds. Firing ends the cloak.",410),
 suit("V","Leviathan","Deep sea",0x03737e,0x92d3d5,0x66ffcf,140,172,130,7,"Cavitation","Hydrofoils double submerged speed. Send out a sonar pulse to damage hostiles and find the harbor lab.",580),
 suit("VI","Horizon","Orbital",0xd7dbdf,0xc38337,0xffbc5e,187,155,160,9,"Escape burn","Sealed life support and zero orbital drag. Fire the lift engines for a sustained climb.",770),
 suit("VII","Glacier","Cryogenics",0x489de5,0xe4effa,0x97f7ff,136,184,158,11,"Cold snap","Freeze a cluster around your lock for six seconds. Insulated joints resist winter storms.",980),
 suit("VIII","Swarm","Nanotech",0x502280,0xb384e5,0xf46eff,168,145,165,12,"Edge weave","Repair the hull and deploy two morphing blades. Melee gains reach and damage for eight seconds.",1200),
 suit("IX","Overwatch","Field command",0x465b4c,0xdb733b,0xffb150,145,164,175,16,"Wingmen","Release your two shoulder drones to intercept threats independently for twelve seconds.",1440),
 suit("X","Helios","Solar",0xda8a22,0xf0ece1,0xffda62,172,190,180,10,"Solar flare","Photovoltaic fins recharge faster in sun. Expel stored energy as a radial blast.",1700),
 suit("XI","Siege Breaker","Exoframe",0x4b555e,0xda5127,0xff7437,111,345,205,13,"Pile driver","Dock a reinforced outer frame and strike with both hydraulic fists. Extra damage against giants.",1970),
 suit("XII","Ironclad Prime","Apex",0x143380,0xe9d6ab,0x52fff3,221,350,220,10,"Cascade","Link the twelve power buses to repair, shield and launch a guided missile salvo at once.",2250)
]
export const stats=(id:number,levels:number[]=[])=>{
  let a=suits[id]
  return {speed:a.speed+7*(levels[0]||0),hp:a.hull+16*(levels[2]||0),power:a.watts+12*(levels[3]||0),damage:(1+id*.034)*(1+.12*(levels[1]||0))}
}
