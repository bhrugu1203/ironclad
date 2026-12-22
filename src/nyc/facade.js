import * as T from 'three'
import {CORE} from './map.js'

// Procedural New York facades. Every window, cornice and storefront is
// evaluated in metres on the wall, box-filtered against the pixel footprint
// and faded to its own average, so a skyline ten kilometres away is steady.
const common=`
uniform float nycDusk,nycTime,nycWet,nycSnow;
float nh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float nn(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(nh(a),nh(a+vec2(1,0)),f.x),mix(nh(a+vec2(0,1)),nh(a+1.),f.x),f.y);}
`
// Spheres a damaged building can lose before the smallest is forgotten.
export const HOLES=40
function hook(material,uniforms,vertex,fragment,surface,after=''){
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms)
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+vertex.head)
      .replace('#include <begin_vertex>','#include <begin_vertex>\n'+vertex.body)
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+common+fragment)
      .replace('#include <color_fragment>',surface)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=nRough;')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=nMetal;')
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(nTilt,0.)).xyz);')
      .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=nGlow;')
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        reflectedLight.directDiffuse*=nLit;reflectedLight.directSpecular*=nLit;
        reflectedLight.indirectDiffuse*=nOpen;reflectedLight.indirectSpecular*=nMirror;`+after)
  }
  material.customProgramCacheKey=()=>material.name
  return material
}
export function facadeMaterial(uniforms,wound=null){
  const m=new T.MeshStandardMaterial({color:0xffffff,envMapIntensity:1.15})
  m.name='New York facades'
  if(wound){m.name='Damaged New York facades';m.side=T.DoubleSide;m.wound=wound}
  return hook(m,wound?{...uniforms,...wound}:uniforms,{
    head:'attribute vec4 face,info;varying vec4 vFace;varying vec3 vCity;varying vec3 vSide;flat varying vec4 vInfo;'+(wound?'uniform vec3 nOrigin;varying vec3 vLocal;':''),
    body:'vFace=face*.1;vInfo=info;vSide=normal;'+(wound?'vLocal=position;vCity=position+nOrigin;':'vCity=(modelMatrix*vec4(position,1.)).xyz;')
  },`
  varying vec4 vFace;varying vec3 vCity;varying vec3 vSide;flat varying vec4 vInfo;
  ${wound?`varying vec3 vLocal;uniform vec4 nHole[${HOLES}];uniform float nHeat[${HOLES}];uniform int nHoles;uniform vec2 nCut;`:''}
  float bandpass(float x,float a,float b,float w){w=max(w,.001);return clamp((x-a)/w+.5,0.,1.)*clamp((b-x)/w+.5,0.,1.);}
  vec3 brickTone(float s){
    return s<.2?vec3(.235,.085,.052):s<.38?vec3(.30,.145,.085):s<.55?vec3(.37,.265,.17):s<.7?vec3(.165,.072,.052):s<.86?vec3(.42,.345,.25):vec3(.245,.205,.175);
  }
  `,`
  float style=floor(vInfo.x+.5),seed=vInfo.y/255.,foot=vInfo.z*2.;
  float roof=step(.6,vSide.y),flood=step(1.5,vInfo.w);
  float y=vCity.y,u=vFace.x,top=vFace.z,wallLength=max(1.,vFace.w);
  float nRough=.86,nMetal=0.,nOpen=1.,nMirror=1.;vec3 nGlow=vec3(0.),nTilt=vec3(0.),tone;
  ${wound?`
  bool inner=style>10.5;
  float edge=1e3,heat=0.,win0=0.;
  vec3 cell=floor(vLocal/vec3(.62,.5,.62));
  float jag=nh(cell.xz*1.7+cell.y*7.13),lump=nn(vLocal.xz*.42+vLocal.y*.31);
  for(int i=0;i<${HOLES};i++){
    if(i>=nHoles)break;
    vec4 h=nHole[i];
    vec3 g=(vLocal-h.xyz)/h.w;float big=nn(vec2(atan(g.x+g.z,g.y)*2.6+h.x,(g.x-g.z)*1.9+h.y));
    float d=length(vLocal-h.xyz)-h.w*(inner?.8:1.)*(.66+.56*big)-(jag-.5)*min(1.3,h.w*.26);
    if(d<edge){edge=d;heat=nHeat[i];}
  }
  if(edge<0.)discard;
  float tear=(lump+jag)*1.7-1.;
  if(vLocal.y<nCut.x+tear||vLocal.y>nCut.y+tear)discard;
  float cinder=edge;edge=min(edge,min(abs(vLocal.y-nCut.x-tear),abs(vLocal.y-nCut.y-tear)));
  `:''}
  float seed2=fract(seed*17.31+.37),seed3=fract(seed*41.7+.11);
  float grime=nn(vec2(u*.11+seed*90.,y*.045)),grain=nn(vCity.xz*.9+y*1.7);
  // Height field sun line for daylight. A low dusk sun only reaches the top
  // of the skyline.
  float nLit=mix(smoothstep(-1.4,1.4,y-vFace.y),smoothstep(24.,115.,y),nycDusk);
  ${wound?`if(inner){
    // Bare rooms behind the wall: carpet, ceiling panels and plaster.
    vec2 tile=vCity.xz/1.3;float lit=step(.35,nh(vec2(floor(y/3.4),seed*50.)));
    float wear=.72+.4*nn(vCity.xz*.6+y);
    if(vSide.y>.6)tone=mix(vec3(.17,.15,.13),vec3(.1,.13,.17),step(.5,seed))*wear;
    else if(vSide.y<-.6){tone=vec3(.42,.41,.39)*wear;nGlow=lit*vec3(1.,.86,.66)*bandpass(fract(tile.x*.34),.3,.62,.02)*bandpass(fract(tile.y*.5),.36,.64,.02)*1.5;}
    else tone=mix(vec3(.46,.43,.38),vec3(.33,.37,.4),seed2)*wear;
    nLit=mix(.3,.06,nycDusk);nOpen=.55;nMirror=.2;
  }else `:''}if(style>9.5){
    // Abstract video walls. No brands anywhere in this city.
    vec2 p=vec2(u/wallLength,(y-foot)/max(1.,top-foot));
    float mode=floor(seed*4.99),t=nycTime*(.25+seed2*.5)+seed*40.;
    vec3 a=.5+.5*cos(6.283*(seed+vec3(0.,.33,.67))),b=.5+.5*cos(6.283*(seed2+t*.03+vec3(.1,.45,.72)));
    float k=mode<1.?.5+.5*sin(p.y*9.+sin(p.x*7.+t)*2.+t*2.):mode<2.?step(.5,fract((p.x+p.y)*4.-t*.6)):mode<3.?smoothstep(.31,.27,abs(length((p-.5)*vec2(1.4,1.))-.12-.22*fract(t*.4))):step(.45,nh(floor(vec2(p.x*9.,p.y*13.+t*3.))));
    vec3 image=mix(a*a,b,k);
    image=mix(image,vec3(1.),.8*bandpass(p.y,.44,.56,.01)*step(.18,p.x)*step(p.x,.82)*step(.3,nh(vec2(floor(p.x*17.),floor(t*.2)))));
    float edge=bandpass(p.x,.015,.985,fwidth(p.x))*bandpass(p.y,.02,.98,fwidth(p.y));
    tone=vec3(.02);nRough=.35;nGlow=image*edge*mix(.95,2.1,nycDusk);
  }else if(style>8.5){tone=mix(vec3(.24,.47,.4),vec3(.36,.58,.49),grime)*(.82+.25*grain);nRough=.62;nGlow=flood*nycDusk*vec3(.17,.31,.26);
  }else if(style>7.5){
    // Polished crown with rows of triangular lights.
    float cell=abs(fract(u/3.4)-.5),lamp=smoothstep(.04,.0,cell-.34*(1.-fract(y/8.2)))*step(fract(y/8.2),.82);
    tone=mix(vec3(.73,.76,.78),vec3(.25,.3,.33),lamp*.8);nRough=.24;nMetal=.86;nGlow=lamp*nycDusk*vec3(2.4,1.95,1.3);
  }else if(style>6.5){tone=mix(vec3(.23,.245,.26),vec3(.33,.34,.35),grime);
    if(seed>.94)tone=vec3(.55,.05,.02)*.6,nGlow=vec3(1.6,.08,.03)*(.35+.65*nycDusk)*(.55+.45*sin(nycTime*2.4));
    else if(seed>.8)tone=vec3(.32,.4,.47);else if(seed>.6)tone=vec3(.15,.095,.055);else if(seed<.1)tone=vec3(.06,.45,.6),nGlow=vec3(.12,1.15,1.6)*(.5+.9*nycDusk);
    nRough=.5;nMetal=.45;
  }else if(style>5.5){tone=mix(vec3(.12,.115,.105),vec3(.34,.325,.295),seed)*(.8+.3*grime);nRough=.92;
  }else if(roof>.5){
    float kind=fract(seed*7.7);
    tone=kind<.45?vec3(.052,.05,.05):kind<.78?vec3(.135,.125,.112):kind<.9?vec3(.33,.32,.3):vec3(.13,.065,.047);
    tone*=.76+.28*nn(vCity.xz*.16+seed*31.)+.17*grain;
    float seam=bandpass(fract(vCity.x/7.),.0,.03,fwidth(vCity.x/7.))+bandpass(fract(vCity.z/9.),.0,.024,fwidth(vCity.z/9.));
    tone*=1.-.16*clamp(seam,0.,1.);nRough=mix(.95,.42,nycWet);
    float settled=nycSnow*smoothstep(.05,.45,nn(vCity.xz*.23+seed*9.)+.25);tone=mix(tone,vec3(.72,.77,.84),settled*.92);nRough=mix(nRough,.9,settled);
  }else{
    bool curtain=style<.5||abs(style-4.)<.5;
    float bay=curtain?(1.45+1.6*seed2):style<2.5&&style>1.5?1.9+.6*seed2:2.5+1.4*seed2;
    float storey=curtain?3.95:3.35+.4*seed3;
    bay=wallLength/max(1.,floor(wallLength/bay+.35));
    vec2 q=vec2(u/bay,(y-.9)/storey),id=floor(q),f=fract(q),w=fwidth(q);
    // Average coverage takes over before the grid can shimmer.
    float fine=1.-smoothstep(.34,.95,max(w.x,w.y));
    float room=nh(id+floor(seed*255.)*vec2(3.1,7.7)),room2=nh(id*1.7+seed*91.+11.);
    float win,trim=0.,cover;vec3 wall,pane;
    if(curtain){
      float mull=.035+.05*seed3,spandrel=.2+.14*seed2;
      win=bandpass(f.x,mull,1.-mull,w.x)*bandpass(f.y,spandrel,.985,w.y);
      cover=(1.-2.*mull)*(.985-spandrel);
      pane=style<1.?mix(vec3(.018,.055,.085),vec3(.035,.09,.11),seed3):mix(vec3(.012,.017,.024),vec3(.04,.03,.02),step(.72,seed3));
      wall=style<1.?mix(vec3(.09,.14,.17),vec3(.25,.29,.31),seed2):mix(vec3(.03,.033,.038),vec3(.1,.075,.05),step(.72,seed3));
    }else{
      float a=.27-.07*seed3,b=1.-a,lo=.27,hi=.83-.06*seed2;
      // Paired sashes are common on prewar apartment houses.
      float paired=step(.56,seed3),mid=paired*bandpass(f.x,.485,.515,w.x);
      win=bandpass(f.x,a,b,w.x)*bandpass(f.y,lo,hi,w.y)*(1.-mid);
      cover=(b-a)*(hi-lo);
      trim=bandpass(f.x,a-.05,b+.05,w.x)*(bandpass(f.y,lo-.075,lo,w.y)+.8*bandpass(f.y,hi,hi+.065,w.y));
      wall=style<1.5?brickTone(seed):style<2.5?mix(vec3(.135,.062,.042),vec3(.29,.175,.115),seed2):style<3.5?mix(vec3(.36,.295,.21),vec3(.5,.435,.335),seed2):mix(vec3(.235,.22,.2),vec3(.39,.36,.315),seed2);
      if(style<1.5||style>1.5&&style<2.5){
        float course=bandpass(fract(y/.21),.0,.16,fwidth(y/.21));
        wall*=1.-.17*course*(1.-smoothstep(.2,.8,fwidth(y/.21)));
        wall*=.93+.14*nh(floor(vec2(u/.42+.5*mod(floor(y/.21),2.),y/.21)))*(1.-smoothstep(.2,.8,fwidth(u/.42)));
      }else{
        float joint=bandpass(fract(y/1.18),.0,.03,fwidth(y/1.18))+bandpass(fract(u/2.3),.0,.016,fwidth(u/2.3));
        wall*=1.-.18*joint*(1.-smoothstep(.1,.5,fwidth(u/2.3)));
      }
      wall*=.78+.35*grime;
      // Rain streaks under the sills and soot near the street.
      wall*=1.-.13*nn(vec2(u*2.3,y*.08))*smoothstep(.27,.0,f.y)*fine;
      wall*=mix(.82,1.,smoothstep(0.,16.,y));
      pane=vec3(.018,.024,.032);
    }
    win=mix(cover,win,fine);
    // Recess shade, reveals and blinds give the opening real depth.
    float recess=smoothstep(.16,.0,(curtain?.985:.8)-f.y)*fine;
    float blind=step(.52,room2)*step(1.-.55*fract(room2*9.1),f.y)*(curtain?.35:.85);
    pane=mix(pane,vec3(.25,.235,.205)*(.6+.4*room),blind*.72*fine);
    pane*=1.-.55*recess;
    if(!curtain)wall=mix(wall,wall*1.28+.03,trim*fine);
    // Vertical piers and string courses break up tall flat elevations.
    float height=top-y,crown=curtain?0.:smoothstep(.0,.05,height)*(1.-smoothstep(1.35,1.5,height));
    wall=mix(wall,wall*1.23+.025,crown);
    if(!curtain)wall*=1.-.45*bandpass(height,1.5,2.1,fwidth(y))*(1.-smoothstep(.5,2.,fwidth(y)));
    win*=step(1.5,height+(curtain?2.:0.));
    if(!curtain&&top-foot>45.)wall*=1.+.09*step(.5,fract(q.x*.25))*fine;
    // Shops, lobbies and awnings.
    float shop=foot<1.?1.-smoothstep(4.25,4.4,y):0.;
    if(shop>0.){
      float sx=u/6.4,sw=fwidth(sx),n=nh(vec2(floor(sx),seed*200.));
      float glass=bandpass(fract(sx),.05,.95,sw)*bandpass(y,.55,3.05,fwidth(y));
      vec3 sign=.016+.12*pow(.5+.5*cos(6.283*(n*3.+vec3(0.,.22,.5))),vec3(2.2));sign=mix(vec3(dot(sign,vec3(.33))),sign,.62);
      vec3 front=mix(wall*.6,sign,bandpass(y,3.1,4.05,fwidth(y))*step(.34,n));
      wall=mix(wall,front,shop);pane=mix(pane,vec3(.05,.055,.06),shop);
      win=mix(win,glass*step(.12,n),shop);
      nGlow+=shop*win*mix(vec3(1.,.72,.42),vec3(.72,.86,1.),step(.6,n))*(.035+.5*nycDusk)*(.6+.4*nn(vec2(u*.8,seed*99.)))*smoothstep(3.6,1.,y);
      nGlow+=shop*sign*bandpass(y,3.1,4.05,fwidth(y))*step(.34,n)*nycDusk*.65;
    }else{
      float occupied=curtain?.44:.36,on=step(1.-occupied,room);
      // Offices light whole floors. Apartments light one room at a time.
      if(curtain)on=max(on*step(.35,nh(vec2(id.y,seed*77.))),step(.84,nh(vec2(id.y*1.9,seed*53.))));
      vec3 lamp=mix(vec3(1.,.64,.3),vec3(.82,.9,1.),step(curtain?.42:.86,room2));
      float amount=mix(occupied*.62,on*(.45+.75*room2),fine);
      nGlow+=lamp*win*amount*(.012+1.05*nycDusk)*(1.-.45*blind);
    }
    tone=mix(wall,pane,win);${wound?'win0=win;':''}
    nRough=mix(curtain?.38:.88,.07+.05*room,win);
    nMetal=mix(curtain?.3:0.,.0,win);
    // Slightly uneven panes: each one catches a different piece of the sky.
    nMirror=mix(.55,(curtain?2.7:2.6)*(.62+.6*room),win);
    nTilt=(vec3(room,room2,nh(id+5.))-.5)*(curtain?.055:.08)*win*fine;
    nOpen=mix(.62,1.,smoothstep(0.,34.,y));
    nGlow+=flood*nycDusk*mix(vec3(1.,.83,.58),vec3(.62,.8,1.),step(.6,seed))*tone*1.5;
  }
  if(style>3.5&&style<9.5)nRough=mix(nRough,nRough*.7,nycWet);
  if(style<5.5&&roof<.5)tone=mix(vec3(dot(tone,vec3(.3,.59,.11))),tone,1.16);
  ${wound?`
  if(!gl_FrontFacing&&!inner){
    // The back of the facade: plaster, with daylight in the windows.
    tone=mix(vec3(.36,.34,.31)*(.7+.4*grime),vec3(.04),win0);nGlow=win0*mix(vec3(.5,.62,.74),vec3(.05,.07,.12),nycDusk);
    nLit=.12;nOpen=.5;nMirror=.15;nRough=.9;nMetal=0.;nTilt=vec3(0.);
  }
  float burn=smoothstep(.1,2.6,edge+lump*.9);
  tone*=mix(.1,1.,burn);nMirror*=burn;nGlow*=burn;nRough=mix(.95,nRough,burn);
  nGlow+=vec3(2.6,.5,.06)*heat*smoothstep(.26,0.,cinder)*smoothstep(.42,.75,nn(vLocal.xz*.8+vLocal.y*.9))*(.4+jag);
  `:''}
  diffuseColor.rgb=tone;
  `)
}
export function groundMaterial(uniforms,map,far){
  const m=new T.MeshStandardMaterial({color:0xffffff,map})
  m.name=far?'New York region':'New York streets'
  if(far){m.polygonOffset=true;m.polygonOffsetFactor=1;m.polygonOffsetUnits=60}
  return hook(m,uniforms,{head:'varying vec3 vCity;',body:'vCity=(modelMatrix*vec4(position,1.)).xyz;'},
  `varying vec3 vCity;${far?'uniform sampler2D nycTiles;uniform vec4 nycTileArea;':''}`,`
  if(diffuseColor.a<.5)discard;
  ${far?`if(texture2D(nycTiles,(vCity.xz-nycTileArea.xy)*nycTileArea.zw).r>.5)discard;
  if(abs(vCity.x)<${CORE.x.toFixed(1)}&&vCity.z>${CORE.north.toFixed(1)}&&vCity.z<${CORE.south.toFixed(1)})discard;`:''}
  float nRough=.93,nMetal=0.,nLit=1.,nOpen=.8,nMirror=1.;vec3 nGlow=vec3(0.),nTilt=vec3(0.);
  float close=1.-smoothstep(30.,190.,length(vViewPosition));
  vec3 base=diffuseColor.rgb;
  float green=clamp((base.g-max(base.r,base.b))*14.,0.,1.);
  float n1=nn(vCity.xz*.37),n2=nn(vCity.xz*3.1),n3=nh(floor(vCity.xz*23.));
  diffuseColor.rgb*=.86+.2*n1+close*(.17*(n2-.5)+.15*(n3-.5));
  // Tar seams and wear on the carriageway.
  float dark=1.-smoothstep(.035,.09,max(base.r,max(base.g,base.b)));
  diffuseColor.rgb*=1.-close*dark*.3*smoothstep(.055,.0,abs(nn(vCity.xz*.21+7.)-.5));
  float puddle=nycWet*smoothstep(.44,.66,n1)*(1.-green);
  nRough=mix(.93,.09,puddle);diffuseColor.rgb*=1.-.38*nycWet*(1.-green*.5);
  // Snow holds on lawns and pavements first. Traffic keeps the lanes grey.
  float settled=nycSnow*clamp(mix(.95,.34,dark*(1.-green))+.35*(n1-.5),0.,1.);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.79,.86),settled);nRough=mix(nRough,.93,settled);
  // Street lamps pool on the pavement every thirty metres after sunset.
  vec2 lampCell=fract(vCity.xz/31.)-.5;
  float pool=${far?'.42':'mix(.42,exp(-dot(lampCell,lampCell)*15.)*1.25,1.-smoothstep(200.,800.,length(vViewPosition)))'};
  nGlow=nycDusk*base*(1.-green*.82)*vec3(1.55,.93,.45)*pool*${far?'1.35':'1.5'};
  nLit=mix(1.,.1,nycDusk);
  `)
}
