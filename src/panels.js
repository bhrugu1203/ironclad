import {suits} from './suits.js'
import {tracks,TOP,price,upgradeCost,levelFloor,slots,inks,achievements} from './career.js'
import {story,trials,modes,medalNames,medalOf,par} from './missions.js'
// Garage, mission board and debrief dialogs. They only read and call the
// career and mission objects; no game rules live here.
const by=id=>document.getElementById(id),n=x=>Math.floor(x).toLocaleString('en-US')
const hex=c=>'#'+c.toString(16).padStart(6,'0')
const medal=r=>'<span class="medal" data-rank="'+r+'" title="'+medalNames[r]+'">'+medalNames[r]+'</span>'
export function makePanels({career,suit,launch,repainted,click,before,resume,menu,rotate}){
 const garage=by('garage'),board=by('board'),debrief=by('debrief'),chip=by('careerChip')
 let tab='suit',page='story',after=null
 const cr=v=>n(v)+' credits'
 function open(d){before();if(!d.open)d.showModal()}
 function head(title,tabs,current){
  return '<div class="head"><h2>'+title+'</h2><div class="tabs" role="tablist">'+tabs.map(([id,name])=>'<button role="tab" data-tab="'+id+'" aria-selected="'+(id===current)+'">'+name+'</button>').join('')+'</div><button class="shut" data-close aria-label="Close"><svg aria-hidden="true"><use href="#i-x"/></svg></button></div>'
 }
 function wallet(){
  const d=career.data,l=career.level,a=levelFloor(l),b=levelFloor(l+1)
  return '<div class="wallet"><div><b>Level '+l+'</b><span>'+career.rank+'</span></div><div class="gauge"><u style="width:'+100*(d.xp-a)/(b-a)+'%"></u></div><div><b>'+n(d.credits)+'</b><span>credits</span></div></div>'
 }
 function drawGarage(){
  const i=suit(),own=career.owns(i),kit=suits[i],levels=career.levels(i),d=career.data
  let body=''
  if(tab==='suit'){
   body='<h3>'+kit.title+'</h3>'
   if(!own)body+='<p>Test-fly this suit in Free flight any time. License it to use it in missions, patrols and invasions.</p><button class="buy" data-buy '+(d.credits<price(i)?'disabled':'')+'>License for '+cr(price(i))+'</button>'
   body+=tracks.map(([name,,note,step],k)=>{
    const at=levels[k],cost=upgradeCost(at),full=at>=TOP
    return '<div class="track-row"><div><b>'+name+'</b><small>'+note+', '+step+' per level</small></div><div class="pips" aria-label="Level '+at+' of '+TOP+'">'+Array.from({length:TOP},(_,p)=>'<i class="'+(p<at?'on':'')+'"></i>').join('')+'</div><button data-up="'+k+'" '+(!own||full||d.credits<cost?'disabled':'')+'>'+(full?'Maxed':n(cost))+'</button></div>'
   }).join('')
  }else if(tab==='paint'){
   const p=d.paint[i]??{}
   body='<h3>'+kit.title+'</h3>'+slots.map(([id,name])=>'<fieldset><legend>'+name+'</legend><div class="inks">'+
    '<button data-ink="'+id+'" data-color="" class="factory" aria-pressed="'+(p[id]===undefined)+'">Factory</button>'+
    inks.map(c=>'<button data-ink="'+id+'" data-color="'+c+'" style="background:'+hex(c)+'" aria-label="'+name+' '+hex(c)+'" aria-pressed="'+(p[id]===c)+'"></button>').join('')+
    '<label class="custom"><input type="color" data-pick="'+id+'" value="'+hex(p[id]??0xc8321f)+'">Custom</label></div></fieldset>').join('')
  }else{
   body='<h3>Today’s contracts</h3>'+career.daily().map(c=>'<div class="goal '+(c.paid?'done':'')+'"><div><b>'+c.title+'</b><small>'+(c.paid?'Paid':'300 XP and 400 credits')+'</small></div><span>'+n(c.have)+' / '+n(c.limit)+'</span><div class="gauge"><u style="width:'+100*Math.min(1,c.have/c.limit)+'%"></u></div></div>').join('')+
    '<h3>Achievements</h3>'+achievements.map(([id,title,note,key,limit])=>{const done=d.done.includes(id);return '<div class="goal '+(done?'done':'')+'"><div><b>'+title+'</b><small>'+note+'</small></div><span>'+(done?'Done':n(Math.min(limit,career.lookup(key)))+' / '+n(limit))+'</span></div>'}).join('')
  }
  const keep=garage.querySelector('.body')?.scrollTop??0
  garage.innerHTML='<div class="panel">'+head('Garage',[['suit','Upgrades'],['paint','Paint'],['goals','Contracts']],tab)+wallet()+'<div class="body">'+body+'</div>'+(career.persistent?'':'<footer>Progress is not being saved in this browser.</footer>')+'</div>'
  garage.querySelector('.body').scrollTop=keep
 }
 function drawBoard(){
  const d=career.data;let body=''
  const row=(kind,id,title,note,side,locked)=>'<button class="mission" data-go="'+kind+'" data-id="'+id+'" '+(locked?'disabled':'')+'><b>'+title+'</b><small>'+note+'</small><span>'+side+'</span></button>'
  if(page==='story')body=story.map((m,i)=>row('story',i,(i+1)+'. '+m.title,i>d.story?'Finish the mission before it first.':m.brief,i<d.story?'Done':i===d.story?'Next':'Locked',i>d.story)).join('')
  else if(page==='trials')body=trials.map((t,i)=>{const r=par(t),best=JSON.parse(localStorageGet('ironclad.ghost.'+t.id)||'null')?.t;return row('trial',i,t.title,t.note+'. '+(r.len/1000).toFixed(1)+' km. Gold '+r.times[2].toFixed(1)+' s'+(best?', your best '+best.toFixed(2)+' s':''),medal(d.medals['trial.'+t.id]??0))}).join('')
  else body=Object.entries(modes).map(([id,m])=>row(id,0,m.title,m.note+' Gold at '+(id==='survival'?'wave '+m.medals[2]:m.medals[2]+' '+m.unit)+'.'+(d.best[id]?' Your best: '+d.best[id]+'.':''),medal(d.medals[id]??0))).join('')+
   '<h3>Survival leaderboard</h3>'+(d.board.length?'<ol class="board">'+d.board.map(b=>'<li><b>'+n(b.score)+'</b><span>Wave '+b.wave+'</span><span>'+suits[b.suit].title+'</span><span>'+b.day+'</span></li>').join('')+'</ol>':'<p>No runs yet. Your ten best scores on this device appear here.</p>')
  board.innerHTML='<div class="panel">'+head('Missions',[['story','Story'],['modes','Arcade'],['trials','Time trials']],page)+'<div class="body">'+body+'</div></div>'
 }
 function localStorageGet(k){try{return localStorage.getItem(k)}catch{return null}}
 function result(r){
  after=r
  debrief.innerHTML='<div class="panel"><div class="head"><h2>'+r.title+'</h2></div>'+(r.won&&r.kind!=='story'&&r.rank?medal(r.rank):'')+'<dl>'+r.rows.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+(typeof v==='number'?n(v):v)+'</dd></div>').join('')+'</dl><div class="choices">'+
   (r.next!=null?'<button data-next autofocus>Next: '+story[r.next].title+'</button>':'')+(r.retry?'<button data-retry autofocus>Retry from checkpoint</button>':'<button data-again>Play again</button>')+'<button data-free>Free flight</button><button data-menu>Main menu</button></div></div>'
  open(debrief)
 }
 function refresh(){
  const l=career.level,t='Level '+l+'  ·  '+n(career.data.credits)
  if(chip.lastElementChild.textContent!==t)chip.lastElementChild.textContent=t
  if(garage.open)drawGarage()
 }
 garage.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b){if(!e.target.closest('.panel')&&!moved)garage.close();return}
  if(b.dataset.close!==undefined)return garage.close()
  if(b.dataset.tab)tab=b.dataset.tab
  else if(b.dataset.buy!==undefined)career.buy(suit())
  else if(b.dataset.up)career.upgrade(suit(),+b.dataset.up)
  else if(b.dataset.ink){career.paint(suit(),b.dataset.ink,b.dataset.color?+b.dataset.color:null);repainted()}
  const key=[...b.attributes].filter(a=>a.name.startsWith('data-')).map(a=>'['+a.name+'="'+a.value+'"]').join('')
  click();repainted(true);drawGarage();garage.querySelector(key)?.focus({preventScroll:true})
 })
 garage.addEventListener('change',e=>{const id=e.target.dataset.pick;if(id){career.paint(suit(),id,parseInt(e.target.value.slice(1),16));repainted();drawGarage()}})
 // The space beside the panel turns the suit.
 let grab=null,moved=false
 garage.addEventListener('pointerdown',e=>{moved=false;if(e.target===garage){grab=e.clientX;garage.setPointerCapture(e.pointerId)}})
 garage.addEventListener('pointermove',e=>{if(grab!==null){if(Math.abs(e.clientX-grab)>1)moved=true;rotate((e.clientX-grab)*.012);grab=e.clientX}})
 garage.addEventListener('pointerup',()=>grab=null)
 board.addEventListener('click',e=>{
  if(e.target===board)return board.close()
  const b=e.target.closest('button');if(!b)return
  if(b.dataset.close!==undefined)return board.close()
  click()
  if(b.dataset.tab){page=b.dataset.tab;drawBoard();board.querySelector('[data-tab="'+page+'"]').focus();return}
  board.close();launch(b.dataset.go,+b.dataset.id)
 })
 debrief.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return
  const r=after;after=null;debrief.close();click()
  if(b.dataset.next!==undefined)launch('story',r.next)
  else if(b.dataset.retry!==undefined)launch(null)
  else if(b.dataset.again!==undefined)launch(r.kind,r.id)
  else if(b.dataset.free!==undefined)resume()
  else menu()
 })
 debrief.addEventListener('cancel',e=>{e.preventDefault();after=null;debrief.close();menu()})
 chip.onclick=()=>show('garage')
 function show(which,t){click();if(which==='garage'){if(t)tab=t;drawGarage();open(garage)}else{if(t)page=t;drawBoard();open(board)}}
 return {show,result,refresh,get open(){return garage.open||board.open||debrief.open},close(){for(const d of [garage,board,debrief])if(d.open)d.close()}}
}
