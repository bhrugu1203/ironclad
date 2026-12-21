/** SI internally. Altitude describes position, never velocity. */
export function instruments(v: {x:number,y:number,z:number},altitude:number) {
  const speed=Math.round(Math.hypot(v.x,v.y,v.z)*3.6)
  return {speed,altitude:Math.round(altitude),status:speed===0?'HOVER':speed>=1235?'SUPERSONIC':'FLIGHT'}
}

export function dialogue(line:string) {
  const match=line.match(/^(ORA|Rex|Hale|Viktor Hale)\s*[•/:]\s*/i)
  const speaker=match?.[1]||'ORA'
  return {speaker,text:line.replace(match?.[0]||'','').replace(/^(ORA)\s*[•/:]\s*/i,'')}
}
