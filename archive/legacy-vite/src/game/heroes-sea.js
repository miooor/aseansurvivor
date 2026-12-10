import {installNok} from './heroes/nok.js';
import {installSariKerisFlight} from './heroes/sari-keris-flight.js';
import {markSariKeris} from './heroes/sari-keris.js';
import {basicContact, upgradeBasicShot} from './basic-volley.js';
import {basicHitDamage, sashDamage, sashReach, floodRadius, rainInterval, basicProjectileCount, sariSlashReach, troupeGuards} from './skill-ranks.js';
export function installHeroes(api){
const {HEROES,HOOKS,CAST,nearest,each,hit,rm,text,juice,aimDir,movementInput,moveOnMap,clearLine,walkable,combo,ring,TAU,puff,banner,rand,random=()=>Math.random(),visualRand=rand,AUTO}=api;


/* ---------- Module state ---------- */
const fresh=()=>({
  allies:[],show:0,showAcc:0,showDmg:0,showGap:.16,
  images:[],afterstep:null,stepSide:1,kerisFlight:null,kickT:0,
  strikes:[],fx:[]});
let S=fresh();
HOOKS.newGame.push(g=>{S=fresh();g.sea=S});

installNok(api);

/* ---------- Hero data ---------- */
HEROES.lan={id:'lan',basicDamage:9,name:'Cô Lan',country:'Vietnam',role:'Water puppeteer · summoner, slows',hp:100,speed:165,ultNeed:60,price:200,
  skills:[
    {key:'',name:'River Puppet',desc:'Auto-thrown puppet that flies out and returns, hitting both ways.',up:'More damage, flies farther. Extra puppets at ranks 3, 4 and 5.',cd:.9},
    {key:'Q',name:'Dragonwake',baseDamage:36,damageLabel:'Base hit',desc:'A dragon puppet charges in a line, piercing and soaking ghosts.',up:'+25% damage, longer charge.',cd:7},
    {key:'E',name:'Ripple Troupe',baseDamage:11,damageLabel:'Base guard hit',desc:'Three guards fight for 10 s. Guard hits on soaked ghosts splash nearby enemies.',up:'+25% damage. +1 guard at ranks 3 and 5.',cd:14},
    {key:'F',name:'Flood the Stage',baseDamage:14,damageLabel:'Base wave',desc:'Wave of lake water: ghosts are 50% slower for 3 s.',up:'Bigger wave, more damage.',cd:9},
    {key:'R',name:'Festival of Rain',baseDamage:24,damageLabel:'Base strike',desc:'Ultimate: for 8 s the whole troupe rains hits on ghosts across the screen.',up:'+25% damage, faster hits.',cd:0,ult:true}]};
HEROES.sari={id:'sari',basicDamage:10,name:'Sari',country:'Indonesia',role:'Pencak silat duelist · agile, close range',hp:115,speed:190,ultNeed:50,price:250,
  skills:[
    {key:'',name:'Keris Cut',desc:'Slash the nearest ghost up close. Outside slash reach, throw a returning keris.',up:'More damage and reach. Extra throws at ranks 3 and 5.',cd:.75},
    {key:'Q',name:'Crescent Reap',baseDamage:30,damageLabel:'Base hit',desc:'Sweep a crescent kick forward and detonate echoes in its arc. With Sash Momentum, Q sweeps wider and hits harder.',up:'+25% damage, wider reach.',cd:4.5},
    {key:'E',name:'Tiger Afterstep',baseDamage:26,damageLabel:'Base blast',desc:'Step diagonally from your aim. Move toward the side you want to take. Echoes burst after 0.5 s. With Sash Momentum, E leaves more echoes.',up:'+25% damage, bigger blasts.',cd:6},
    {key:'F',name:'Sash Reversal',desc:'Snag a ghost in reach and swing it to your flank. Swing yourself around a boss or heavy ghost. Move to pick a side. Gain Sash Momentum for Q or E.',up:'Farther reach and more damage.',cd:9},
    {key:'R',name:'Keris Tempest',baseDamage:64,damageLabel:'Base dive hit',desc:'Release five flying keris for 8 s. They seek ghosts across the battlefield, hover, then dive. Blades fan out in crowds and deal reduced damage to bosses.',up:'+25% base damage. Add a blade at ranks 3 and 5.',cd:0,ult:true}]};

// These heroes are now real entries, so drop their placeholder "locked" cards from the menu.

const sfx=o=>{o.max=o.life;S.fx.push(o)};
const norm=(dx,dy)=>{const l=Math.hypot(dx,dy)||1;return[dx/l,dy/l]};
function onScreen(){const p=api.G.p,hw=api.W/(2*api.SC)-24,hh=api.H/(2*api.SC)-24,out=[];
  for(const e of api.G.enemies){if(e.dead||e.type==='body'&&!e.near)continue;if(Math.abs(e.x-p.x)<hw&&Math.abs(e.y-p.y)<hh)out.push(e)}return out}
/* Boomerang projectile shared by Lan's puppet and Sari's kris */
function boomerang(a,rank,o){
  const p=api.G.p,spd=o.spd,pr={x:p.x,y:p.y,vx:Math.cos(a)*spd,vy:Math.sin(a)*spd,ax:Math.cos(a),ay:Math.sin(a),r:o.r,dmg:o.dmg,life:4,pierce:9999,hit:new Set(),
    hitOptions:{slot:0},blockTerrain:o.blockTerrain,out:o.out,outMax:o.out,back:false,spin:0,trail:o.trail,kind:api.G.hero.id==='lan'?'puppet':'kris',
    update(q,dt){
      if(!q.back){q.out-=dt;const k=Math.max(.12,q.out/q.outMax);q.vx=q.ax*spd*k*1.6;q.vy=q.ay*spd*k*1.6;
        if(q.out<=0){q.back=true;q.hit.clear();if(o.onTurn)o.onTurn(q)}}
      else{const dx=api.G.p.x-q.x,dy=api.G.p.y-q.y,d=Math.hypot(dx,dy)||1;q.bs=Math.min(spd*1.5,(q.bs||spd*.3)+spd*4*dt);q.vx=dx/d*q.bs;q.vy=dy/d*q.bs;if(d<api.G.p.r+12)q.life=0}
      if(q.trail&&Math.random()<.5)api.G.fx.push({x:q.x,y:q.y,vx:0,vy:0,life:.22,max:.22,c:q.trail,size:4})},
    draw:null};
  api.G.projs.push(upgradeBasicShot(pr,rank));return pr}

/* Falling strikes for Festival of Rain */
function strike(e,x,y,o){S.strikes.push({e,x,y,t:o.t||.26,t0:o.t||.26,r:o.r,dmg:o.dmg,kind:o.kind,slow:o.slow||0,echo:o.echo,seed:Math.random()})}


CAST.lan=[
  r=>{const p=api.G.p,t=nearest(p.x,p.y,430);if(!t)return false;const base=Math.atan2(t.y-p.y,t.x-p.x),n=basicProjectileCount('lan',r);
    for(let k=0;k<n;k++)boomerang(base+(k-(n-1)/2)*.45,r,{spd:400,out:.42+.02*r,r:11,dmg:basicHitDamage(api.G.hero,r,api.G.evo[0]),trail:'rgba(120,200,255,.5)',draw:null,
      onTurn:api.G.evo[0]?q=>{each(q.x,q.y,74,e=>hit(e,13*rm(r),{slot:0}));ring(q.x,q.y,74,'#ffb347',.3);puff(q.x,q.y,'#ffcf70',8,150,3);juice(3)}:null})},
  r=>{const p=api.G.p,[ax,ay]=aimDir(),life=.62+.03*r,evo=!!api.G.evo[1];
    api.G.projs.push({kind:'dragon',x:p.x+ax*10,y:p.y+ay*10,vx:ax*540,vy:ay*540,r:26,dmg:api.G.hero.skills[1].baseDamage*rm(r),life,life0:life,pierce:9999,hit:new Set(),tidal:false,evo,ret:false,ph:0,
      dmgFor:e=>e.slowT>0?2:1,
      onHit:(q,e)=>{if(e.slowT>0&&!q.tidal){q.tidal=true;combo('Tidal Dragon')}e.slowT=Math.max(e.slowT||0,1.5);puff(e.x,e.y,'#8fd6ff',5,130,3);juice(3)},
      update:(q,dt)=>{q.ph+=dt*16;if(Math.random()<.7)api.G.fx.push({x:q.x+visualRand(-14,14),y:q.y+visualRand(-14,14),vx:visualRand(-40,40),vy:visualRand(-40,40),life:.35,max:.35,c:'rgba(143,214,255,.6)',size:5});
        if(q.evo&&!q.ret&&q.life<.05){q.ret=true;q.vx=-q.vx;q.vy=-q.vy;q.life=q.life0;q.hit.clear();q.tidal=false;ring(q.x,q.y,50,'#ffd34d',.3)}},
      draw:null});
    ring(p.x,p.y,40,'#8fd6ff',.3);juice(6,.04);p.sq=.7},
  r=>{const p=api.G.p,n=troupeGuards(r),full=S.show>0;if(full)combo('Full Troupe');
    for(let k=0;k<n;k++){const a=k/n*TAU+api.G.t,ax=p.x+Math.cos(a)*34,ay=p.y+Math.sin(a)*34;
      S.allies.push({x:ax,y:ay,t:10,dmg:api.G.hero.skills[2].baseDamage*rm(r)*(full?1.5:1),cd:rand(0,.3),slot:a,tg:null,bop:0,hue:k%3,full});
      puff(ax,ay,'#8fd6ff',6,90,3)}
    if(S.allies.length>10)S.allies.splice(0,S.allies.length-10);
    ring(p.x,p.y,60,'#8fd6ff',.4);juice(4)},
  r=>{const p=api.G.p,R=floodRadius(r,api.G.technique);each(p.x,p.y,R,(e,dx,dy)=>{
    const [nx,ny]=norm(dx,dy);
    const force=api.G.evo[3]&&e.slowT>0?-275:170;
    hit(e,api.G.hero.skills[3].baseDamage*rm(r),{kb:[nx*force,ny*force]});
    e.slowT=Math.max(e.slowT||0,api.G.technique.slow);
  });
    sfx({kind:'wave',x:p.x,y:p.y,r:R,life:.5});ring(p.x,p.y,R,'#8fd6ff',.5);ring(p.x,p.y,R*.6,'#d6f1ff',.4);
    for(let k=0;k<16;k++){const a=k/16*TAU;api.G.fx.push({x:p.x+Math.cos(a)*30,y:p.y+Math.sin(a)*30,vx:Math.cos(a)*R*1.6,vy:Math.sin(a)*R*1.6,life:.45,max:.45,c:'rgba(143,214,255,.7)',size:5})}
    juice(8,.05)},
  r=>{S.show=8;S.showAcc=0;S.showDmg=api.G.hero.skills[4].baseDamage*rm(r);S.showGap=rainInterval(r);
    S.showEncoreAt=api.G.evo[4]?api.G.t:Infinity;
    if(S.allies.length){combo('Full Troupe');for(const a of S.allies){a.t=Math.max(a.t,8);if(!a.full){a.full=true;a.dmg*=1.5}}}
    ring(api.G.p.x,api.G.p.y,240,'#8fd6ff',.7);juice(12,.1);banner('Festival of Rain!',1.5)},
];

const SARI_SLASH_HALF=.9;
const SARI_STEP_ANGLE=.87;
const SARI_STEP_TIME=.18;
const SARI_STEP_SPEED=830;
const angleDistance=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
const visibleFrom=(from,to)=>clearLine(from,to,0);
const inArc=(dx,dy,angle,half)=>angleDistance(Math.atan2(dy,dx),angle)<=half;
const sweepReach=(rank,empowered)=>(122+8*rank)*(empowered?1.15:1);

function sariTarget(range){
  const p=api.G.p;
  return nearest(p.x,p.y,range,undefined,e=>visibleFrom(p,e));
}

function sariBasic(rank){
  const g=api.G,p=g.p,evolved=g.evo[0],range=sariSlashReach(rank);
  const target=sariTarget(400);
  if(!target)return false;
  const angle=Math.atan2(target.y-p.y,target.x-p.x);
  const close=Math.hypot(target.x-p.x,target.y-p.y)<range+target.r;
  const damage=basicHitDamage(g.hero,rank,evolved);
  const contacted=new Set();
  if(close){
    each(p.x,p.y,range,(e,dx,dy)=>{
      if(!inArc(dx,dy,angle,SARI_SLASH_HALF)||!visibleFrom(p,e))return;
      const scale=rank>=2&&contacted.size?1.25:1;
      if(hit(e,damage*scale,{slot:0}))contacted.add(e);
    });
    const first=contacted.values().next().value;
    if(rank>=3&&first){
      const shards=[];
      basicContact(g,{kind:'kris',x:first.x,y:first.y,vx:Math.cos(angle)*470,vy:Math.sin(angle)*470,
        r:9,dmg:damage,basicRank:rank,flightSpeed:470,hit:contacted,hitOptions:{slot:0},blockTerrain:true},
      first,nearest,hit,shards,clearLine);
      g.projs.push(...shards);
    }
  }
  const count=basicProjectileCount('sari',rank,evolved)-Number(close);
  for(let k=0;k<count;k++){
    const spread=close?(k%2?1:-1)*Math.ceil((k+1)/2)*.32:(k-(count-1)/2)*.5;
    const shot=boomerang(angle+spread,rank,{spd:470,out:.34+.02*rank,r:9,dmg:damage,blockTerrain:true,
      trail:evolved?'rgba(255,211,77,.5)':'rgba(220,230,240,.4)'});
    shot.hit=new Set(contacted);
  }
  return close?{angle,range,half:SARI_SLASH_HALF}:{angle};
}

function sariSweep(rank){
  const g=api.G,p=g.p,target=g.autoAim?sariTarget(500):null;
  const [ax,ay]=target?[target.x-p.x,target.y-p.y]:aimDir();
  const angle=Math.atan2(ay,ax),empowered=g.identity.empowered;
  const range=sweepReach(rank,empowered),half=empowered?1.6:1.15;
  const damage=g.hero.skills[1].baseDamage*rm(rank)*(empowered?g.technique.momentumDamage:1);
  each(p.x,p.y,range,(e,dx,dy)=>{
    if(!inArc(dx,dy,angle,half)||!visibleFrom(p,e))return;
    const [nx,ny]=norm(dx,dy);
    hit(e,damage,{kb:[nx*280,ny*280]});
  });
  for(const echo of S.images){
    const dx=echo.x-p.x,dy=echo.y-p.y;
    if(echo.t<=0||Math.hypot(dx,dy)>range||!visibleFrom(p,echo)||!inArc(dx,dy,angle,half))continue;
    if(g.evo[1])echo.dmg*=1.5;
    echo.t=0;
  }
  S.kickT=.22;
  sfx({kind:'arc',x:p.x,y:p.y,a:angle,half,r:range,life:.22,c:empowered?'#ffd34d':'#ff9b3d',w:12});
  p.sq=.7;juice(empowered?10:6,.05);
  return {angle,range,half};
}

function placeStepEcho(p,step){
  const echo={x:p.x,y:p.y,t:.5,dmg:step.damage,r:step.radius,fear:step.fear,a:step.angle};
  S.images.push(echo);
  step.last=echo;
}

function sariStep(rank){
  const g=api.G,p=g.p;
  if(p.dash)return false;
  const [ax,ay]=aimDir(),[mx,my]=movementInput();
  const cross=ax*my-ay*mx,along=ax*mx+ay*my;
  const side=Math.abs(cross)>.12?Math.sign(cross):S.stepSide;
  const retreat=along<-.35;
  const angle=Math.atan2(ay,ax)+(retreat?Math.PI:0)+SARI_STEP_ANGLE*side*(retreat?-1:1);
  S.stepSide=-side;
  p.dash={t:SARI_STEP_TIME,vx:Math.cos(angle)*SARI_STEP_SPEED,vy:Math.sin(angle)*SARI_STEP_SPEED,
    hit:new Set(),dmg:20*rm(rank),fire:false,stopAtBlocker:true};
  p.invuln=Math.max(p.invuln,SARI_STEP_TIME+.04);
  const empowered=g.identity.empowered,evolved=!!g.evo[2];
  S.afterstep={angle,damage:g.hero.skills[2].baseDamage*rm(rank),radius:(66+5*rank)*(evolved?1.4:1),
    fear:evolved,spacing:empowered?50:76,last:null};
  placeStepEcho(p,S.afterstep);
  puff(p.x,p.y,'#ffb347',10,130,4);
  juice(5);
  return {angle};
}

function sashTarget(rank){
  const g=api.G,p=g.p,[ax,ay]=aimDir();
  const angle=Math.atan2(ay,ax);
  return nearest(p.x,p.y,sashReach(rank,g.technique),undefined,e=>
    !e.objective&&visibleFrom(p,e)&&(g.autoAim||inArc(e.x-p.x,e.y-p.y,angle,.68)));
}

function swingToFlank(actor,anchor,side,reach){
  // Follow the arc in short chords and stop at the first obstruction.
  const dx=actor.x-anchor.x,dy=actor.y-anchor.y,distance=Math.hypot(dx,dy);
  if(distance<1)return {x:actor.x,y:actor.y};
  const turn=Math.min(1.36,reach/distance)*side,angle=Math.atan2(dy,dx);
  let point={x:actor.x,y:actor.y};
  for(let i=1;i<=8;i++){
    const heading=angle+turn*i/8;
    const next={x:anchor.x+Math.cos(heading)*distance,y:anchor.y+Math.sin(heading)*distance};
    if(!walkable(next.x,next.y,actor.r)||!clearLine(point,next,actor.r))break;
    point=moveOnMap(point.x,point.y,next.x,next.y,actor.r);
  }
  return point;
}

function sariSash(rank){
  const g=api.G,p=g.p;
  if(p.dash)return false;
  const target=sashTarget(rank);
  if(!target)return false;
  const origin={x:p.x,y:p.y},tx=target.x,ty=target.y;
  const [ax,ay]=norm(tx-p.x,ty-p.y),[mx,my]=movementInput();
  const cross=ax*my-ay*mx;
  const side=Math.abs(cross)>.12?Math.sign(cross):S.stepSide;
  const heavy=target.boss||target.r>=30||target.type==='minyak';
  const actor=heavy?p:target,anchor=heavy?target:p;
  const landing=swingToFlank(actor,anchor,heavy?-side:side,heavy?124:156);
  const damage=sashDamage(rank,g.technique);
  if(!hit(target,damage,{visualSlot:3}))return false;
  Object.assign(actor,landing);
  if(heavy){
    p.invuln=Math.max(p.invuln,.18);
    p.vx=p.vy=0;
  }else{
    target.kvx=target.kvy=0;
    target.stun=Math.max(target.stun||0,.35);
  }
  S.stepSide=-side;
  g.identity.charge=1;
  g.identity.window=g.technique.momentumWindow;
  g.identity.releaseT=0;
  markSariKeris(g,target);
  if(g.evo[3]){
    each(landing.x,landing.y,88,(e,dx,dy)=>{
      if(e===target||!visibleFrom(landing,e))return;
      const [nx,ny]=norm(dx,dy);
      hit(e,damage*.65,{visualSlot:3,kb:[nx*220,ny*220]});
    });
    ring(landing.x,landing.y,88,'#ffc2d4',.4,'sash');
  }
  const angle=Math.atan2(ay,ax);
  const cue={x:origin.x,y:origin.y,tx,ty,landX:landing.x,landY:landing.y,heavy};
  sfx({kind:'sari-sash',slot:3,...cue,a:angle,life:.38});
  juice(5,.035);
  return {angle,...cue};
}

const kerisFlight=installSariKerisFlight(api);
CAST.sari=[sariBasic,sariSweep,sariStep,sariSash,kerisFlight.cast];

/* ---------- Auto-cast ---------- */
const bossUp=()=>api.G.boss&&!api.G.boss.dead||api.G.raidBoss&&!api.G.raidBoss.dead;
AUTO.lan={order:[3,1,2,4],when:[null,n=>n(300)>=2,n=>n(330)>=3,n=>n((190+13*api.G.ranks[3])*api.G.technique.radius)>=3,n=>n(360)>=12||bossUp()&&n(400)>=1]};
AUTO.sari={independent:true,order:[3,1,2,4],when:[null,
  n=>!!sariTarget(sweepReach(api.G.ranks[1],api.G.identity.charge))&&(api.G.identity.charge>0||n(130)>=2),
  n=>!api.G.p.dash&&(api.G.identity.charge>0||n(170)>=4),
  n=>!api.G.identity.charge&&!api.G.p.dash&&n(sashReach(api.G.ranks[3],api.G.technique))>=1,
  kerisFlight.ready]};

/* ---------- Hooks ---------- */
HOOKS.update.push(dt=>{
  if(!api.G||api.G.sea!==S)return;const p=api.G.p;
  if(S.kickT>0)S.kickT-=dt;
  for(const f of S.fx)f.life-=dt;if(S.fx.length)S.fx=S.fx.filter(f=>f.life>0);

  // Lan: guards
  if(S.allies.length){
    for(const a of S.allies){a.t-=dt;a.cd-=dt;if(a.bop>0)a.bop-=dt*5;
      if(a.tg&&(a.tg.dead||Math.hypot(a.tg.x-p.x,a.tg.y-p.y)>440))a.tg=null;
      if(!a.tg){const skip=new Set();for(const b of S.allies)if(b!==a&&b.tg)skip.add(b.tg);
        let t=nearest(a.x,a.y,340,skip)||nearest(a.x,a.y,340);if(t&&Math.hypot(t.x-p.x,t.y-p.y)>440)t=null;a.tg=t}
      let gx,gy,stop=6;
      if(a.tg){gx=a.tg.x;gy=a.tg.y;stop=a.tg.r+12}else{const q=a.slot+api.G.t*.8;gx=p.x+Math.cos(q)*48;gy=p.y+Math.sin(q)*48}
      const dx=gx-a.x,dy=gy-a.y,d=Math.hypot(dx,dy)||1;
      if(d>stop){const v=Math.min(270,d*8);a.x+=dx/d*v*dt;a.y+=dy/d*v*dt;a.fx=dx<0?-1:1}
      if(a.tg&&d<=stop+6&&a.cd<=0){a.cd=.45;a.bop=1;
        if(a.tg.slowT>0&&!(a.tg.hits.ripple>api.G.t)){
          a.tg.hits.ripple=api.G.t+.65;
          each(a.tg.x,a.tg.y,80,e=>{if(e!==a.tg)hit(e,a.dmg*.6,{visualSlot:2})});
          ring(a.tg.x,a.tg.y,80,'#84f2ef',.45,'ripple');
        }
        const landed=hit(a.tg,a.dmg,{visualSlot:2,kb:[dx/d*90,dy/d*90]});
        if(landed&&api.G.evo[2])a.tg.slowT=Math.max(a.tg.slowT||0,1.5);
        puff(a.tg.x,a.tg.y,'#8fd6ff',3,80,2)}
      if(a.t<=0)puff(a.x,a.y,'#8fd6ff',6,90,3)}
    S.allies=S.allies.filter(a=>a.t>0)}
  // Lan: Festival of Rain
  if(S.show>0){S.show-=dt;S.showAcc+=dt;
    while(S.showAcc>=S.showGap){S.showAcc-=S.showGap;const c=onScreen();if(!c.length)break;
      const e=api.G.boss&&!api.G.boss.dead&&c.includes(api.G.boss)&&random()<.2?api.G.boss:c[random()*c.length|0];
      strike(e,e.x,e.y,{r:40,dmg:S.showDmg,kind:'puppet',slow:1.2});
      if(api.G.t>=S.showEncoreAt){
        let guard=null,range=180;
        for(const ally of S.allies){
          const distance=Math.hypot(ally.x-e.x,ally.y-e.y);
          if(distance<=range){guard=ally;range=distance}
        }
        if(guard){
          S.showEncoreAt=api.G.t+1;
          strike(null,guard.x,guard.y,{r:90,dmg:S.showDmg*.5,kind:'puppet',slow:.8});
        }
      }
    }}

  // Sari's echoes follow the resolved path and land at the actual stopping point.
  const step=S.afterstep;
  if(step){
    const dx=p.x-step.last.x,dy=p.y-step.last.y,distance=Math.hypot(dx,dy);
    if(p.dash&&distance>=step.spacing){
      const fraction=step.spacing/distance;
      placeStepEcho({x:step.last.x+dx*fraction,y:step.last.y+dy*fraction},step);
    }
    if(!p.dash){
      if(distance>.1)placeStepEcho(p,step);
      sfx({kind:'sari-land',x:p.x,y:p.y,a:step.angle,life:.25});
      S.afterstep=null;
    }
  }
  for(const echo of S.images){
    echo.t-=dt;
    if(echo.t>0)continue;
    each(echo.x,echo.y,echo.r,(e,dx,dy)=>{
      if(echo.slot===4&&e.boss||!visibleFrom(echo,e))return;
      const [nx,ny]=norm(dx,dy);
      hit(e,echo.dmg,{visualSlot:echo.slot??2,kb:[nx*160,ny*160]});
      if(echo.fear&&!e.boss)e.fear=Math.max(e.fear,1.2);
    });
    ring(echo.x,echo.y,echo.r,'#ffb347',.3,'echo');
    puff(echo.x,echo.y,'#ffb347',8,170,4);
    juice(5,.02);
  }
  if(S.images.length)S.images=S.images.filter(echo=>echo.t>0);
  // falling strikes
  if(S.strikes.length){
    for(const s of S.strikes){
      if(s.e&&!s.e.dead){s.x=s.e.x;s.y=s.e.y}
      s.t-=dt;
      if(s.t>0)continue;
      each(s.x,s.y,s.r,e=>{hit(e,s.dmg,{visualSlot:4});if(s.slow)e.slowT=Math.max(e.slowT||0,s.slow)});
      ring(s.x,s.y,s.r,'#8fd6ff',.28);puff(s.x,s.y,'#8fd6ff',5,140,3);juice(3);
    }
    S.strikes=S.strikes.filter(s=>s.t>0);
  }
});
}
