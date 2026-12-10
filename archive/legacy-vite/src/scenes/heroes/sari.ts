import type {Effect,Point,RunState} from '../../game/runtime.js';
import type {Knot,SpellRibbons} from '../SpellRibbons';
import {drawOriginalProjectile} from './original-five-vfx';
import {drawTempestCrown,drawTempestImpact} from './sari-tempest';

const PLUM=0x923c9e,ORCHID=0xe08be7,IVORY=0xffeed6,GOLD=0xffc162;
const FLOOR=-6;
const TAU=Math.PI*2;
const clamp=(value:number)=>Math.max(0,Math.min(1,value));
const polar=(p:Point,r:number,a:number,h=FLOOR):Knot=>[p.x+r*Math.cos(a),p.y+r*Math.sin(a),h];
const depth=(p:Point,a:number,forward:number,side:number,h=FLOOR):Knot=>
  [p.x+Math.cos(a)*forward-Math.sin(a)*side,p.y+Math.sin(a)*forward+Math.cos(a)*side,h];
const arc=(p:Point,r:number,a:number,half:number,h=FLOOR):Knot[]=>
  Array.from({length:33},(_,i)=>polar(p,r,a+half*(i/16-1),h));

function footfalls(batch:SpellRibbons,p:Point,a:number,ink:number,alpha:number) {
  for(const side of [-1,1]){
    const offset=side*9,z=side*8;
    batch.strip([depth(p,a,z-8,offset),depth(p,a,z+5,offset),depth(p,a,z+8,offset-side*3)],3,ink,alpha,false);
  }
}

function slash(batch:SpellRibbons,f:Effect,r:number,half:number,alpha:number,phase:number,reduced:boolean) {
  const heading=f.a??0,soft=f.empowered?GOLD:ORCHID,base=f.slot===0?0x985799:PLUM;
  const rim=arc(f,r,heading,half);
  batch.strip(rim,f.slot===0?2:3,soft,alpha*.72,false);
  if(half<Math.PI){
    for(const edge of [rim[0],rim[rim.length-1]]) batch.strip([[f.x,f.y,FLOOR],edge],1.7,soft,alpha*.37,false);
  }
  const height=reduced?13:f.slot===0?23:35;
  for(let i=0;i<32;i++){
    const point=(j:number,outer:boolean):Knot=>{
      const u=j/32,bow=Math.sin(Math.PI*u);
      return polar(f,r*(outer?1:1-(f.slot===0?.29:.39)*bow),heading+half*(2*u-1),height*bow);
    };
    const edge=point(i,true),tip=point(i+1,true),inner=point(i,false),next=point(i+1,false);
    const glint=reduced?1:.64+.36*Math.sin(Math.PI*clamp(phase*1.6-i/32+.42));
    batch.facet([edge,tip,next],base,alpha*glint);
    batch.facet([edge,next,inner],base,alpha*glint);
    batch.strip([edge,tip],f.empowered?5:3.3,soft,alpha*glint,false);
    if(i>8&&i<23)batch.strip([edge,tip],1.6,IVORY,alpha*glint,false);
  }
}

function sash(batch:SpellRibbons,f:Effect,reduced:boolean) {
  const {tx,ty,landX,landY,heavy}=f;
  if(tx===undefined||ty===undefined||landX===undefined||landY===undefined)return;
  const landing={x:landX,y:landY},target={x:tx,y:ty};
  const origin=heavy?f:target,anchor=heavy?target:f;
  const hand=heavy?landing:f,end=heavy?target:landing;
  const angle=Math.atan2(end.y-hand.y,end.x-hand.x),length=Math.hypot(end.x-hand.x,end.y-hand.y);
  const alpha=clamp(f.life/.24),phase=reduced?1:1-f.life/f.max;
  const ribbon:Knot[]=[],edge:Knot[]=[];
  for(let i=0;i<=12;i++){
    const t=i/12,fold=Math.sin(Math.PI*t)*Math.sin(4*t-phase*3)*(reduced?4:12);
    const point=depth(hand,angle,12+(length-12)*t,fold,31-11*t);
    ribbon.push(point);
    edge.push(depth(hand,angle,12+(length-12)*t,fold+3,33-11*t));
  }
  const accent=heavy?GOLD:ORCHID;
  batch.strip(ribbon,8,0xab3f56,alpha,false);
  batch.strip(edge,2.6,GOLD,alpha,false);
  batch.strip([ribbon[10],ribbon[11],ribbon[12]],3,IVORY,alpha,false);
  batch.strip(arc(anchor,heavy?29:18,0,Math.PI),heavy?3.5:2.5,accent,alpha*.85,false);
  const pathAngle=Math.atan2(landing.y-origin.y,landing.x-origin.x);
  const pathLength=Math.hypot(landing.x-origin.x,landing.y-origin.y);
  for(const fraction of [.20,.49,.76]){
    const at=depth(origin,pathAngle,pathLength*fraction,0);
    batch.strip([depth({x:at[0],y:at[1]},pathAngle,-4,-7),at,depth({x:at[0],y:at[1]},pathAngle,-4,7)],
      2.8,accent,alpha*.65,false);
  }
  footfalls(batch,landing,pathAngle,IVORY,alpha);
}

// Geometry is taken from the live cast, echo, and strike events. Timing here
// only controls the fading of marks, so walls and pause can't move a cue.
export function drawSariCombat(batch:SpellRibbons,g:RunState,reduced:boolean,painted:boolean) {
  const sea=g.sea;
  if(!sea)return;

  for(const f of g.fx){
    if(f.life<=0)continue;
    const a=f.a??0,age=f.max-f.life;
    if(f.kind==='spell'){
      switch(f.skill){
        case 'sari-0':
        case 'sari-1':{
          const duration=f.slot===0?.18:.29;
          if(f.range&&f.half&&age<duration){
            slash(batch,f,f.range,f.half,clamp((duration-age)/.13),age/duration,reduced);
          }
          break;
        }
        case 'sari-4':
          drawTempestCrown(batch,f,age,reduced);
          break;
        case 'sari-2':
          if(age<.24)footfalls(batch,f,a,f.empowered?GOLD:ORCHID,1-age/.24);
          break;
      }
    }else if(f.kind==='sari-keris-impact'){
      drawTempestImpact(batch,f,a,f.r??30,f.life/f.max,reduced);
    }else if(f.kind==='ring'&&f.r&&(f.flourish==='echo'||f.flourish==='sash')){
      const alpha=clamp(f.life/f.max),ink=f.slot===4||f.flourish==='sash'?GOLD:ORCHID;
      batch.strip(arc(f,f.r,0,Math.PI),4,ink,alpha,false);
      for(let i=0;i<6;i++){
        const angle=i*TAU/6;
        batch.strip([polar(f,f.r*.48,angle),polar(f,f.r*.78,angle+.14,reduced?FLOOR:17*alpha),
          polar(f,f.r,angle+.22)],4,ink,alpha);
      }
    }
  }

  for(const echo of sea.images){
    const ink=echo.slot===4?GOLD:ORCHID;
    batch.strip(arc(echo,echo.r,0,Math.PI),2.5,ink,.64,false);
    footfalls(batch,echo,echo.a??0,ink,.85);
  }
  for(const f of sea.fx){
    const alpha=clamp(f.life/f.max);
    if(f.kind==='sari-land'){
      footfalls(batch,f,f.a??0,IVORY,alpha);
      batch.strip(arc(f,g.p.r+7,0,Math.PI),2.8,IVORY,alpha,false);
    }else if(f.kind==='sari-sash')sash(batch,f,reduced);
  }
  if(!painted)for(const q of g.projs)if(q.kind==='kris')drawOriginalProjectile(batch,q,reduced,g.t);
}
