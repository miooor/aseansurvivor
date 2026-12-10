import {launchMeleeWave} from '../basic-volley.js';
import {bellReach, bellWaveReach, castCooldown, cycloneRadius, kneeReach, tripleKneeReach} from '../skill-ranks.js';

const CYCLONE_BEATS = [0,.16,.32,.48];
const KNEE_STRING_WINDOW = .85;
const KNEE_SHOT_POSE = .24;
const KNEE_SHOT_GAP = .15;
const KNEE_AUTO_GAP = .24;
const KNEE_SHOT_SPEED = 620;
const KNEE_FINISHER_DAMAGE = 1.65;
const WAVE_SPEED = 620;

export function installNok(api) {
  const {HEROES,CAST,HOOKS,AUTO,each,hit,rm,ring,aimDir,nearest,clearLine,moveOnMap,text,puff,juice,banner}=api;
  HEROES.nok={id:'nok',basicDamage:15,name:'Nok',country:'Thailand',role:'Muay Thai fighter · lunges, pressure',hp:130,speed:175,ultNeed:55,price:150,
    skills:[
      {key:'',name:'Bell-Ringer',desc:'Strike nearby ghosts or send a force wave toward a distant ghost.',up:'More damage, longer wave reach. Add another wave at ranks 3 and 5.',cd:.55},
      {key:'Q',name:'Ember Flying Knee',baseDamage:54,damageLabel:'Base knee',desc:'Lunge knee-first and hit each ghost in the forward arc once. The tip deals 50% extra damage and briefly stuns ordinary ghosts.',up:'+25% damage, longer lunge.',cd:5},
      {key:'E',name:'Cyclone Kick',baseDamage:12,damageLabel:'Damage per strike',desc:'Travel forward with an extended-leg spin, striking nearby ghosts up to four times. Bosses take up to two strikes.',up:'+25% damage, wider kick.',cd:7},
      {key:'F',name:'Triple Knee',baseDamage:28,damageLabel:'Base arc',desc:'Press F three times, alternating left, right, and left knee strikes. Each sends a crescent forward. The third arc hits 65% harder.',up:'+25% damage, longer arc reach.',cd:10},
      {key:'R',name:'Hanuman Skyfall',baseDamage:90,damageLabel:'Base landing',desc:'Ultimate: leap high, untouchable, then crush and stun a big area.',up:'+25% damage, bigger landing.',cd:0,ult:true}
    ]};
  HOOKS.newGame.push(g=>{
    Object.assign(g.sea,{knee:null,cyclone:null,leap:null,kneeString:null,kneeShot:null,punchN:0});
  });

  function sweepKnee(k) {
    const p=k.center;
    each(p.x,p.y,k.radius,(e,dx,dy)=>{
      if(k.targets.has(e))return;
      const forward=dx*k.ax+dy*k.ay,side=Math.abs(dx*k.ay-dy*k.ax);
      if(forward<0||Math.atan2(side,forward)>k.half||!clearLine(p,e,0))return;
      k.targets.add(e);
      const outer=(e.x-k.start.x)*k.ax+(e.y-k.start.y)*k.ay>=k.reach*.72;
      const {tipDamage,tipStun}=api.G.technique;
      if(!hit(e,k.damage*(outer?tipDamage:1),{slot:1,kb:[k.ax*340,k.ay*340]})||!outer)return;
      if(!e.boss&&e.type!=='body')e.stun=Math.max(e.stun,tipStun);
      ring(e.x,e.y,24,'#ffb37d',.32,'tip');
      if(!k.rang){api.audio.play('nok','tip');k.rang=true}
    });
  }

  function strikeCyclone(k) {
    const g=api.G,{p}=g,last=k.beat===CYCLONE_BEATS.length-1;
    each(p.x,p.y,k.radius,(e,dx,dy)=>{
      const count=k.targets.get(e)??0;
      if(e.boss&&count>=2||!clearLine(p,e,0))return;
      // Delay knockback until the final beat.
      const distance=Math.hypot(dx,dy)||1,kb=last?[dx/distance*220,dy/distance*220]:undefined;
      if(!hit(e,k.damage,{slot:2,kb}))return;
      k.targets.set(e,count+1);
      if(!k.refunded&&g.evo[2]){
        k.refunded=true;
        g.cds[1]=Math.max(0,g.cds[1]-2);
      }
    });
    k.beat++;
  }

  function throwKneeArc(rank) {
    const g=api.G,{p,sea:s,identity}=g;
    const previous=s.kneeString;
    if(previous&&(g.t<previous.nextAt||g.t>=previous.until))return false;
    const strike=(previous?.count??0)+1,finisher=strike===3,side=strike===2?1:-1;
    const target=g.autoAim?autoKneeTarget(g,rank):null;
    const [ax,ay]=target?normalized(target.x-p.x,target.y-p.y)??p.face:aimStrike(p);
    const angle=Math.atan2(ay,ax),offset=side*12;
    const origin={x:p.x-ay*offset,y:p.y+ax*offset};
    if(!clearLine(p,origin,0))Object.assign(origin,{x:p.x,y:p.y});
    const damage=g.hero.skills[3].baseDamage*rm(rank)*(finisher?KNEE_FINISHER_DAMAGE:1);
    let refunded=false;
    g.projs.push({hero:'nok',kind:'nur',...origin,vx:ax*KNEE_SHOT_SPEED,vy:ay*KNEE_SHOT_SPEED,r:finisher?29:20,
      life:tripleKneeReach(rank)/KNEE_SHOT_SPEED,dmg:damage,pierce:3,hit:new Set(),hitOptions:{slot:3},blockTerrain:true,
      kneeStrike:strike,kneeSide:side,
      onHit:(shot,enemy,landed)=>{
        if(landed&&finisher&&g.evo[3]&&!refunded){
          refunded=true;
          g.cds[2]=0;
        }
      }});
    s.kneeShot={strike,side,ax,ay,elapsed:0,duration:KNEE_SHOT_POSE};
    s.kneeString=finisher?null:{count:strike,until:g.t+KNEE_STRING_WINDOW,nextAt:g.t+KNEE_SHOT_GAP,
      cooldown:castCooldown(g.hero.skills[3],rank,g.st.cd)};
    identity.charge=finisher?0:strike;
    if(finisher){
      identity.releaseT=1.2;
      api.signatureReleased();
      juice(4);
    }
    return {angle,deferCooldown:!finisher};
  }

  CAST.nok=[
    r=>{
      const g=api.G,{p,sea:s}=g;
      if(s.leap||s.knee||s.cyclone||s.kneeShot)return false;
      const reach=bellReach(r),range=bellWaveReach(r);
      const target=nearest(p.x,p.y,range,undefined,e=>clearLine(p,e,0));
      if(!target)return false;
      const [ax,ay]=normalized(target.x-p.x,target.y-p.y)??p.face,a=Math.atan2(ay,ax);
      s.punchN++;
      const knee=g.evo[0]&&s.punchN%3===0,cross=!knee&&s.punchN%2===0;
      const damage=g.hero.basicDamage*rm(r)*(knee?3:1),tagged=new Set();
      const force=knee?260:cross?170:60;
      const onHit=(q,e)=>{if(knee&&!e.boss&&e.type!=='body')e.stun=Math.max(e.stun,.5)};
      each(p.x,p.y,reach,(e,dx,dy)=>{
        if(dx*ax+dy*ay<Math.abs(dx*ay-dy*ax)*.88||!clearLine(p,e,0))return;
        if(hit(e,damage*(cross?1.35:1),{slot:0,kb:[ax*force,ay*force]})){
          tagged.add(e);onHit(null,e);
        }
      });
      if(r>=2||tagged.size===0)launchMeleeWave(g,r,a,{speed:WAVE_SPEED,life:range/WAVE_SPEED,damage,hit:tagged,onHit,blockTerrain:true});
      if(knee&&tagged.size){
        text(p.x+ax*40,p.y+ay*40-10,'KHAO!','#ffd34d',15);
        juice(5,.03);
      }else if(cross&&tagged.size)juice(2);
      return {angle:a,range:tagged.size?reach:undefined};
    },
    r=>{
      const g=api.G,{p,sea:s}=g;
      if(s.leap||s.knee||s.cyclone)return false;
      const [ax,ay]=aimStrike(p),reach=kneeReach(r,g.technique);
      const knee={ax,ay,reach,radius:reach*.37,half:g.technique.half,elapsed:0,duration:.4,distance:reach*.63,
        start:{x:p.x,y:p.y},center:{x:p.x,y:p.y},targets:new Set(),rang:false,damage:g.hero.skills[1].baseDamage*rm(r)};
      p.vx=p.vy=0;s.knee=knee;sweepKnee(knee);
      if(g.evo[1])g.projs.push({hero:'nok',kind:'nur',x:p.x,y:p.y,vx:ax*700,vy:ay*700,r:26,dmg:20*rm(r),
        life:1,pierce:9999,hit:new Set(),hitOptions:{slot:1},blockTerrain:true,
        onHit:(q,e)=>{if(!e.boss&&e.type!=='body'){e.kvx+=ax*260;e.kvy+=ay*260}}});
      p.sq=.65;juice(3);
      return {angle:Math.atan2(ay,ax)};
    },
    r=>{
      const g=api.G,{p,sea:s}=g;
      if(s.leap||s.knee||s.cyclone)return false;
      const [ax,ay]=aimStrike(p),radius=cycloneRadius(r);
      s.cyclone={ax,ay,elapsed:0,duration:.56,distance:150,radius,beat:0,targets:new Map(),damage:g.hero.skills[2].baseDamage*rm(r),refunded:false};
      p.vx=p.vy=0;
      strikeCyclone(s.cyclone);
      juice(4);
      return {angle:Math.atan2(ay,ax)};
    },
    r=>{
      const {sea:s}=api.G;
      if(s.leap||s.knee||s.cyclone)return false;
      return throwKneeArc(r);
    },
    r=>{
      const g=api.G,{p,sea:s}=g;
      if(s.leap)return false;
      const target=g.autoAim?findLeapTarget(g):null;
      const [ax,ay]=aimDir();
      const {x:tx,y:ty}=target??{x:p.x+ax*230,y:p.y+ay*230};
      s.knee=s.cyclone=null;
      s.leap={t:0,dur:.45,sx:p.x,sy:p.y,tx,ty,r};p.dash=null;p.vx=p.vy=0;
      if(g.evo[4]){
        each(p.x,p.y,125,(e,dx,dy)=>{
          const [nx,ny]=normalized(dx,dy)??[0,0];
          if(hit(e,g.hero.skills[4].baseDamage*rm(r)*.35,{kb:[nx*150,ny*150]})&&!e.boss)
            e.stun=Math.max(e.stun,.65);
        });
        ring(p.x,p.y,125,'#ffb37d',.45);
      }
      puff(p.x,p.y,'#d8c9a8',12,140,4);ring(p.x,p.y,50,'#ffd34d',.3);juice(6);banner('Hanuman Skyfall!',1.5);
    }
  ];

  AUTO.nok={independent:true,order:[3,2,1,4],when:[
    null,
    nearby=>!api.G.sea.kneeString&&nearby(kneeReach(api.G.ranks[1],api.G.technique))>=1,
    nearby=>!api.G.sea.kneeString&&(nearby(155)>=3||closeBoss(155)),
    ()=>{
      const g=api.G,{sea:s}=g;
      if(s.leap||s.knee||s.cyclone)return false;
      if(s.kneeString)return g.t>=s.kneeString.nextAt+KNEE_AUTO_GAP-KNEE_SHOT_GAP;
      return !!autoKneeTarget(g,g.ranks[3]);
    },
    nearby=>!api.G.sea.kneeString&&(nearby(320)>=12||closeBoss(320))
  ]};

  function aimStrike(p) {
    const aim=aimDir({joystickHeading:true});
    return aim[0]||aim[1]?aim:p.face;
  }

  function autoKneeTarget({p},rank) {
    return nearest(p.x,p.y,tripleKneeReach(rank),undefined,e=>clearLine(p,e,0));
  }

  function closeBoss(range) {
    const {p,boss,raidBoss}=api.G,e=raidBoss??boss;
    return e&&!e.dead&&Math.hypot(p.x-e.x,p.y-e.y)<range;
  }

  HOOKS.hurt.push(()=>{if(api.G.hero.id==='nok'&&api.G.sea.leap)return false});

  HOOKS.update.push(dt=>{
    const g=api.G,{p,sea:s,identity}=g;
    if(g.hero.id!=='nok')return;
    if(s.kneeString&&s.kneeString.until<=g.t){
      g.cds[3]=s.kneeString.cooldown;
      s.kneeString=null;
      identity.charge=0;
    }
    if(s.kneeShot){
      s.kneeShot.elapsed+=dt;
      if(s.kneeShot.elapsed>=s.kneeShot.duration)s.kneeShot=null;
    }
    if(s.knee){
      const k=s.knee;
      moveStrike(k,Math.min(k.duration,k.elapsed+dt));
      k.center.x=p.x;k.center.y=p.y;
      sweepKnee(k);
      if(k.elapsed>=k.duration||k.blocked)s.knee=null;
    }
    if(s.cyclone){
      const k=s.cyclone,end=Math.min(k.duration,k.elapsed+dt);
      while(k.beat<CYCLONE_BEATS.length&&CYCLONE_BEATS[k.beat]<=end){
        moveStrike(k,CYCLONE_BEATS[k.beat]);
        strikeCyclone(k);
      }
      moveStrike(k,end);
      if(k.elapsed>=k.duration)s.cyclone=null;
    }
    if(s.leap){
      const l=s.leap;
      l.t+=dt;
      const k=Math.min(1,l.t/l.dur),progress=k*k*(3-2*k);
      p.x=l.sx+(l.tx-l.sx)*progress;p.y=l.sy+(l.ty-l.sy)*progress;p.vx=p.vy=0;p.dash=null;
      if(k<1)return;
      s.leap=null;
      const radius=172+9*l.r,damage=g.hero.skills[4].baseDamage*rm(l.r);
      each(p.x,p.y,radius,(e,dx,dy)=>{
        const [nx,ny]=normalized(dx,dy)??[0,0];
        if(hit(e,damage,{visualSlot:4,kb:[nx*320,ny*320]})&&!e.boss)e.stun=Math.max(e.stun,1.5+.2*(l.r-1));
      });
      ring(p.x,p.y,radius,'#ffd34d',.5);ring(p.x,p.y,radius*.6,'#fff3b0',.35);
      s.fx.push({kind:'crack',x:p.x,y:p.y,r:radius,life:.9,max:.9,seed:Math.random()*9});
      puff(p.x,p.y,'#d8c9a8',22,260,5);p.sq=1;p.invuln=Math.max(p.invuln,.3);juice(18,.14);
    }
  });

  function moveStrike(strike,elapsed) {
    const {p}=api.G,distance=strike.distance*(elapsed-strike.elapsed)/strike.duration;
    strike.elapsed=elapsed;
    if(strike.blocked)return;
    const x=p.x+strike.ax*distance,y=p.y+strike.ay*distance;
    Object.assign(p,moveOnMap(p.x,p.y,x,y,p.r));
    strike.blocked=Math.hypot(p.x-x,p.y-y)>.01;
  }
}

function normalized(x,y) {
  const distance=Math.hypot(x,y);
  return distance?[x/distance,y/distance]:null;
}

// Prefer the most crowded landing, giving a boss the same weight as six ghosts.
function findLeapTarget({p,enemies}) {
  const nearby=enemies.filter(e=>!e.dead&&e.type!=='body'&&Math.hypot(e.x-p.x,e.y-p.y)<330);
  let best=null,bestCount=-1;
  for(const e of nearby.slice(0,40)){
    let count=e.boss?6:0;
    for(const other of nearby)if(Math.abs(e.x-other.x)<130&&Math.abs(e.y-other.y)<130)count++;
    if(count>bestCount){best=e;bestCount=count}
  }
  return best;
}
