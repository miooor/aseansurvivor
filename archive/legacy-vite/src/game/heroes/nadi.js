import {firstCircleContact,inDirectedLine,segmentHitsCircle} from '../geometry.js';
import {basicProjectileCount,buddhaLotusDuration} from '../skill-ranks.js';
import {installKitState} from './direct-skills.js';
import {SPECIALIZATIONS} from '../../content/specializations.js';

const ID='nadi';
const GOLD='#f6cb7d';
export const THOUSAND_PALMS_RADIUS=105;
const RESOUNDING_PALMS_RADIUS=155;
export const THOUSAND_PALMS_BEAT=.24;
export const THOUSAND_PALMS_BEATS=9;
export const THOUSAND_PALMS_DURATION=THOUSAND_PALMS_BEATS*THOUSAND_PALMS_BEAT;
const PALMS_PER_BEAT=11;
const BUDDHA_PALM_RANGE=250, BUDDHA_PALM_SPEED=500;
const RECALL_MAX=9, MEMORY_TIME=6;
const PALMS_MOVE_MULTIPLIER=1.2;
const WAVE_RANGE=300, WAVE_WIDTH=140, RECALL_WAVE_WIDTH=180, WAVE_SPEED=780;
const FLURRY_WAVE_RANGE=390, FLURRY_WAVE_MULTIPLIER=.65;
const PERFECT_GUARD_WINDOW=.4;
export const STILL_PALM_RADIUS=95;
const GUARD_HIT_COOLDOWN=.6, GUARD_PUSH=425;
const RETURN_PALM_RANGE=240, RETURN_PALM_ARC=.35;
const LOTUS_HIT_COOLDOWN=1, LOTUS_BOOST_TIME=1.2, LOTUS_BOOST_MULTIPLIER=1.35;
const LOTUS_REBOUND_TIME=.45, LOTUS_REBOUND_MULTIPLIER=1.25;

export function thousandPalmsMoveMultiplier(g){
  const kit=g.roster.nadi;
  return g.hero.id===ID&&kit?.raid===g.raid&&kit?.barrage?PALMS_MOVE_MULTIPLIER:1;
}

export function lotusBounds(width,height,radius){
  const halfW=width/2,halfH=height/2;
  const r=Math.min(radius,halfW*.72,halfH*.72);
  return {halfW,halfH,radius:r,edgeX:halfW-r,edgeY:halfH-r};
}

export const clampLotusAxis=(value,edge)=>Math.max(-edge,Math.min(edge,value));

export function installNadi(api){
  const {HEROES,CAST,AUTO,HOOKS,aimDir,nearest,each,hit,rm}=api;
  const hero=HEROES.nadi={id:'nadi',name:'Nadi',country:'Myanmar',role:'Monk scholar · ranged palm strikes',hp:115,speed:180,ultNeed:60,basicDamage:14,
    identity:{title:'Monk of Mingun',name:'Perfect Recall',color:GOLD,max:RECALL_MAX,key:'E',
      inspiration:'Inspired by Mingun Sayadaw (1911–1993), the Burmese Buddhist scholar renowned for reciting the Tipiṭaka from memory.',
      loop:'Build Recall with palm hits or a perfect guard. While Thousand Palms is active, spend full Recall to send the rest of the flurry forward with Hand of Buddha.',
      hint:'Palm hits build Recall',ready:'E · Unleash Perfect Recall'},
    skills:[
      {key:'',name:'Buddha Palm',desc:`Launch a golden palm at a foe within ${BUDDHA_PALM_RANGE} units for 14 damage every 0.65s. Each hit adds 1 Recall and refreshes its 6s timer.`,up:'+25% damage. Aim one more palm at another foe at ranks 3 and 5.',cd:.65},
      {key:'Q',name:'Thousand Palms',baseDamage:.65,damageLabel:'Damage per palm',desc:`Move 20% faster and strike nearby foes up to 99 times over ${THOUSAND_PALMS_DURATION.toFixed(2)}s. Each beat that lands earns 1 Recall, or 2 if it crits. Cast an empowered E to send the remaining palms forward.`,up:'+25% damage per palm.',cd:5},
      {key:'E',name:'Hand of Buddha',baseDamage:54,damageLabel:'Base wave hit',desc:'Fire a palm wave and steer an active lotus. Full Recall makes the wave wider and 50% stronger and boosts the lotus for 1.2s. If Q is active, it ends early and adds 65% of its remaining base damage to a 390-unit wave.',up:'+25% wave damage.',cd:5.5},
      {key:'F',name:'Still Palm',baseDamage:28,damageLabel:'Base damage per contact',desc:'A ring of palms damages and shoves enemies for 1.5s. It sends hostile shots back toward visible foes. First contact grants 3 Recall, or fills it within 0.4s of casting.',up:'+25% damage.',cd:10},
      {key:'R',name:'Buddha Lotus',baseDamage:65,damageLabel:'Damage per hit',desc:'Launch a bouncing lotus for '+SPECIALIZATIONS.nadi.base.duration+'s. Each rebound boosts its damage 25% for 0.45s. Hand of Buddha readies within 1s so you can steer. Full Recall raises the lotus damage bonus to 35%.',up:'+25% base damage and +0.5s of travel.',cd:0,ult:true}
    ]};
  const state=installKitState(api,ID,()=>({barrage:null,waves:[],guard:null,lotus:null,recall:0,recallUntil:0}));
  const options=slot=>({hero:ID,slot});
  const expires=(at,t)=>at<=t+1e-8;

  function updateRecall(g,s){
    if(expires(s.recallUntil,g.t))s.recall=0;
    if(!g.identity)return;
    const ready=s.recall===RECALL_MAX;
    const time=Math.max(0,Math.ceil(s.recallUntil-g.t));
    const count=`${s.recall} / ${RECALL_MAX}`;
    const detail=s.recall?`${count} · ${time}s`:count;
    Object.assign(g.identity,{charge:s.recall,ready,detail});
  }

  function gainRecall(g,s,amount){
    const current=expires(s.recallUntil,g.t)?0:s.recall;
    s.recall=Math.min(RECALL_MAX,current+amount);
    s.recallUntil=g.t+MEMORY_TIME;
  }

  function strikePalms(g,s){
    const b=s.barrage,p=g.p;
    while(!g.won&&b.beat<THOUSAND_PALMS_BEATS&&expires(b.next,g.t)){
      b.beat++;
      b.next+=THOUSAND_PALMS_BEAT;
      let landed=false,critical=false;
      const resounding=g.evo[1]&&b.beat%3===0;
      const radius=resounding?RESOUNDING_PALMS_RADIUS:THOUSAND_PALMS_RADIUS;
      if(resounding)g.fx.push({kind:'ring',hero:ID,slot:1,flourish:'echo-land',x:p.x,y:p.y,r:radius,c:GOLD,life:.24,max:.24});
      each(p.x,p.y,radius,e=>{
        if(g.won||!api.clearLine(p,e,0))return;
        const batch={damage:0,criticals:0};
        const contact={...options(1),criticalBonus:.12,batch};
        for(let i=0;i<PALMS_PER_BEAT&&!e.dead&&!g.won;i++)hit(e,b.damage,contact);
        if(batch.damage&&!g.won){
          landed=true;
          critical||=batch.criticals>0;
          api.resolveHitFeedback(e,batch.damage,batch.criticals>0,contact);
        }
      });
      if(landed&&!g.won)gainRecall(g,s,critical?2:1);
    }
    if(b.beat===THOUSAND_PALMS_BEATS)s.barrage=null;
  }

  function advanceWave(g,wave){
    const {x,y,ax,ay,distance}=wave;
    const front=Math.min(wave.range,(g.t-wave.at)*WAVE_SPEED);
    const from={x:x+distance*ax,y:y+distance*ay};
    for(const e of g.enemies){
      if(g.won)break;
      if(e.dead||wave.hit.has(e)||(e.x-x)*ax+(e.y-y)*ay<0)continue;
      if(!inDirectedLine(e,from.x,from.y,ax,ay,front-distance,wave.width)||!api.clearLine(wave,e,0))continue;
      wave.hit.add(e);
      hit(e,wave.damage,options(2));
    }
    wave.distance=front;
    return front<wave.range;
  }

  function advanceLotus(g,lotus,dt){
    const width=api.W/api.SC,height=api.H/api.SC;
    if(width<=0||height<=0)return;
    const {halfW,halfH,radius,edgeX,edgeY}=lotusBounds(width,height,lotus.radius);
    const p=g.p,depth=g.world.projectedDepth(p.x,p.y);
    lotus.x=clampLotusAxis(lotus.x,edgeX);
    lotus.y=clampLotusAxis(lotus.y,edgeY);
    let remaining=Math.min(dt,g.t-lotus.start,lotus.until-(g.t-dt));
    while(remaining>1e-8&&!g.won&&!g.raid?.won){
      const {x,y}=lotus;
      const vx=lotus.vx*width*.68,vy=lotus.vy*height*.52;
      const wallX=((vx<0?-edgeX:edgeX)-x)/vx;
      const wallY=((vy<0?-edgeY:edgeY)-y)/vy;
      const step=Math.min(remaining,wallX,wallY);
      lotus.x=clampLotusAxis(x+vx*step,edgeX);
      lotus.y=clampLotusAxis(y+vy*step,edgeY);
      if(step===wallX)lotus.vx*=-1;
      if(step===wallY)lotus.vy*=-1;
      remaining-=step;
      const multiplier=!expires(lotus.boostUntil,g.t)?LOTUS_BOOST_MULTIPLIER
        :!expires(lotus.reboundUntil,g.t)?LOTUS_REBOUND_MULTIPLIER:1;
      // Split the sweep at the wall so a bounce never cuts a corner or skips a contact.
      for(const e of g.enemies){
        if(g.won||g.raid?.won)break;
        if(e.dead||e.nightEcho==='gasp'||!expires(lotus.nextHit.get(e)??0,g.t))continue;
        const dx=e.x-p.x,dy=g.world.projectedDepth(e.x,e.y)-depth-e.r;
        if(Math.abs(dx)>halfW||Math.abs(dy)>halfH)continue;
        if(!segmentHitsCircle(x,y,lotus.x,lotus.y,dx,dy,radius+e.r))continue;
        lotus.nextHit.set(e,g.t+LOTUS_HIT_COOLDOWN);
        if(hit(e,lotus.damage*multiplier,options(4))&&lotus.slow&&!e.dead&&!e.boss&&e.type!=='body'){
          e.slowT=Math.max(e.slowT||0,lotus.slow);
        }
      }
      if(step===wallX||step===wallY)lotus.reboundUntil=g.t+LOTUS_REBOUND_TIME;
    }
  }

  function triggerGuard(g,s,guard){
    if(guard.spent||g.won)return;
    const perfect=!expires(guard.perfectUntil,g.t);
    guard.spent=true;
    gainRecall(g,s,perfect?RECALL_MAX:3);
    updateRecall(g,s);
    const {x,y}=g.p,life=perfect?.55:.35;
    if(perfect)api.text(x,y-75,'Perfect Guard',GOLD,19);
    g.fx.push({kind:'ring',hero:ID,slot:3,x,y,r:STILL_PALM_RADIUS,c:GOLD,life,max:life});
  }

  function advanceGuard(g,s,guard){
    const p=g.p;
    each(p.x,p.y,STILL_PALM_RADIUS,(e,dx,dy)=>{
      if(g.won||!expires(guard.nextHit.get(e)??0,g.t)||!api.clearLine(p,e,0))return;
      guard.nextHit.set(e,g.t+GUARD_HIT_COOLDOWN);
      const distance=Math.hypot(dx,dy);
      const [ax,ay]=distance?[dx/distance,dy/distance]:p.face;
      const perfect=!guard.spent&&!expires(guard.perfectUntil,g.t);
      if(hit(e,guard.damage,{...options(3),forceCritical:perfect,kb:[ax*GUARD_PUSH,ay*GUARD_PUSH]})){
        if(e.boss&&!e.dead){
          e.kvx+=ax*GUARD_PUSH*.2;
          e.kvy+=ay*GUARD_PUSH*.2;
        }
        triggerGuard(g,s,guard);
      }
    });
  }

  HOOKS.update.push(dt=>{
    const g=api.G;
    if(g.hero.id!==ID||g.won)return;
    const s=state();
    if(s.barrage)strikePalms(g,s);
    s.waves=s.waves.filter(wave=>!g.won&&advanceWave(g,wave));
    if(s.guard){
      if(expires(s.guard.until,g.t))s.guard=null;
      else advanceGuard(g,s,s.guard);
    }
    if(s.lotus){
      advanceLotus(g,s.lotus,dt);
      if(expires(s.lotus.until,g.t)||g.raid?.won)s.lotus=null;
    }
    if(!g.won)updateRecall(g,s);
  });

  HOOKS.hit.push((_enemy,contact)=>{
    const g=api.G;
    if(g.hero.id!==ID||g.won||contact.hero!==ID||contact.slot!==0||contact.origin==='item'||contact.dot)return;
    const s=state();
    gainRecall(g,s,1);
    updateRecall(g,s);
  });

  HOOKS.hurt.push(amount=>{
    const g=api.G;
    if(g.hero.id!==ID)return;
    const s=state(),guard=s.guard;
    if(amount<=0||!guard||guard.spent||expires(guard.until,g.t))return amount;
    const perfect=!expires(guard.perfectUntil,g.t);
    triggerGuard(g,s,guard);
    return amount*(perfect?.25:.5);
  });

  // The flurry and lotus each have a single active instance.
  CAST.nadi=[
    rank=>{
      const g=api.G,p=g.p,considered=new Set();
      const count=basicProjectileCount(ID,rank);
      const s=state();
      const pierce=g.evo[0]&&s.recall===RECALL_MAX&&!expires(s.recallUntil,g.t)?2:1;
      let shots=0,angle;
      while(shots<count){
        const e=nearest(p.x,p.y,BUDDHA_PALM_RANGE,considered);
        if(!e)break;
        considered.add(e);
        if(!api.clearLine(p,e,0))continue;
        const a=Math.atan2(e.y-p.y,e.x-p.x);
        angle??=a;
        g.projs.push({hero:ID,kind:'buddha-palm',x:p.x,y:p.y,
          vx:Math.cos(a)*BUDDHA_PALM_SPEED,vy:Math.sin(a)*BUDDHA_PALM_SPEED,
          r:12,life:BUDDHA_PALM_RANGE/BUDDHA_PALM_SPEED,pierce,hit:new Set(),
          dmg:hero.basicDamage*rm(rank),hitOptions:options(0)});
        shots++;
      }
      return shots?{angle}:false;
    },
    rank=>{
      const g=api.G,s=state();
      if(s.barrage)return false;
      s.barrage={beat:0,next:g.t+THOUSAND_PALMS_BEAT,damage:hero.skills[1].baseDamage*rm(rank)};
    },
    rank=>{
      const g=api.G,s=state(),p=g.p,[ax,ay]=aimDir();
      updateRecall(g,s);
      const empowered=s.recall===RECALL_MAX;
      const flurry=empowered?s.barrage:null;
      const palms=flurry?(THOUSAND_PALMS_BEATS-flurry.beat)*PALMS_PER_BEAT:0;
      if(empowered){
        s.barrage=null;
        s.recall=0;s.recallUntil=0;g.identity.releaseT=1;
        api.signatureReleased();updateRecall(g,s);
      }
      if(s.lotus&&!expires(s.lotus.until,g.t)){
        if(Math.abs(ax)>.08)s.lotus.vx=Math.sign(ax);
        if(Math.abs(ay)>.08)s.lotus.vy=Math.sign(ay);
        s.lotus.redirectAt=g.t;
        if(empowered){
          s.lotus.boostUntil=g.t+LOTUS_BOOST_TIME;
          if(g.evo[4])s.lotus.nextHit=new WeakMap();
        }
      }
      const damage=hero.skills[2].baseDamage*rm(rank)*(empowered?1.5:1)
        +palms*(flurry?.damage??0)*FLURRY_WAVE_MULTIPLIER;
      const wave={x:p.x,y:p.y,ax,ay,at:g.t,distance:0,hit:new Set(),palms,damage,
        range:palms?FLURRY_WAVE_RANGE:WAVE_RANGE,width:empowered?RECALL_WAVE_WIDTH:WAVE_WIDTH,empowered};
      s.waves.push(wave);
      if(empowered&&g.evo[2])s.waves.push({...wave,ax:-ax,ay:-ay,damage:damage*.5});
    },
    rank=>{
      const g=api.G;
      state().guard={start:g.t,until:g.t+(g.evo[3]?3:1.5),perfectUntil:g.t+PERFECT_GUARD_WINDOW,
        damage:hero.skills[3].baseDamage*rm(rank),spent:false,nextHit:new WeakMap()};
    },
    rank=>{
      const g=api.G,s=state();
      if(s.lotus)return false;
      const [ax,ay]=aimDir();
      s.lotus={x:0,y:-38,vx:ax<-.08?-1:1,vy:ay<-.08?-1:1,radius:g.technique.radius,
        start:g.t,until:g.t+buddhaLotusDuration(rank,g.technique),
        damage:hero.skills[4].baseDamage*rm(rank)*g.technique.lotusDamage,slow:g.technique.lotusSlow,nextHit:new WeakMap(),boostUntil:0,reboundUntil:0,redirectAt:-Infinity};
      g.cds[2]=Math.min(g.cds[2],1);
    }
  ];
  AUTO.nadi={independent:true,order:[1,2,3,4],when:[
    null,n=>n(THOUSAND_PALMS_RADIUS)>0,n=>{
      const {lotus,barrage}=state();
      return !lotus&&!barrage&&(api.G.identity.ready||n(250)>=3);
    },
    n=>n(48)>0,n=>n(170)>=4
  ]};

  return function deflectStillPalm(fromX,fromY,shot){
    const g=api.G;
    if(g.hero.id!==ID||g.won||shot.life<=0)return false;
    const s=state(),guard=s.guard,p=g.p;
    if(!guard||expires(guard.until,g.t))return false;
    const radius=STILL_PALM_RADIUS+shot.r;
    const t=firstCircleContact(fromX,fromY,shot.x,shot.y,p.x,p.y,radius);
    if(t===Infinity)return false;
    const x=fromX+(shot.x-fromX)*t,y=fromY+(shot.y-fromY)*t;
    const contact={x,y};
    const dx=x-p.x,dy=y-p.y,distance=Math.hypot(dx,dy);
    const speed=Math.max(360,Math.hypot(shot.vx,shot.vy));
    const [ax,ay]=distance?[dx/distance,dy/distance]:p.face;
    let vx=ax,vy=ay,nearestDistance=RETURN_PALM_RANGE;
    each(x,y,RETURN_PALM_RANGE,(e,tx,ty)=>{
      const gap=Math.hypot(tx,ty);
      if(!gap||gap>=nearestDistance||tx*ax+ty*ay<gap*RETURN_PALM_ARC||!api.clearLine(contact,e,0))return;
      if(Math.hypot(e.x-p.x,e.y-p.y)<STILL_PALM_RADIUS)return;
      nearestDistance=gap;
      vx=tx/gap;vy=ty/gap;
    });
    g.projs.push({hero:ID,kind:'guard-palm',x,y,vx:vx*speed,vy:vy*speed,r:shot.r,
      life:RETURN_PALM_RANGE/speed,dmg:guard.damage,pierce:1,hit:new Set(),hitOptions:options(3)});
    const life=.22;
    g.fx.push({kind:'impact',hero:ID,slot:3,x,y:y-24,footY:y,c:GOLD,life,max:life});
    triggerGuard(g,s,guard);
    return true;
  };
}
