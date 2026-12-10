import {LOOM_DURATION} from './heroes/vanna.js';
import {troupeGuards} from './skill-ranks.js';
import {skillPoses} from '../content/skill-visuals.js';

// Preserve the footprint from the cast itself, including its effective equipment
// rank, specialization, and stance at release.
function originalFootprint(id,i,g){
  if(id==='ustaz'&&i===1){
    const cone=g.fx.findLast(f=>f.kind==='cone');
    return {range:cone.range,half:cone.half};
  }
  if((id==='ustaz'||id==='rempit')&&i===3)return {range:g.fx.findLast(f=>f.kind==='ring').r};
  if(id==='rempit'&&i===2)return {w:g.p.exPatch.radius};
  if(id==='nok'&&i===1){
    const knee=g.sea.knee;
    return {range:knee.radius,half:knee.half,cross:knee.center};
  }
  if(id==='nok'&&i===2)return {range:g.sea.cyclone.radius};
  if(id==='lan'&&i===3)return {range:g.sea.fx.at(-1).r};
}
const IDENTITIES={
  ustaz:{title:'Keeper of the Dawn',name:'Sanctuary',color:'#f4d58a',max:4,key:'F',
    loop:'Build light with four basic attacks. Release Seruan to create a healing sanctuary and hold your ground.',
    hint:'Basic attacks gather light',ready:'F · Raise a healing sanctuary'},
  rempit:{title:'Midnight Rider',name:'Redline',color:'#ffab70',max:100,key:'Q',
    loop:'Keep moving to build Redline. Spend it on Wheelie for a longer, harder-hitting dash that burns a path through the horde.',
    hint:'Keep moving to build Redline',ready:'Q · Unleash a burning dash'},
  nok:{title:'The Unbroken',name:'Triple Knee',color:'#ff8a83',max:3,key:'F',
    loop:'Press F three times to send left, right and left knee crescents. The last arc hits harder. Aim each shot and follow up before its window closes.',
    hint:'F · Start Triple Knee',ready:'F · Bonus knee'},
  lan:{title:'Mistweaver',name:'High Tide',color:'#7edeea',max:100,key:'E',
    loop:'Slow the horde with Flood the Stage. Hits against slowed enemies build Tide; spend it on Ripple Troupe for a larger, stronger troupe.',
    hint:'Hit slowed enemies to raise Tide',ready:'E · Summon an empowered troupe'},
  sari:{title:'The Twilight Blade',name:'Sash Momentum',color:'#e7a2db',max:1,key:'Q / E',
    loop:'A floating keris companion darts at nearby ghosts and prioritizes the ghost you snag with Sash Reversal. Within four seconds of the snag, spend Momentum on a wider, harder Q or an E with more echoes, even during cooldown.',
    hint:'F · Snag a ghost',ready:'Q · Wide sweep / E · Extra echo'}
};

export function installIdentities(api){
  const {HEROES,HOOKS,CAST,ring,text,rm,aimDir,nearest}=api;
  const gain=value=>{const g=api.G;g.identity.charge=Math.min(g.hero.identity.max,g.identity.charge+value)};
  const release=()=>{
    const g=api.G,s=g.identity,c=g.hero.identity.color;
    api.signatureReleased();s.charge=0;s.releaseT=1.2;
    ring(g.p.x,g.p.y,110,c,.65);
    text(g.p.x,g.p.y-65,g.hero.identity.name.toUpperCase(),c,19);
  };
  HOOKS.newGame.push(g=>{
    g.identity={charge:0,window:0,releaseT:0,castT:0,castMax:.24,castSlot:0,castAngle:0,empowered:false,x:g.p.x,y:g.p.y};
  });
  HOOKS.hit.push((e,o)=>{
    const g=api.G;
    if(o.origin!=='item'&&g.hero.id==='lan'&&e.slowT>0&&!o.dot){
      gain(o.damageType==='environment'?8:g.technique.tidePerHit);
    }
  });
  HOOKS.update.push(dt=>{
    const g=api.G,s=g.identity,id=g.hero.id;
    s.castT=Math.max(0,s.castT-dt);s.releaseT=Math.max(0,s.releaseT-dt);
    if(id==='rempit'){
      // Ignore teleport distance; only actual movement input earns Redline.
      if(g.p.moving)gain(Math.min(Math.hypot(g.p.x-s.x,g.p.y-s.y),g.hero.speed*g.st.spd*dt)/6);
      else if(s.charge<100)s.charge=Math.max(0,s.charge-dt*8);
    }
    s.x=g.p.x;s.y=g.p.y;
    if(s.window>0){s.window=Math.max(0,s.window-dt);if(!s.window&&id==='sari')s.charge=0}
  });
  for(const [id,hero]of Object.entries(HEROES)){
    if(id!=='lan'&&id!=='nadi'&&id!=='nok'&&id!=='sari')hero.skills[0].up+=id==='mira'
      ?' Add a travelling wave at ranks 3 and 5.'
      :' Add a projectile at ranks 3 and 5.';
    const identity=hero.identity||IDENTITIES[id];
    hero.identity=identity;
    CAST[id]=CAST[id].map((cast,i)=>r=>{
      const g=api.G,s=g.identity,ready=s.charge>=identity.max;
      if((id==='dani'||id==='nadi')&&g.won)return false;
      const empowered=ready&&((id==='ustaz'&&i===3)||(id==='rempit'&&i===1)||(id==='lan'&&i===2)||(id==='sari'&&(i===1||i===2)));
      const target=i===0?nearest(g.p.x,g.p.y,520):null;
      const [ax,ay]=target?[target.x-g.p.x,target.y-g.p.y]:aimDir();
      s.empowered=empowered;
      let result;
      try{result=api.withCastEffects(i,cast,r)}finally{s.empowered=false}
      if(result===false)return false;
      const slip=id==='asha'&&i===0?g.projs.at(-1):null;
      const attackAngle=result?.angle??(slip?Math.atan2(slip.vy,slip.vx):id==='rempit'&&i===1?Math.atan2(g.p.dash.vy,g.p.dash.vx):Math.atan2(ay,ax));
      api.audio.play(id,id==='nok'&&i===3&&g.sea.kneeShot?.strike===3?'finisher':i);
      if(i===0&&(id!=='nok'||result?.range))g.fx.push({kind:'spell',skill:id+'-0',hero:id,slot:0,x:g.p.x,y:g.p.y,a:attackAngle,...originalFootprint(id,i,g),...(id==='nok'||id==='sari'?{range:result?.range,half:result?.half}:undefined),c:identity.color,life:.18,max:.18});
      if(i>0&&!(id==='nok'&&i===3)){
        const durations={ustaz:[0,.65,g.orbit?.t||6,.75,8],rempit:[0,.5,g.p.exhaust,.7,g.p.super],nok:[0,.4,.56,0,1.5],lan:[0,.8,empowered?g.technique.troupeDuration:10,.75,g.sea?.show],sari:[0,.6,.7,.38,1.45]};
        const fieldDuration={asha:5,mira:.6,vanna:LOOM_DURATION,keo:2.35,lia:.45};
        const life=durations[id]?.[i]??(i===4?fieldDuration[id]:undefined)??skillPoses[id][i],skill=id+'-'+i;
        if(life>2&&durations[id])g.fx=g.fx.filter(f=>f.skill!==skill);
        const landing=id==='nok'&&i===4?g.sea.leap:null;
        const point=id==='asha'&&i===1?api.safePoint(g.p.x+ax*220,g.p.y+ay*220,0):null;
        const timing=i===4&&id==='keo'?{castAt:g.t}:undefined;
        const range=id==='lia'&&i===1?g.technique.length:(id==='asha'&&i===1)?g.technique.radius:undefined;
        const sari=id==='sari'?{...result,empowered}:undefined;
        g.fx.push({kind:'spell',skill,hero:id,slot:i,range,...originalFootprint(id,i,g),...(id==='mira'||id==='keo'&&(i===1||i===2)?result:undefined),...timing,tx:point?.x,ty:point?.y,x:landing?landing.tx:g.p.x,y:landing?landing.ty:g.p.y,a:attackAngle,...sari,r:landing?(172+9*landing.r):i===4?150:85,c:identity.color,life,max:life});
      }
      // Basic auto-fire must not restart an active skill animation.
      if(i!==0||s.castT<=0||s.castSlot===0){
        s.castAngle=attackAngle;s.castSlot=i;s.castMax=skillPoses[id][i];s.castT=s.castMax;
      }
      if(id==='ustaz'&&i===0)gain(1);
      if(empowered){
        release();
        if(id==='ustaz'){
          const {sanctuaryRadius,sanctuaryHeal}=g.technique;
          g.zones.push({kind:'barrier',slot:3,x:g.p.x,y:g.p.y,r:sanctuaryRadius,life:5,max:5,dps:12*rm(r),heal:sanctuaryHeal,acc:0});
        }
        if(id==='rempit'){g.p.dash.t=.36;g.p.dash.dmg*=1.75;g.p.dash.fire=true}
        if(id==='lan'){
          const count=troupeGuards(r),troupe=g.sea.allies.slice(-count);
          for(const ally of troupe){ally.t=g.technique.troupeDuration;ally.dmg*=1.5}
          g.sea.allies.push(...troupe.slice(0,2).map((ally,k)=>({...ally,x:g.p.x+(k?32:-32),y:g.p.y,slot:ally.slot+Math.PI,tg:null})));
          if(g.sea.allies.length>10)g.sea.allies.splice(0,g.sea.allies.length-10);
        }
        if(id==='sari')s.window=0
      }
      for(const f of HOOKS.cast)f(i,r);
      return result;
    });
  }
}
