import assert from 'node:assert/strict';
import test from 'node:test';
import {EVOS,PASSIVES} from '../src/content/core.js';
import {SPECIALIZATIONS} from '../src/content/specializations.js';
import {applyEvolution,availableEvolutions} from '../src/game/blessing-picker.js';
import {rankDamage} from '../src/game/skill-ranks.js';
import {installAsha} from '../src/game/heroes/asha.js';
import {installMira} from '../src/game/heroes/mira.js';
import {goldDustBuff,installDani} from '../src/game/heroes/dani.js';
import {installVanna,isLoomBound} from '../src/game/heroes/vanna.js';

const installers={asha:installAsha,mira:installMira,dani:installDani,vanna:installVanna};

function setup(id){
  const HOOKS={newGame:[],cleanup:[],update:[],hit:[],hurt:[],dmgMul:[]};
  let g;
  const api={
    HEROES:{},CAST:{},AUTO:{},HOOKS,get G(){return g},
    rm:rankDamage,aimDir:()=>[1,0],safePoint:(x,y)=>({x,y}),clearLine:(_from,e)=>!e.blocked,
    ring:(x,y,r)=>g.fx.push({kind:'ring',x,y,r}),text(){},puff(){},juice(){},audio:{play(){}},signatureReleased(){},
    each(x,y,r,fn){
      for(const e of g.enemies)if(!e.dead&&Math.hypot(e.x-x,e.y-y)<r+e.r)fn(e,e.x-x,e.y-y);
    },
    nearest(x,y,r,skip){
      let target=null,best=r;
      for(const e of g.enemies){
        const distance=Math.hypot(e.x-x,e.y-y);
        if(e.dead||skip?.has(e)||distance>=best)continue;
        target=e;best=distance;
      }
      return target;
    },
    hit(e,damage,options){
      if(e.dead||e.reject)return false;
      for(const multiply of HOOKS.dmgMul)damage*=multiply(e,options);
      e.hp-=damage;
      HOOKS.hit.forEach(fn=>fn(e,options));
      e.dead=e.hp<=0;
      if(options.kb&&!e.boss&&e.type!=='body')e.pushes.push(options.kb);
      return true;
    }
  };
  installers[id](api);
  function start(){
    if(g)HOOKS.cleanup.forEach(fn=>fn());
    g={hero:api.HEROES[id],p:{x:0,y:0,hp:60,maxHp:100,r:16,face:[1,0]},t:0,raid:null,roster:{},identity:{},
      technique:SPECIALIZATIONS[id].base,fx:[],projs:[],enemies:[],evo:{},pass:{},ranks:[1,1,1,1,1],cds:[0,0,0,0,0]};
    HOOKS.newGame.forEach(fn=>fn(g));
    return g;
  }
  start();
  return {
    get g(){return g},start,
    enemy(x,y=0,extra={}){const e={x,y,hp:1000,r:8,stun:0,pushes:[],...extra};g.enemies.push(e);return e},
    cast:(slot,rank=g.ranks[slot])=>api.CAST[id][slot](rank),
    contact:(e,shot=g.projs.at(-1))=>api.hit(e,shot.dmg,shot.hitOptions),
    hurt:damage=>HOOKS.hurt.reduce((d,fn)=>fn(d)??d,damage),
    step(seconds){
      const end=g.t+seconds;
      while(g.t<end){
        const dt=Math.min(.05,end-g.t);
        g.t+=dt;HOOKS.update.forEach(fn=>fn(dt));
      }
    }
  };
}

for(const id of Object.keys(installers)){
  test(`${id} has a claimable recipe in each of five slots and a fresh run starts without claims`,()=>{
    const kit=setup(id),{g}=kit;
    const recipes=EVOS[id];
    assert.deepEqual(recipes.map(r=>r.i).sort(),[0,1,2,3,4]);
    for(const recipe of recipes){
      const {i,item}=recipe;
      assert.ok(PASSIVES.some(p=>p.id===item));
      g.ranks[i]=4;g.pass[item]=1;
      assert.ok(!availableEvolutions(g,recipes).includes(recipe));
      g.ranks[i]=5;delete g.pass[item];
      assert.ok(!availableEvolutions(g,recipes).includes(recipe));
      g.pass[item]=1;
      assert.ok(availableEvolutions(g,recipes).includes(recipe));
      g.trackedEvolution=i;
      applyEvolution(g,recipe);
      assert.equal(g.trackedEvolution,null);
      assert.ok(!availableEvolutions(g,recipes).includes(recipe));
    }
    assert.deepEqual(kit.start().evo,{});
  });
}

test('Asha basic charges only one other nearby chope per volley, and only on accepted hits',()=>{
  const {g,enemy,cast,contact}=setup('asha');
  const first=enemy(220),other=enemy(250),third=enemy(255,55);
  cast(1);cast(0);contact(first);
  assert.deepEqual(g.roster.asha.tickets.map(t=>t.served),[true,false,false]);

  cast(2);cast(1);
  g.evo[0]=true;cast(0,5);
  other.reject=true;
  assert.equal(contact(other),false);
  assert.equal(g.roster.asha.tickets.filter(t=>t.served).length,0);
  other.reject=false;contact(other);
  assert.deepEqual(g.roster.asha.tickets.map(t=>t.served),[true,false,true]);
  cast(2);cast(1);
  contact(third);
  assert.equal(g.roster.asha.tickets.filter(t=>t.served).length,1);
});

test('Asha preserves Queue Jumper and evolved receipts reserve surviving recipients',()=>{
  const kit=setup('asha');
  for(const evolved of [false,true]){
    const g=kit.start();
    const first=kit.enemy(220),other=kit.enemy(240),recipient=kit.enemy(350);
    g.evo[1]=true;g.evo[2]=evolved;
    kit.cast(1);
    assert.deepEqual(g.roster.asha.tickets.map(t=>[t.e,t.served]),[[first,true],[other,false]]);
    kit.cast(2);
    assert.equal(recipient.hp,988);
    assert.deepEqual(g.roster.asha.tickets.map(t=>t.e),evolved?[other,recipient]:[other]);
    if(evolved)assert.equal(g.roster.asha.tickets.at(-1).served,false);
    kit.step(6);
    assert.equal(g.roster.asha.tickets.length,0);
  }
});

test('Asha F adds a shorter rear cone, with half damage and no double hit at contact range',()=>{
  const kit=setup('asha');
  for(const evolved of [true,false]){
    const g=kit.start();g.evo[3]=evolved;
    const front=kit.enemy(110),rear=kit.enemy(-110),close=kit.enemy(-4),far=kit.enemy(-180);
    kit.cast(3);
    assert.deepEqual([front.hp,rear.hp,close.hp,far.hp],[976,evolved?988:1000,976,1000]);
    if(evolved)assert.ok(rear.pushes[0][0]<0);
  }
});

test('Asha R chopes and charges up to three survivors at the fixed sale center on the last tick',()=>{
  const kit=setup('asha');
  for(const evolved of [true,false]){
    const g=kit.start();g.evo[4]=evolved;
    const crowd=[kit.enemy(90),kit.enemy(60),kit.enemy(50),kit.enemy(110)];
    const far=kit.enemy(550),fatal=kit.enemy(30,0,{hp:53});
    kit.cast(4);g.p.x=500;kit.step(4.1);
    assert.equal(g.roster.asha.tickets.length,0);
    kit.step(.9);
    assert.deepEqual(g.roster.asha.tickets.map(t=>t.e),evolved?[crowd[2],crowd[1],crowd[0]]:[]);
    assert.ok(g.roster.asha.tickets.every(t=>t.served));
    assert.ok(crowd.every(e=>e.hp===940));
    assert.equal(far.hp,1000);
    assert.ok(fatal.dead);
  }
});

test('Mira basic earns one portion on a multi-hit arc and a fresh run drops the perk and heat',()=>{
  const kit=setup('mira');
  for(const evolved of [true,false]){
    const g=kit.start();g.evo[0]=evolved;
    kit.enemy(55);const wing=kit.enemy(65,20,{reject:true});kit.enemy(-80);
    kit.cast(0);
    assert.equal(g.roster.mira.portions,0);
    wing.reject=false;
    for(let swing=1;swing<=4;swing++){
      kit.cast(0);
      assert.equal(g.roster.mira.portions,evolved?Math.min(swing,3):0);
    }
  }
});

test('Mira Q ricochets once from the first accepted lid hit to a foe outside its lane',()=>{
  const kit=setup('mira');
  for(const evolved of [true,false]){
    const g=kit.start();g.evo[1]=evolved;
    const forward=kit.enemy(100),end=kit.enemy(205),flank=kit.enemy(95,60),second=kit.enemy(110,-85);
    kit.cast(1);
    assert.deepEqual([forward.hp,end.hp,flank.hp,second.hp],[976,976,evolved?988:1000,1000]);
    assert.equal(g.identity.charge,evolved?3:2);
  }
});

test('Mira preserves One More Bowl only for servings that spend heat',()=>{
  const kit=setup('mira');
  for(const evolved of [true,false]){
    const g=kit.start();g.evo[2]=evolved;
    const near=kit.enemy(90),far=kit.enemy(0,155);
    kit.cast(2);assert.equal(far.hp,1000);
    kit.cast(1);kit.cast(2);
    assert.equal(g.p.hp,66);
    assert.equal(g.identity.charge,0);
    assert.equal(far.hp,evolved?963:1000);
    assert.equal(near.hp,911);
  }
});

test('Mira F vents the first real block only, at the guard rank and current player position',()=>{
  const kit=setup('mira');
  for(const evolved of [true,false]){
    const g=kit.start();g.evo[3]=evolved;
    const nearby=kit.enemy(175),far=kit.enemy(250);
    kit.cast(3,5);g.p.x=150;
    assert.equal(kit.hurt(0),0);
    assert.equal(nearby.hp,1000);
    assert.equal(kit.hurt(20),15);
    kit.hurt(20);
    kit.step(.05);
    assert.equal(nearby.hp,evolved?976:1000);
    if(evolved)assert.ok(nearby.pushes[0][0]>0);
    assert.equal(far.hp,1000);
    assert.equal(g.identity.charge,1);
    kit.step(3.05);
    assert.equal(kit.hurt(20),20);
  }
});

test('Mira R adds a midpoint valve and banks one portion across both valves',()=>{
  const kit=setup('mira');
  for(const evolved of [true,false]){
    const g=kit.start();g.evo[4]=evolved;
    const midway=kit.enemy(170,90),end=kit.enemy(340,90);
    kit.cast(4);g.p.x=-500;
    kit.step(.31);
    assert.equal(midway.hp,evolved?962:1000);
    assert.equal(end.hp,1000);
    assert.equal(g.identity.charge,evolved?1:0);
    kit.step(.4);
    assert.equal(end.hp,962);
    assert.equal(g.identity.charge,evolved?1:0);
  }
});

test('Dani basic adds one short half-damage rivet along movement, independent of the aimed volley',()=>{
  const kit=setup('dani');
  for(const evolved of [true,false]){
    const g=kit.start();g.evo[0]=evolved;g.p.moving=true;g.p.face=[0,1];
    kit.enemy(100);kit.cast(0,5);
    assert.equal(g.projs.length,evolved?4:3);
    assert.ok(g.projs.at(-1).vx>0);
    if(evolved){
      const side=g.projs[0];
      assert.deepEqual([side.vx,side.vy,side.dmg,side.pierce],[0,440,16,1]);
      assert.ok(side.life<.5&&!side.basicRank);
    }
    g.projs.length=0;g.p.moving=false;kit.cast(0,5);
    assert.equal(g.projs.length,3);
  }
});

test('Dani Q pushes each eligible target once on the last spin, and no sooner',()=>{
  const kit=setup('dani');
  for(const evolved of [true,false]){
    const g=kit.start();g.evo[1]=evolved;
    const foe=kit.enemy(100),boss=kit.enemy(120,20,{boss:true}),blocked=kit.enemy(0,100,{blocked:true});
    kit.cast(1);kit.step(1.2);
    assert.equal(foe.pushes.length,0);
    kit.step(.61);
    assert.equal(foe.pushes.length,evolved?1:0);
    if(evolved)assert.ok(foe.pushes[0][0]>0);
    assert.equal(boss.pushes.length+blocked.pushes.length,0);
  }
});

test('Dani preserves Lasting Gold at the earned rank and its buff expires',()=>{
  const kit=setup('dani');
  for(const evolved of [true,false]){
    const g=kit.start();g.evo[2]=evolved;kit.cast(2,5);
    const duration=evolved?9:7;
    assert.equal(goldDustBuff(g).until,duration);
    kit.step(duration+.01);
    assert.equal(goldDustBuff(g),null);
  }
});

test('Dani F pulls foes toward the fixed target on the first wave only',()=>{
  const kit=setup('dani');
  for(const evolved of [true,false]){
    const g=kit.start();g.evo[3]=evolved;
    const center=kit.enemy(170),flank=kit.enemy(170,100),boss=kit.enemy(170,-100,{boss:true});
    kit.cast(3);g.p.x=-400;kit.step(2);
    assert.equal(center.hp,885);
    assert.equal(flank.hp,885);
    assert.equal(flank.pushes.length,evolved?1:0);
    if(evolved)assert.ok(flank.pushes[0][1]<0);
    assert.equal(center.pushes.length+boss.pushes.length,0);
  }
});

test('Dani R forks exactly every fifth bar and steers all three shots with movement',()=>{
  const kit=setup('dani');
  for(const evolved of [true,false]){
    const g=kit.start();g.evo[4]=evolved;
    kit.cast(4);kit.step(.83);
    assert.equal(g.projs.length,4);
    g.p.moving=true;g.p.face=[0,-1];kit.step(.1);
    if(evolved){
      const [left,right,center]=g.projs.slice(-3);
      assert.ok(left.vx*right.vx<0&&left.vy<0&&right.vy<0&&center.vx===0);
      assert.ok([left,right].every(q=>q.dmg===13&&q.life<.58&&q.pierce===1&&q.hitOptions.slot===4));
    }
    kit.step(2.2);
    assert.equal(g.projs.length,evolved?21:15);
  }
});

test('Vanna basic sustains existing stitches and slows ordinary ghosts without marking new ones',()=>{
  const kit=setup('vanna');
  for(const evolved of [true,false]){
    const g=kit.start();g.evo[0]=evolved;
    const foe=kit.enemy(80),far=kit.enemy(235),boss=kit.enemy(110,60,{boss:true});
    kit.cast(2);kit.step(3);
    foe.slowT=boss.slowT=0;
    for(const e of [foe,far,boss]){kit.cast(0);kit.contact(e)}
    assert.equal(g.roster.vanna.stitches.get(foe),evolved?5:4);
    assert.equal(g.roster.vanna.stitches.has(far),false);
    assert.equal(foe.slowT,evolved?.45:0);
    assert.equal(boss.slowT,0);
    kit.step(2.01);
    assert.equal(g.roster.vanna.stitches.size,0);
  }
});

test('Vanna Q scatters up to three unique bursts from stitched targets to nearby visible foes',()=>{
  const kit=setup('vanna');
  for(const evolved of [true,false]){
    const g=kit.start();g.evo[1]=evolved;
    const source=kit.enemy(70),other=kit.enemy(170),third=kit.enemy(270),fourth=kit.enemy(260,-8);
    const flank=kit.enemy(70,70),blocked=kit.enemy(72,-65,{blocked:true}),next=kit.enemy(170,-75),last=kit.enemy(270,85);
    const beyondCap=kit.enemy(255,-95);
    for(const e of [source,other,third,fourth])g.roster.vanna.stitches.set(e,4);
    kit.cast(1);
    assert.deepEqual([source.hp,other.hp,third.hp,fourth.hp],[949,949,949,949]);
    assert.ok([flank,next,last].every(e=>e.hp===(evolved?983:1000)));
    assert.equal(blocked.hp,1000);
    assert.equal(beyondCap.hp,1000);
  }
});

test('Vanna E can make five distinct hops while keeping line of sight and stitch expiry',()=>{
  const kit=setup('vanna');
  for(const evolved of [true,false]){
    const g=kit.start();g.evo[2]=evolved;
    const path=Array.from({length:6},(_,i)=>kit.enemy(90+100*i));
    const blocked=kit.enemy(60,0,{blocked:true});
    kit.cast(2);
    const count=evolved?5:3;
    assert.deepEqual([...g.roster.vanna.stitches.keys()],path.slice(0,count));
    assert.ok(path.slice(0,count).every(e=>e.hp===974));
    assert.equal(blocked.hp,1000);
    kit.step(4.01);
    assert.equal(g.roster.vanna.stitches.size,0);
  }
});

test('Vanna preserves Long Thread on familiar strikes',()=>{
  const kit=setup('vanna');
  for(const evolved of [true,false]){
    const g=kit.start();g.evo[3]=evolved;
    const far=kit.enemy(180);
    kit.cast(3);kit.step(.1);
    assert.equal(far.hp,evolved?955:1000);
  }
});

test('Vanna R leaves surviving captives stitched for four seconds after the loom expires',()=>{
  const kit=setup('vanna');
  for(const evolved of [true,false]){
    const g=kit.start();g.evo[4]=evolved;
    const foe=kit.enemy(200),late=kit.enemy(255,100),fatal=kit.enemy(10,0,{hp:10}),outside=kit.enemy(300);
    kit.cast(4);kit.step(3);late.x=240;kit.step(.95);
    assert.ok(isLoomBound(g,foe)&&isLoomBound(g,late));
    assert.equal(g.roster.vanna.stitches.size,0);
    kit.step(.09);
    assert.equal(isLoomBound(g,foe),false);
    assert.deepEqual([...g.roster.vanna.stitches.keys()],evolved?[foe,late]:[]);
    assert.ok(fatal.dead);assert.equal(outside.hp,1000);
    kit.step(4.1);
    assert.equal(g.roster.vanna.stitches.size,0);
  }
});

test('pending evolution effects are cleared on a fresh run or arena change',()=>{
  const asha=setup('asha');
  asha.g.evo[4]=true;asha.cast(4);asha.step(4.9);
  asha.start();
  const untouched=asha.enemy(100);
  asha.step(5.1);
  assert.equal(untouched.hp,1000);
  assert.equal(asha.g.roster.asha.tickets.length,0);

  const mira=setup('mira');
  mira.g.evo[3]=true;mira.cast(3);
  const bystander=mira.enemy(55);
  mira.hurt(20);mira.g.raid={};
  mira.step(.1);
  assert.equal(bystander.hp,1000);
  assert.equal(mira.g.roster.mira.portions,0);

  const dani=setup('dani');
  dani.g.evo[4]=true;dani.cast(4);dani.step(.83);
  dani.start();dani.step(3.1);
  assert.equal(dani.g.projs.length,0);

  const vanna=setup('vanna');
  vanna.g.evo[4]=true;
  const captive=vanna.enemy(100);
  vanna.cast(4);vanna.step(3.9);
  vanna.g.raid={};vanna.step(.2);
  assert.equal(isLoomBound(vanna.g,captive),false);
  assert.equal(vanna.g.roster.vanna.stitches.size,0);
});
