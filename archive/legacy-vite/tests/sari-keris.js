export async function checkSariKeris(w) {
  const rt=w.__asean,scene=rt.scene;
  const checks=[];
  const check=(condition,label)=>{
    if(!condition)throw Error(label);
    checks.push(label);
  };
  const tick=(count=1)=>{for(let i=0;i<count;i++)scene.update(0,20)};
  const start=async(id='sari')=>{
    await scene.prepareHero(id);
    rt.newGame(id,0,false,{seed:2701,upgrades:{}});
    w.document.getElementById('menu').hidden=true;
    const g=rt.G;
    g.auto=g.autoAim=false;
    g.spawnT=g.durianT=g.cds[0]=999;
    g.noElements=true;
    g.st.crit=0;
    return g;
  };
  const foe=(dx,dy=0,type='toyol')=>Object.assign(rt.makeGhost(type,rt.G.p.x+dx,rt.G.p.y+dy),
    {hp:500,maxHp:500,spd:0,dmg:0,stun:999});
  let g=await start();
  const keris=g.keris;
  check(keris?.phase==='idle'&&g.hero.skills.length===5,'Sari starts with one idle companion and five skills');
  rt.tryCast(3);
  check(!keris.mark&&!g.identity.charge,'A missed Sash Reversal sets neither a mark nor Momentum');
  const closer=foe(0,-58),snagged=foe(94);
  rt.tryCast(3);
  check(g.identity.charge===1&&keris.mark===snagged,'Sash Reversal marks the ghost it successfully snagged');
  tick(5);
  check(keris.phase==='strike'&&keris.target===snagged,'Keris darts toward the snagged ghost ahead of a closer one');
  rt.togglePause();
  const paused=JSON.stringify([keris.x,keris.y,keris.elapsed]);
  tick(14);
  check(JSON.stringify([keris.x,keris.y,keris.elapsed])===paused,'Pause freezes a strike in flight');
  rt.togglePause();
  const snaggedHp=snagged.hp;
  tick(15);
  check(snagged.hp===snaggedHp-8&&closer.hp===500&&g.identity.charge===1&&g.ult===0,
    'The companion hits once and leaves Momentum and ultimate charge alone');
  check(keris.phase==='return'&&!keris.mark,'The strike consumes the mark and the blade starts returning');
  tick(14);
  check(keris.phase==='idle'&&Math.hypot(keris.x-g.p.x,keris.y-g.p.y)<66,'Keris returns to Sari’s shoulder');
  g.cds[1]=0;
  rt.tryCast(1);
  check(g.identity.charge===0,'Crescent Reap still spends Sash Momentum');
  rt.tryCast(2);
  check(g.p.dash&&g.sea.images.length>0&&g.keris===keris,'Tiger Afterstep still dashes and places echoes');
  g.ult=g.hero.ultNeed;
  rt.tryCast(4);
  check(g.sea.kerisFlight?.blades.length===5&&g.ult===0&&g.keris===keris,
    'Keris Tempest launches five separate blades and consumes its own charge');

  const castR=()=>{g.ult=g.hero.ultNeed;rt.tryCast(4)};
  const advance=(until,limit=400)=>{
    for(let i=0;i<limit&&!until();i++)tick();
  };
  const farGroup=()=>[foe(-820,-260),foe(910,380),foe(-840,480),foe(770,-500)]
    .map(e=>Object.assign(e,{routeGuard:true}));
  g=await start();
  const group=farGroup();
  castR();
  const flight=g.sea.kerisFlight;
  check(group.every(e=>e.hp===500),'Launching alone deals no damage');
  advance(()=>flight.blades.every(b=>b.phase!=='launch'));
  check(new Set(flight.blades.map(b=>b.target)).size===group.length,
    'Outbound blades distribute among distant targets in different directions');
  const lead=flight.blades[0];
  const lostTarget=lead.target;
  lostTarget.dead=true;
  advance(()=>lead.target&&lead.target!==lostTarget,12);
  check(lead.target&&lead.target!==lostTarget&&!lead.target.dead,'Flight reacquires after losing a target in transit');
  g.ult=g.hero.ultNeed;
  rt.tryCast(4);
  check(g.sea.kerisFlight===flight&&g.ult===g.hero.ultNeed,'An active flight blocks recasting without consuming charge');
  rt.togglePause();
  const position=[lead.x,lead.y,lead.height,flight.age].join();
  tick(14);
  check([lead.x,lead.y,lead.height,flight.age].join()===position,'Pause freezes altitude, position and lifetime');
  rt.togglePause();
  advance(()=>group.filter(e=>!e.dead).every(e=>e.hp<500));
  check(group.filter(e=>!e.dead).every(e=>e.hp<500),'Distant targets take damage after the blades cross the map');
  advance(()=>!g.sea.kerisFlight,500);
  check(!g.sea.kerisFlight&&g.ult===g.hero.ultNeed,'Flight expires and preserves charge earned while active');

  g=await start();
  Object.assign(g.p,g.world.safePoint(-4050,-4050,g.p.r));
  const acrossMap=foe(0);
  Object.assign(acrossMap,g.world.safePoint(4050,4050,acrossMap.r),{routeGuard:true});
  check(Math.hypot(g.p.x-acrossMap.x,g.p.y-acrossMap.y)>10000,'Map-scale fixture spans opposite districts');
  castR();
  advance(()=>acrossMap.hp<500,320);
  check(acrossMap.hp<500,'A flight can reach a ghost at the opposite corner of the active map');

  g=await start();
  castR();
  advance(()=>g.sea.kerisFlight.blades.every(b=>b.phase==='hover'));
  check(g.sea.kerisFlight.blades.every(b=>b.phase==='hover'&&b.height>40&&!b.target),
    'An empty battlefield keeps the flight hovering');
  const newcomer=foe(435,-330);
  newcomer.hp=1;
  advance(()=>newcomer.dead);
  check(newcomer.dead&&g.ult===1,'A late spawn is acquired and its kill restores normal ultimate charge');

  g=await start();
  g.auto=true;g.autoMode=3;g.ult=g.hero.ultNeed;
  tick(8);
  check(!g.sea.kerisFlight&&g.ult===g.hero.ultNeed,'AUTO holds charge on an empty battlefield');
  farGroup();
  advance(()=>g.sea.kerisFlight,20);
  check(g.sea.kerisFlight&&g.ult===0,'AUTO launches for a distant crowd');

  g=await start();
  g.ranks[4]=5;
  const moving=Object.assign(foe(-290,450),{boss:true,hp:3000,maxHp:3000});
  g.auto=true;g.autoMode=3;g.ult=g.hero.ultNeed;
  advance(()=>g.sea.kerisFlight,15);
  check(g.sea.kerisFlight?.blades.length===7,'AUTO hunts a lone boss and rank five launches seven blades');
  let impact;
  for(let n=0;n<190&&!impact;n++){
    moving.x+=3;
    tick();
    impact=g.fx.find(f=>f.kind==='sari-keris-impact');
  }
  check(impact&&Math.hypot(impact.x-moving.x,impact.y-moving.y)<moving.r+10&&moving.hp<3000,
    'A dive hits the moving boss at contact and places its impact there');
  advance(()=>!g.sea.kerisFlight,500);
  const maxBossDamage=g.hero.skills[4].baseDamage*2*.45*6;
  check(3000-moving.hp>maxBossDamage/2&&3000-moving.hp<=maxBossDamage+.001,
    'The flight deals meaningful, capped damage to a lone boss');

  g=await start();
  castR();
  rt.raid.force('xp');
  rt.raid.enter();
  check(g.raid&&!g.sea.kerisFlight&&g.ult===0,'Raid entry clears the world flight without refunding it');
  castR();
  check(g.sea.kerisFlight,'Sari can launch a new flight in the raid arena');
  rt.kill(g.raidBoss);
  check(g.raid.won&&!g.sea.kerisFlight,'Raid victory ends the flight immediately');
  g=await start();
  castR();
  const oldRun=g;
  g=await start('lan');
  check(!oldRun.sea.kerisFlight&&!g.sea.kerisFlight,'Switching heroes destroys the prior flight');

  g=await start();
  const boss=Object.assign(foe(88),{boss:true});
  tick(13);
  check(boss.hp===496,'The companion hits a boss for half base damage');
  tick(52);
  check(boss.hp===496,'The companion waits at least 1.4 seconds between attack starts');
  tick(21);
  check(boss.hp===492,'The companion can strike again after recovering');

  g=await start();
  foe(250);
  g.cds[0]=0;
  tick(4);
  check(g.keris.phase==='idle'&&g.projs.some(p=>p.kind==='kris'&&!p.back),'Keris Cut still throws a separate blade beyond companion reach');
  tick(24);
  check(g.projs.some(p=>p.kind==='kris'&&p.back)&&g.keris.phase==='idle','Keris Cut still returns independently');

  g=await start();
  const wall=g.world.blockers.find(b=>b.id==='house-c');
  Object.assign(g.p,{x:wall.x-18,y:wall.y+50});
  const blocked=foe(78,-67),visible=foe(-78,0);
  check(Math.hypot(blocked.x-g.p.x,blocked.y-g.p.y)<112&&!g.world.clearLine(g.p,blocked,0),
    'The terrain fixture puts the blocked ghost within reach');
  tick(13);
  check(blocked.hp===500&&visible.hp===492,'Nearby terrain blocks targeting and the keris chooses a visible foe');

  g=await start();
  Object.assign(g.p,{x:wall.x-18,y:wall.y+50});
  const movesBehindWall=foe(-74);
  tick(3);
  Object.assign(movesBehindWall,{x:g.p.x+78,y:g.p.y-67});
  tick(23);
  check(movesBehindWall.hp===500&&g.keris.phase==='idle','A ghost moving behind terrain cancels an outbound strike');

  g=await start();
  const defeated=foe(90);
  defeated.hp=1;
  g.st.crit=1;
  tick(13);
  check(defeated.dead&&g.kills===1&&g.ult===0&&g.identity.charge===0,
    'Companion kills count without filling either charge meter');

  g=await start();
  const sturdy=foe(90);
  g.st.crit=1;
  tick(13);
  check(sturdy.hp===492,'The companion does not trigger critical hits');

  g=await start();
  const thorned=foe(95,0,'kulitDurian');
  const health=g.p.hp;
  tick(13);
  check(thorned.hp===492&&g.p.hp===health&&!thorned.nightReady,'The companion does not trigger enemy thorns');

  g=await start();
  const late=foe(118);
  rt.tryCast(3);
  check(g.keris.mark===late,'Sash can mark a ghost outside companion reach');
  tick(110);
  check(!g.keris.mark&&g.keris.phase==='idle','Unused sash priority expires after two seconds');

  g=await start();
  const lost=foe(95),fallback=foe(0,105);
  rt.tryCast(3);
  lost.dead=true;
  tick(18);
  check(fallback.hp===492,'An invalid sash mark falls back to a visible nearby foe');

  g=await start();
  const leaves=foe(90);
  tick(4);
  leaves.x+=150;
  tick(22);
  check(leaves.hp===500&&g.keris.phase==='idle','The strike aborts when its target leaves reach');
  const atHome=foe(90);
  rt.tryCast(3);
  const beforeRaid=g.keris;
  check(beforeRaid.mark===atHome,'Sash marks a world target before the transition');
  rt.raid.force('xp');
  rt.raid.enter();
  check(g.raid&&g.keris===beforeRaid&&!beforeRaid.mark&&!beforeRaid.target&&
    Math.hypot(beforeRaid.x-g.p.x,beforeRaid.y-g.p.y)<66,'Entering the rift moves the same keris and clears its target');
  rt.kill(g.raidBoss);
  for(let i=0;g.raid&&i<400;i++){
    tick();
    if(g.choosing)w.document.getElementById('up0').click();
  }
  check(!g.raid&&g.keris===beforeRaid&&!beforeRaid.target&&
    Math.hypot(beforeRaid.x-g.p.x,beforeRaid.y-g.p.y)<66,'Leaving the rift brings back the same keris at Sari’s shoulder');
  g=await start();
  check(g.keris!==beforeRaid&&!g.keris.mark&&!g.keris.target,'Retry creates fresh companion state');
  g=await start('lan');
  check(!g.keris,'Other heroes have no keris companion');
  rt.toMenu();
  return checks;
}
