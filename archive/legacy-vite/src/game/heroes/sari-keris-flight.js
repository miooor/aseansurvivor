import {kerisFlightCount, rankDamage} from '../skill-ranks.js';

const DURATION=8;
const TRAVEL_SPEED=1120;
const LONG_FLIGHT_TIME=3.5;
const HOVER_HEIGHT=112;
const HOVER_TIME=.25;
const DIVE_TIME=.18;
const BANK_TIME=.68;
const BOSS_STRIKES=6;
const BOSS_DAMAGE=.45;
const IMPACT_RADIUS=54;

function isTarget(e){
  return !e.dead&&e.hp>0&&!e.objective&&e.nightEcho!=='gasp'&&(e.type!=='body'||e.near);
}

function canTarget(flight,e){
  return !e.boss||(flight.hits.get(e)??0)<BOSS_STRIKES;
}

function chooseTarget(flight,blade,targets){
  const claims=new Map();
  for(const other of flight.blades){
    if(other.target)claims.set(other.target,(claims.get(other.target)??0)+1);
  }
  let best=null,bestClaims=Infinity,bestHits=Infinity,bestDistance=Infinity;
  for(const e of targets){
    if(e.dead||!canTarget(flight,e))continue;
    const assigned=claims.get(e)??0,hits=flight.hits.get(e)??0;
    if(assigned>bestClaims||assigned===bestClaims&&hits>bestHits)continue;
    const distance=(e.x-blade.x)**2+(e.y-blade.y)**2;
    if(assigned===bestClaims&&hits===bestHits&&distance>=bestDistance)continue;
    best=e;
    bestClaims=assigned;
    bestHits=hits;
    bestDistance=distance;
  }
  return best;
}

function changePhase(blade,phase){
  blade.phase=phase;
  blade.elapsed=0;
}

function steer(blade,x,y,maxStep){
  const dx=x-blade.x,dy=y-blade.y,distance=Math.hypot(dx,dy);
  if(distance>0){
    const fraction=Math.min(1,maxStep/distance);
    blade.x+=dx*fraction;
    blade.y+=dy*fraction;
    blade.angle=Math.atan2(dy,dx);
  }
  return Math.max(0,distance-maxStep);
}

function hover(blade,center,dt){
  const angle=blade.orbit+blade.elapsed*3;
  const radius=center.r===undefined?80:center.r+34;
  steer(blade,center.x+Math.cos(angle)*radius,center.y+Math.sin(angle)*radius,TRAVEL_SPEED*dt);
  blade.height=HOVER_HEIGHT+Math.sin(angle*2)*8;
}

function advanceBlade(flight,blade,targets,dt){
  blade.elapsed+=dt;
  if(blade.phase==='launch'){
    const progress=Math.max(0,Math.min(1,(blade.elapsed-blade.id*.055)/.28));
    blade.x=flight.x+Math.cos(blade.orbit)*70*progress;
    blade.y=flight.y+Math.sin(blade.orbit)*70*progress;
    blade.height=24+(HOVER_HEIGHT-24)*progress;
    if(progress<1)return;
    changePhase(blade,'hover');
  }
  if(blade.phase==='bank'){
    const lift=Math.min(1,blade.elapsed/BANK_TIME);
    blade.x+=Math.cos(blade.angle)*220*(1-lift)*dt;
    blade.y+=Math.sin(blade.angle)*220*(1-lift)*dt;
    blade.height=12+(HOVER_HEIGHT-12)*lift;
    if(lift<1)return;
    blade.patrol={x:blade.x,y:blade.y};
    changePhase(blade,'hover');
  }
  if(blade.target&&(blade.target.dead||!targets.has(blade.target)||!canTarget(flight,blade.target))){
    blade.target=null;
    blade.patrol={x:blade.x,y:blade.y};
    changePhase(blade,'hover');
  }
  if(!blade.target){
    blade.target=chooseTarget(flight,blade,targets);
    if(blade.target){
      const distance=Math.hypot(blade.target.x-blade.x,blade.target.y-blade.y);
      blade.speed=Math.max(TRAVEL_SPEED,distance/LONG_FLIGHT_TIME);
      changePhase(blade,'travel');
    }
  }

  const target=blade.target;
  switch(blade.phase){
    case 'travel': {
      blade.height=Math.min(HOVER_HEIGHT,blade.height+300*dt);
      const x=target.x+Math.cos(blade.orbit)*(target.r+34);
      const y=target.y+Math.sin(blade.orbit)*(target.r+34);
      if(steer(blade,x,y,blade.speed*dt)<12)changePhase(blade,'hover');
      break;
    }
    case 'hover':
      hover(blade,target??blade.patrol,dt);
      if(target&&blade.elapsed>=HOVER_TIME)changePhase(blade,'dive');
      break;
    case 'dive': {
      const distance=steer(blade,target.x,target.y,TRAVEL_SPEED*1.35*dt);
      blade.height=18+(HOVER_HEIGHT-18)*Math.max(0,1-blade.elapsed/DIVE_TIME);
      if(blade.elapsed<DIVE_TIME||distance>target.r+8)return;
      blade.target=null;
      changePhase(blade,'bank');
      return target;
    }
  }
}

export function clearSariKerisFlight(g){
  if(!g?.sea||g.hero.id!=='sari')return;
  g.sea.kerisFlight=null;
  g.sea.images=g.sea.images.filter(echo=>echo.slot!==4);
  g.fx=g.fx.filter(f=>f.skill!=='sari-4'&&f.kind!=='sari-keris-impact');
}

export function installSariKerisFlight(api){
  const {HOOKS,hit,juice,banner,TAU}=api;
  HOOKS.cleanup.push(()=>clearSariKerisFlight(api.G));
  HOOKS.update.push(dt=>{
    const g=api.G,flight=g.sea.kerisFlight;
    if(!flight||dt<=0)return;
    if((flight.age+=dt)>=flight.duration){
      g.sea.kerisFlight=null;
      return;
    }
    const targets=new Set(g.enemies.filter(isTarget));
    for(const blade of flight.blades){
      const target=advanceBlade(flight,blade,targets,dt);
      if(!target)continue;
      const {x,y,angle}=blade;
      g.fx.push({kind:'sari-keris-impact',slot:4,x,y,a:angle,r:IMPACT_RADIUS,life:.32,max:.32});
      if(!hit(target,flight.damage*(target.boss?BOSS_DAMAGE:1),{visualSlot:4}))continue;
      if(g.sea.kerisFlight!==flight)return;
      flight.hits.set(target,(flight.hits.get(target)??0)+1);
      if(target.dead)targets.delete(target);
      if(flight.echoes>0&&!target.boss){
        flight.echoes--;
        g.sea.images.push({x,y,t:.65,r:82,dmg:flight.damage*.4,slot:4,a:angle});
      }
    }
  });

  return {
    cast(rank){
      const g=api.G,p=g.p;
      if(g.sea.kerisFlight||g.won||g.raid?.won)return false;
      const angle=Math.atan2(p.face[1],p.face[0]),count=kerisFlightCount(rank);
      g.sea.kerisFlight={
        x:p.x,y:p.y,age:0,duration:DURATION,damage:g.hero.skills[4].baseDamage*rankDamage(rank),
        hits:new Map(),echoes:g.evo[4]?4:0,
        blades:Array.from({length:count},(_,id)=>{
          const orbit=angle+id/count*TAU;
          return {id,x:p.x,y:p.y,height:24,angle:orbit,orbit,phase:'launch',target:null,
            elapsed:0,patrol:{x:p.x,y:p.y}};
        })
      };
      juice(10,.06);banner('Keris Tempest!',1.5);
      return {angle};
    },
    ready(){
      const g=api.G;
      if(g.sea.kerisFlight||g.won||g.raid?.won)return false;
      let count=0;
      return g.enemies.some(e=>isTarget(e)&&(e.boss||++count>=4));
    }
  };
}
