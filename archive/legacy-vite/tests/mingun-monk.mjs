import assert from 'node:assert/strict';
import test from 'node:test';
import {SPECIALIZATIONS} from '../src/content/specializations.js';
import {installNadi,thousandPalmsMoveMultiplier} from '../src/game/heroes/nadi.js';

function setup(){
  const HOOKS={newGame:[],update:[],cleanup:[],hurt:[],hit:[]};
  const g={t:0,raid:null,p:{x:0,y:0,face:[1,0]},world:{projectedDepth:(_x,y)=>y},
    roster:{},identity:{},projs:[],fx:[],enemies:[],cds:[0,0,0,0,0],evo:{},technique:SPECIALIZATIONS.nadi.base};
  let released=0;
  const contacts=[];
  const api={G:g,W:960,H:600,SC:1,HEROES:{},CAST:{},AUTO:{},HOOKS,rm:rank=>1+.25*(rank-1),aimDir:()=>g.p.face,
    nearest:(x,y,r,skip)=>g.enemies.filter(e=>!e.dead&&!skip?.has(e)&&Math.hypot(e.x-x,e.y-y)<r)
      .sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0],
    each(x,y,r,fn){
      for(const e of g.enemies)if(!e.dead&&Math.hypot(e.x-x,e.y-y)<r+e.r)fn(e,e.x-x,e.y-y);
    },
    clearLine:(_from,to)=>!to.cover,moveOnMap:(_x,_y,x,y)=>({x,y}),
    resolveHitFeedback(){},text(){},signatureReleased(){released++},
    hit(e,damage,o){if(e.dodge)return;const critical=e.critical||o.forceCritical;e.hp-=damage;
      contacts.push({e,slot:o.slot,damage,critical});
      if(o.kb&&!e.boss){e.kvx+=o.kb[0];e.kvy+=o.kb[1]}
      HOOKS.hit.forEach(fn=>fn(e,o));
      if(e.hp<=0)e.dead=true;
      if(o.batch){o.batch.damage+=damage;if(critical)o.batch.criticals++}
      return true;}
  };
  const deflect=installNadi(api);
  g.hero=api.HEROES.nadi;
  HOOKS.newGame.forEach(fn=>fn(g));
  return {g,api,contacts,deflect,releases:()=>released,enemy(x,y,critical=false){
    const e={x,y,r:10,hp:1000,kvx:0,kvy:0,critical};g.enemies.push(e);return e;
  },cast:(slot,rank=1)=>api.CAST.nadi[slot](rank),hurt:amount=>HOOKS.hurt[0](amount),
  advance(seconds){
    const end=g.t+seconds;
    while(g.t<end-1e-8){const dt=Math.min(.05,end-g.t);g.t+=dt;HOOKS.update.forEach(fn=>fn(dt))}
  },clear:()=>HOOKS.cleanup.forEach(fn=>fn())};
}

test('Buddha Palm launches toward visible ranged targets and keeps its rank bonuses',()=>{
  const {g,enemy,cast,contacts}=setup();
  const first=enemy(160,0),second=enemy(0,190);
  enemy(40,0).cover=true;
  enemy(0,-280);
  assert.deepEqual(cast(0,3),{angle:0});
  assert.equal(contacts.length,0,'Damage waits for the projectile');
  assert.equal(g.projs.length,2);
  assert.ok(g.projs[0].vx>0&&g.projs[1].vy>0);
  for(const palm of g.projs){
    assert.equal(palm.dmg,21);
    assert.deepEqual(palm.hitOptions,{hero:'nadi',slot:0});
  }
  first.dead=second.dead=true;
  assert.equal(cast(0,3),false);
});

test('Landed Buddha Palms build and refresh Recall, while missed palms and item hits earn none',()=>{
  const {g,api,enemy,cast,advance}=setup();
  const foe=enemy(180,0);
  cast(0);
  const palm=g.projs[0];
  assert.equal(g.identity.charge??0,0);
  foe.dodge=true;api.hit(foe,palm.dmg,palm.hitOptions);
  foe.dodge=false;api.hit(foe,palm.dmg,{slot:0,origin:'item'});
  assert.equal(g.identity.charge??0,0);
  api.hit(foe,palm.dmg,palm.hitOptions);
  assert.equal(g.identity.charge,1);
  advance(5);
  api.hit(foe,palm.dmg,palm.hitOptions);
  advance(5.95);
  assert.equal(g.identity.charge,2);
  advance(.05);
  assert.equal(g.identity.charge,0);
});

test('Thousand Palms speeds up movement and banks Recall once per landed beat',()=>{
  const {g,enemy,cast,advance,contacts}=setup();
  const near=enemy(46,0,true),rear=enemy(-45,0),far=enemy(160,0);
  assert.equal(thousandPalmsMoveMultiplier(g),1);
  cast(1);advance(.25);
  assert.equal(thousandPalmsMoveMultiplier(g),1.2);
  assert.equal(g.identity.charge,2);
  assert.ok(contacts.length>0&&contacts.length<198);
  advance(1);
  assert.ok(g.roster.nadi.barrage);
  assert.ok(contacts.length<198);
  advance(.90);
  assert.ok(g.roster.nadi.barrage);
  advance(.01);
  assert.equal(g.roster.nadi.barrage,null);
  assert.equal(thousandPalmsMoveMultiplier(g),1);
  for(const [e,count] of [[near,99],[rear,99],[far,0]])assert.equal(contacts.filter(h=>h.e===e).length,count);
  assert.equal(g.identity.charge,9);
  assert.equal(g.identity.ready,true);
});

test('Hand of Buddha spends Recall on a wider wave that travels and hits each foe once',()=>{
  const {g,enemy,cast,advance,contacts,releases}=setup();
  enemy(48,0,true);const far=enemy(270,0),edge=enemy(220,85),side=enemy(180,120),rear=enemy(-160,0);
  cast(1);advance(2.16);cast(2);
  assert.equal(g.identity.charge,0);
  assert.equal(releases(),1);
  assert.equal(far.hp,1000);
  advance(.6);
  assert.deepEqual(contacts.filter(h=>h.slot===2&&h.e===far).map(h=>h.damage),[81]);
  assert.equal(edge.hp,919);
  assert.equal(side.hp,1000);
  assert.equal(rear.hp,1000);
});

test('An empowered Hand of Buddha sends the remaining Thousand Palms forward',()=>{
  const {g,api,enemy,cast,advance,hurt,contacts}=setup();
  const distant=enemy(360,0),behind=enemy(-360,0);
  cast(3);hurt(40);
  cast(1);advance(.48);
  assert.equal(g.roster.nadi.barrage.beat,2);
  assert.equal(api.AUTO.nadi.when[2](()=>8),false,'The player controls whether to end the flurry early');
  cast(2);
  const wave=g.roster.nadi.waves[0];
  assert.equal(wave.palms,77);
  assert.equal(wave.range,390);
  assert.equal(g.roster.nadi.barrage,null);
  assert.equal(thousandPalmsMoveMultiplier(g),1);
  advance(.65);
  const hits=contacts.filter(h=>h.e===distant&&h.slot===2);
  assert.equal(hits.length,1);
  assert.equal(hits[0].damage.toFixed(2),'113.53');
  assert.equal(behind.hp,1000);
});

test('A regular Hand of Buddha lets Thousand Palms finish around Nadi',()=>{
  const {g,cast}=setup();
  cast(1);cast(2);
  assert.ok(g.roster.nadi.barrage);
  assert.equal(g.roster.nadi.waves[0].palms,0);
  assert.equal(g.roster.nadi.waves[0].range,300);
});

test('Recall expires, dodges add no charge and switching arenas clears pending skills',()=>{
  const {g,enemy,cast,advance,contacts,clear}=setup();
  const foe=enemy(55,0,true);
  foe.dodge=true;
  cast(1);advance(2.16);assert.equal(g.identity.charge,0);
  foe.dodge=false;
  cast(1);advance(2.16);assert.equal(g.identity.charge,9);
  advance(6);assert.equal(g.identity.charge,0);
  cast(0);cast(1);cast(2);cast(4);g.raid={};
  const prior=contacts.length;
  advance(1);
  assert.equal(contacts.length,prior);
  assert.equal(g.projs.length,0);
  assert.equal(g.roster.nadi.lotus,null);
  assert.equal(g.identity.charge,0);
  cast(4);clear();assert.equal(g.roster.nadi.lotus,null);
});

test('Buddha Lotus damages enemies along its swept path and ricochets off both screen axes',()=>{
  const {g,api,enemy,cast,advance,contacts}=setup();
  const foe=enemy(234,108),offscreen=enemy(500,60),untouched=enemy(-420,-240);
  foe.boss=true;
  const weak=enemy(150,75);weak.hp=25;
  cast(4);
  const lotus=g.roster.nadi.lotus;
  assert.ok(lotus);
  assert.equal(cast(4),false);
  advance(.5);
  assert.equal(foe.hp,935);
  assert.ok(!foe.dead);
  assert.equal(weak.dead,true);
  assert.equal(contacts.filter(contact=>contact.e===foe&&contact.slot===4).length,1);
  assert.equal(offscreen.hp,1000);
  assert.equal(untouched.hp,1000);
  assert.ok(lotus.vx>0&&lotus.vy>0);
  advance(.28);
  assert.ok(lotus.vx<0&&lotus.vy<0);
  assert.ok(Math.abs(lotus.x)+lotus.radius<=api.W/2&&Math.abs(lotus.y)+lotus.radius<=api.H/2);
  advance(g.technique.duration-.78);
  assert.equal(g.roster.nadi.lotus,null);
});

test('Buddha Lotus fits a resized screen and still strikes along projected terrain',()=>{
  const {g,api,enemy,cast,advance}=setup();
  g.world.projectedDepth=(x,y)=>y-(x>100?160:0);
  const foe=enemy(250,280);
  cast(4);
  advance(.5);
  assert.equal(foe.hp,935);
  api.W=320;api.H=520;
  advance(.05);
  const {x,y,radius}=g.roster.nadi.lotus;
  assert.ok(Math.abs(x)+radius<=160&&Math.abs(y)+radius<=260);
});

test('Buddha Lotus can hit a foe again after one second and scales damage with rank',()=>{
  const {g,enemy,cast,advance,contacts}=setup();
  const foe=enemy(0,-28);
  cast(4,3);
  const lotus=g.roster.nadi.lotus;
  for(let i=0;i<20;i++){
    Object.assign(foe,{x:lotus.x,y:lotus.y+foe.r});
    advance(.05);
  }
  assert.deepEqual(contacts.map(h=>h.damage),[97.5]);
  Object.assign(foe,{x:lotus.x,y:lotus.y+foe.r});
  advance(.05);
  assert.deepEqual(contacts.map(h=>h.damage),[97.5,121.875]);
});

test('A lotus rebound boosts contact damage briefly and does not stack with Recall',()=>{
  const {g,enemy,cast,advance,hurt,contacts}=setup();
  cast(4);advance(.6);
  const lotus=g.roster.nadi.lotus;
  const first=enemy(lotus.x,lotus.y+10);
  advance(.05);
  assert.deepEqual(contacts.filter(h=>h.e===first).map(h=>h.damage),[81.25]);
  const next=enemy(lotus.x,lotus.y+10);
  g.p.face=[-1,0];
  cast(3);hurt(40);cast(2);advance(.05);
  assert.deepEqual(contacts.filter(h=>h.e===next&&h.slot===4).map(h=>h.damage),[87.75]);
});

test('Still Palm softens the first direct hit and the evolved circle stays up for three seconds',()=>{
  const {g,cast,advance,hurt}=setup();
  g.evo[3]=true;
  cast(3);advance(2);
  assert.equal(hurt(100),50);
  assert.equal(g.identity.charge,3);
  assert.equal(hurt(100),100);
  assert.ok(g.roster.nadi.guard);
  advance(1);
  assert.equal(g.roster.nadi.guard,null);
  assert.equal(hurt(100),100);
});

test('A perfectly timed Still Palm fills Recall and reduces the incoming hit by 75%',()=>{
  const {g,cast,advance,hurt}=setup();
  cast(3);advance(.3);
  assert.equal(hurt(100),25);
  assert.equal(g.identity.charge,9);
  assert.equal(g.identity.ready,true);
  cast(2);
  assert.equal(g.identity.charge,0);
  assert.equal(hurt(100),100);
});

test('The Still Palm circle follows Nadi, pushes enemies outwards and hits each on a cooldown',()=>{
  const {g,enemy,cast,advance,contacts}=setup();
  const east=enemy(100,0),west=enemy(-100,0),far=enemy(240,0);
  cast(3);advance(.05);
  assert.equal(g.identity.charge,9);
  assert.ok(g.roster.nadi.guard);
  assert.ok(east.hp<1000&&east.kvx>0&&west.hp<1000&&west.kvx<0);
  advance(.5);
  assert.equal(contacts.length,2);
  advance(.1);
  assert.equal(contacts.length,4);
  assert.equal(far.hp,1000);
  g.p.x=180;advance(.05);
  assert.ok(far.hp<1000&&far.kvx>0);
  advance(1);
  assert.equal(g.roster.nadi.guard,null);
});

test('Still Palm deflects a fast shot at the swept edge and sends it back as a palm',()=>{
  const {g,cast,deflect}=setup();
  const q={x:-140,y:0,vx:-800,vy:0,r:5,life:1};
  cast(3,2);
  assert.equal(deflect(145,120,{...q,y:120}),false);
  assert.equal(deflect(145,0,q),true);
  assert.equal(g.identity.charge,9);
  const palm=g.projs[0];
  assert.ok(palm.x>95&&palm.x<105&&palm.vx>0);
  assert.equal(palm.dmg,35);
  assert.deepEqual(palm.hitOptions,{hero:'nadi',slot:3});
});

test('Still Palm aims a deflected shot at a visible target outside the circle',()=>{
  const {g,enemy,cast,deflect}=setup();
  enemy(82,0);
  enemy(150,0).cover=true;
  enemy(193,70);
  cast(3);
  assert.equal(deflect(125,0,{x:90,y:0,vx:-500,vy:0,r:5,life:1}),true);
  const palm=g.projs[0];
  assert.ok(palm.vx>0&&palm.vy>0);
  assert.ok(Math.abs(palm.vy/palm.vx-70/93)<1e-8);
});

test('Hand of Buddha redirects Buddha Lotus and Perfect Recall briefly amplifies its hits',()=>{
  const {g,api,enemy,cast,advance,hurt,contacts}=setup();
  const foe=enemy(-240,-130);
  cast(4);advance(.2);
  const lotus=g.roster.nadi.lotus,{until}=lotus;
  g.p.face=[-Math.SQRT1_2,-Math.SQRT1_2];
  cast(3);hurt(40);
  assert.equal(api.AUTO.nadi.when[2](()=>10),false,'Steering stays available for a manual cast');
  cast(2);
  assert.equal(lotus.vx,-1);
  assert.equal(lotus.vy,-1);
  assert.equal(lotus.until,until);
  assert.equal(g.identity.charge,0);
  advance(.6);
  assert.deepEqual(contacts.filter(h=>h.slot===4&&h.e===foe).map(h=>h.damage),[87.75]);
  assert.ok(lotus.boostUntil>g.t);
  advance(1.2);
  assert.ok(lotus.boostUntil<=g.t);
});

test('An uncharged Hand of Buddha can steer at base power',()=>{
  const {g,enemy,cast,advance,contacts}=setup();
  const foe=enemy(-220,100);
  g.cds[2]=5;
  cast(4);
  assert.equal(g.cds[2],1,'Launching the lotus makes steering available early in its flight');
  g.p.face=[-1,0];
  cast(2);advance(.55);
  const lotus=g.roster.nadi.lotus;
  assert.equal(lotus.vx,-1);
  assert.equal(lotus.vy,1,'A horizontal steer preserves the vertical direction');
  assert.equal(g.roster.nadi.waves.length,0);
  assert.equal(lotus.boostUntil,0);
  assert.deepEqual(contacts.filter(h=>h.e===foe&&h.slot===4).map(h=>h.damage),[65]);
});
