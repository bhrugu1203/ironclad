// The game reads action codes. This table turns the physical key into one, so
// the keyboard can be remapped without touching the gamepad or touch buttons,
// which already send action codes themselves.
export const actionsList=[
 ['Signature','Signature power','KeyF'],
 ['KeyJ','Strike','KeyE'],
 ['KeyK','Guard / parry','KeyQ'],
 ['KeyL','Dodge','KeyV'],
 ['Digit2','Rockets','KeyR'],
 ['KeyT','Grab / throw','KeyG'],
 ['KeyE','Dive slam','KeyT'],
 ['KeyQ','Shock wave','KeyZ'],
 ['KeyX','Fracture','KeyX'],
 ['KeyB','Air dash','KeyB'],
 ['KeyV','Flip','KeyK'],
 ['KeyU','Loop','KeyU'],
 ['KeyZ','Reversal','KeyL'],
 ['KeyF','Flight on / off','KeyJ'],
 ['AltLeft','Drift','AltLeft'],
 ['Tab','Focus target','Tab'],
 ['KeyI','Return to tower','KeyI'],
 ['KeyG','Coney Pier','Digit8'],
 ['Chart','Recovery map','Digit0'],
 ['Photo','Photo mode','Digit9'],
 ['KeyR','Restart','Backspace']
]
// Movement, menus and the number row stay put. They can't be reassigned.
const fixed=new Set(['KeyW','KeyA','KeyS','KeyD','Space','KeyC','ControlLeft','ShiftLeft','ShiftRight','Escape','Enter','KeyP','KeyH','KeyM','KeyN','KeyO','KeyY',
 'Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','Comma','F3'])
const store='ironclad.keys'
const known=new Map(actionsList.map(([code,,key])=>[code,key]))
export const keyName=k=>({Backspace:'⌫',AltLeft:'Alt',AltRight:'R Alt',Tab:'Tab',Semicolon:';',Quote:'\'',Slash:'/',Period:'.',BracketLeft:'[',BracketRight:']',Backslash:'\\',Minus:'-',Equal:'=',Backquote:'`',CapsLock:'Caps'})[k]
 ??k.replace(/^(Key|Digit)/,'')

export function keyboard(){
 let binds=new Map(known),lookup
 try{
  const saved=JSON.parse(localStorage.getItem(store)||'{}')
  for(const [code,key] of Object.entries(saved))if(known.has(code)&&typeof key==='string'&&!fixed.has(key))binds.set(code,key)
  if(new Set(binds.values()).size!==binds.size)binds=new Map(known)
 }catch{}
 const index=()=>{lookup=new Map([...binds].map(([code,key])=>[key,code]))}
 index()
 const down=new Map()
 function translate(key){
  if(lookup.has(key))return lookup.get(key)
  // A key whose old job moved elsewhere does nothing until it is assigned.
  return known.has(key)&&!fixed.has(key)?'Unassigned':key
 }
 // Only real key presses are translated. Pads, touch and tests send codes.
 function press(e){
  if(!e.isTrusted)return e.code
  if(!e.repeat)down.set(e.code,translate(e.code))
  return down.get(e.code)??translate(e.code)
 }
 function release(e){
  if(!e.isTrusted)return e.code
  const code=down.get(e.code)??e.code
  down.delete(e.code)
  return code
 }
 function save(){
  index()
  try{localStorage.setItem(store,JSON.stringify(Object.fromEntries([...binds].filter(([c,k])=>known.get(c)!==k))))}catch{}
 }
 // Give the key to this action. Whoever had it takes the old key in return.
 function assign(code,key){
  if(!known.has(code)||fixed.has(key))return false
  const old=binds.get(code),owner=lookup.get(key)
  if(owner)binds.set(owner,old)
  binds.set(code,key);save();return true
 }
 return {press,release,assign,held:code=>[...down.values()].includes(code),
  label:code=>keyName(binds.get(code)??code),key:code=>binds.get(code)??code,
  reset(){binds=new Map(known);save()},forget:()=>down.clear()}
}
