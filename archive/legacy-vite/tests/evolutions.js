// Compare the same cast before and after a real blessing claim.
import {EVOS,PASSIVES} from '../src/content/core.js';
import {keoNadiLiaEvolutionCases} from './keo-nadi-lia-evolutions.js';

const cases={
  ustaz:['Sheltering Orbit',({foe,cast,step})=>{
    const target=foe(82);
    cast(2);
    step();
    return target.slowT>0;
  }],
  rempit:['Banked Cinders',({g,cast,step})=>{
    cast(2);
    step(4);
    return g.zones.some(z=>z.kind==='fire'&&z.r===g.technique.radius*1.5&&z.max===g.technique.life+1);
  }],
  nok:['Return to Guard',({g,foe,cast})=>{
    foe(50);
    g.cds[1]=5;
    cast(2);
    return g.cds[1]===3;
  }],
  lan:['River Chorus',({foe,cast,step})=>{
    const target=foe(40);
    cast(2);
    step(18);
    return target.slowT>0;
  }],
  sari:['Echo Crescent',({g,cast})=>{
    const echo={x:g.p.x+30,y:g.p.y,t:.5,r:70,dmg:40};
    g.sea.images.push(echo);
    cast(1);
    return echo.t===0&&echo.dmg===60;
  }],
  asha:['Queue Jumper',({g,foe,cast})=>{
    foe(220);
    foe(240);
    cast(1);
    const list=g.roster.asha.tickets;
    return list.length===2&&list[0].served&&!list[1].served;
  }],
  mira:['One More Bowl',({foe,cast})=>{
    foe(200);
    const outer=foe(0,162);
    cast(1);
    cast(2);
    return outer.hp<outer.maxHp;
  }],
  dani:['Lasting Gold',({g,cast})=>{
    cast(2);return g.roster.dani.dust.until===g.t+9;
  }],
  vanna:['Long Thread',({foe,cast,step})=>{
    const outer=foe(0,185);cast(3);step(2);return outer.hp<outer.maxHp;
  }],
  keo:['Five-Reed Chord',({g,cast})=>{
    cast(1);
    g.t+=1.75;
    cast(2);
    return g.projs.filter(q=>q.hitOptions?.slot===2).length===5;
  }],
  nadi:['Unbroken Stillness',({g,cast})=>{
    cast(3);
    return g.roster.nadi.guard.until===g.t+3;
  }],
  lia:['Long Shadow',({g,cast})=>{
    const {x,y}=g.p;cast(2);
    return Math.abs(Math.hypot(g.p.x-x,g.p.y-y)-280)<.01;
  }]
};

const additionalCases = {
  ustaz: [
    ['Nur Purnama', ({g, foe, basic}) => {
      foe(300);
      const volley = () => {
        g.projs.length = 0;
        basic();
        return g.projs.length;
      };
      const normal = volley();
      return normal === 3 && volley() === normal && volley() === normal + 8;
    }],
    ['Fajar Penuh', ({foe, cast}) => {
      const rear = foe(-120, 0);
      // Check both damage and burn at exactly 180 degrees.
      cast(1);
      return rear.hp < rear.maxHp && rear.burnT === 2;
    }],
    ['Ember Relief', ({g, foe, cast}) => {
      const burning = [foe(194), foe(214, 24)];
      const outside = foe(265);
      for (const ember of burning) ember.burnT = 2;
      g.p.hp -= 20;
      const before = g.p.hp;
      cast(3);
      if (g.p.hp - before !== 8) throw new Error('Seruan did not heal for both burning ghosts');
      const splash = outside.maxHp - outside.hp;
      if (splash > 0 && Math.abs(splash - 19.5 * g.st.dmg) > .001)
        throw new Error('Ember Relief hit the same ghost twice');
      return splash > 0;
    }],
    ['Lantern Vigil', ({g, foe, cast, step}) => {
      const outside = foe(270);
      const start = g.p.x;
      cast(4);
      g.p.x = start - 240;
      step(36);
      if (outside.hp < outside.maxHp) throw new Error('Lantern Vigil pulsed while Fadli was outside');
      g.p.x = start;
      step(36);
      return outside.hp < outside.maxHp && outside.slowT > 0;
    }]
  ],
  rempit: [
    ['Spanar Berapi', ({foe, basic, step}) => {
      const target = foe(70);
      basic();
      step(5);
      return target.burnT > 0;
    }],
    ['Wheelie Kilat', ({g, cast, step}) => {
      cast(1);
      step();
      return g.zones.some(zone => zone.kind === 'fire') && g.p.dash.t > .22;
    }],
    ['Backfire', ({g, foe, cast, step}) => {
      cast(2);
      step(3);
      const patch = g.zones.find(zone => zone.kind === 'fire');
      g.p.x = patch.x + 245;
      const fringe = foe(-290);
      cast(3);
      return fringe.hp < fringe.maxHp && fringe.fear > 0;
    }],
    ['Slipstream Slam', ({foe, cast, step}) => {
      foe(20);
      const flank = foe(20, 82);
      cast(4);
      step(1);
      return flank.hp < flank.maxHp && flank.kvy > 0;
    }]
  ],
  nok: [
    ['Mae Mai Khao', ({foe, basic}) => {
      const target = foe(50);
      basic(); basic(); basic();
      return target.stun > 0;
    }],
    ['Ember Flying Knee Phayu', ({foe, cast, step}) => {
      const target = foe(510);
      cast(1);
      step(23);
      return target.hp < target.maxHp;
    }],
    ['Cyclone Follow-Through', ({rt,g,foe,cast,step}) => {
      foe(195);
      g.cds[2]=7;
      cast(3);step(6);rt.tryCast(3);step(6);rt.tryCast(3);step(15);
      return g.cds[2]===0;
    }],
    ['Twin Skyfall', ({foe, cast, step}) => {
      const rear = foe(-100);
      const landing = foe(230);
      cast(4);
      if (rear.hp < rear.maxHp && rear.stun <= 0) throw new Error('Twin Skyfall takeoff did not stun');
      step(17);
      return rear.hp < rear.maxHp && landing.hp < landing.maxHp;
    }]
  ],
  lan: [
    ['Phoenix Puppet', ({foe, basic, step}) => {
      foe(110);
      const flank = foe(191, 92);
      basic();
      step(20);
      return flank.hp < flank.maxHp;
    }],
    ['Golden Dragon', ({foe, cast, step}) => {
      const target = foe(105);
      cast(1);
      step(42);
      return target.maxHp - target.hp > 72;
    }],
    ['Undertow', ({foe, cast}) => {
      const soaked = foe(120);
      const dry = foe(120, 90);
      soaked.slowT = 1.5;
      cast(3);
      if (dry.kvx <= 0) throw new Error('Undertow drew in a dry ghost');
      return soaked.kvx < 0;
    }],
    ['Troupe Encore', ({foe, cast, step}) => {
      foe(145);
      cast(2);
      cast(4);
      step(4);
      const flank = foe(40, 50);
      step(10);
      return flank.hp < flank.maxHp;
    }]
  ],
  sari: [
    ['Kris Pusaka', ({g, foe, basic}) => {
      foe(195);
      basic();
      return g.projs.filter(shot => shot.kind === 'kris').length === 4;
    }],
    ['Raungan Harimau', ({g, foe, cast, step}) => {
      cast(2);
      step(2);
      const echo = g.sea.images[0];
      const flank = foe(echo.x - g.p.x, echo.y - g.p.y - 100);
      step(19);
      return flank.fear > 0;
    }],
    ['Sash Wake', ({foe, cast}) => {
      foe(85);
      const flank = foe(18, 135);
      cast(3);
      return flank.hp < flank.maxHp && flank.kvy > 0;
    }],
    ['Tempest Echo', ({g, foe, cast, step}) => {
      const target=foe(108);
      cast(4);
      for(let n=0;n<55&&!g.fx.some(f=>f.kind==='sari-keris-impact');n++)step();
      const echo=g.sea.images.find(e=>e.slot===4);
      if(!echo||Math.hypot(echo.x-target.x,echo.y-target.y)>target.r+8)return false;
      cast(1);
      return echo.t===0;
    }]
  ]
};

export async function checkEvolutions(w,check){
  const rt=w.__asean,doc=w.document;
  const startingHero=doc.querySelector('#heroSkills').dataset.hero;
  const abilities=doc.querySelector('#survivorAbilities'),abilitiesWereOpen=abilities.open;
  const roster=Object.keys(cases).sort().join();
  check('Evolution registry and combat cases cover every playable hero',
    Object.keys(EVOS).sort().join()===roster&&[...doc.querySelectorAll('[id^="hero-"]')].map(el=>el.id.slice(5)).sort().join()===roster);
  for(const [id,firstCase] of Object.entries(cases)){
    await rt.scene.prepareHero(id);
    const recipes=EVOS[id];
    const heroCases=new Map([firstCase,...(additionalCases[id]??[]),...(keoNadiLiaEvolutionCases[id]??[])]);
    check(id+' has one unique recipe for Basic, Q, E, F and R',
      recipes.map(ev=>ev.i).sort((a,b)=>a-b).join()==='0,1,2,3,4'&&
      new Set(recipes.map(ev=>ev.name)).size===recipes.length&&
      recipes.every(ev=>PASSIVES.some(p=>p.id===ev.item))&&
      [...heroCases.keys()].every(name=>recipes.some(ev=>ev.name===name)));
    rt.toMenu();
    doc.querySelector('#hero-'+id).click();
    abilities.open=true;
    const skills=[...doc.querySelector('#heroSkills').children];
    const detail=doc.querySelector('#menuSkillEvolution');
    for(const recipe of recipes){
      skills[recipe.i].click();
      const passive=PASSIVES.find(p=>p.id===recipe.item);
      check(recipe.name+' is discoverable on its survivor ability',
        detail.getClientRects().length&&detail.textContent.includes('Rank 5 + '+passive.name)&&detail.textContent.includes(recipe.name));
    }
    for (const recipe of recipes) {
      const {name}=recipe,exercise=heroCases.get(name);
      for(const evolved of [false,true]){
        if(!exercise&&!evolved)continue;
        rt.newGame(id,0,false,{seed:1701,upgrades:{},autoMode:4});
        const g=rt.G;g.auto=false;g.spawnT=g.durianT=g.cds[0]=999;
        g.exploration.visited=g.world.landmarks.map(site=>site.id);
        g.ranks.fill(5);
        for(const other of recipes)if(other!==recipe)g.evo[other.i]=true;
        for(const item of PASSIVES)if(item.id!==recipe.item)g.pass[item.id]=5;
        if(evolved){
          g.pending=1;rt.openLevelUp();
          const pin=doc.querySelector('#recipePin');
          pin.value=String(recipe.i);pin.dispatchEvent(new w.Event('change'));
          check(name+' tracks its missing passive',doc.querySelector('#recipeProgress').textContent.includes('0/1'));
          const ingredient=doc.querySelector('#up0');
          check(name+' ingredient previews the unlock',ingredient.querySelector('.available')?.textContent.includes(name));
          ingredient.click();
          check(name+' still needs a claim',g.pass[recipe.item]===1&&!g.evo[recipe.i]);
          g.pending=1;rt.openLevelUp();
          const offer=doc.querySelector('#up0');
          check(name+' offered for separate claim',offer.textContent.includes(name)&&offer.textContent.includes('Claim your evolution'));
          offer.click();
          check(name+' claimed and unpinned',g.evo[recipe.i]&&g.trackedEvolution===null);
        }
        if(!exercise)continue;
        g.stop=0;g.st.crit=0;g.noElements=true;
        const directlyBehind=name==='Fajar Penuh';
        if(directlyBehind){g.autoAim=false;g.p.face=[1,0]}
        doc.querySelector('#game').dispatchEvent(new w.MouseEvent('mousemove',{clientX:w.innerWidth/2+(directlyBehind?0:200),clientY:w.innerHeight/2}));
        const foe=(x,y=0)=>{
          const e=rt.makeGhost('pocong',g.p.x+x,g.p.y+y);e.hp=e.maxHp=9999;e.spd=0;return e;
        };
        const cast=i=>{
          g.cds[i]=0;
          if(g.hero.skills[i].ult)g.ult=g.hero.ultNeed;
          rt.tryCast(i);
        };
        const step=(count=1)=>{for(let n=0;n<count;n++){g.stop=0;rt.step(32)}};
        const basic=()=>{g.cds[0]=g.stop=0;rt.step(1);g.cds[0]=999};
        check(name+(evolved?' changes the cast':' is absent before claim'),exercise({rt,g,foe,cast,step,basic})===evolved);
      }

      rt.newGame(id,0,false,{seed:1701,upgrades:{},autoMode:4});
      const g=rt.G;
      for(const other of recipes)if(other!==recipe)g.evo[other.i]=true;
      g.trackedEvolution=recipe.i;
      rt.raid.force('orb');rt.raid.enter();rt.kill(g.raidBoss);
      check(name+' drops from the raid',rt.raid.state.orb?.ev.name===name);
      for(let frame=0;frame<120&&!g.evo[recipe.i];frame++)rt.step(50);
      check(name+' fuses at rank one without ingredients',g.evo[recipe.i]&&g.trackedEvolution===null&&g.ranks[recipe.i]===1&&!g.pass[recipe.item]);
    }
    rt.newGame(id,0);
    const g=rt.G;
    check(id+' starts a fresh run with no claimed evolution or pin',
      !Object.keys(g.evo).length&&g.trackedEvolution===null&&g.ranks.every(rank=>rank===1));
    for(const item of PASSIVES)g.pass[item.id]=5;
    g.ranks.fill(4);
    g.pending=1;rt.openLevelUp();
    check(id+' needs earned rank five even when every ingredient is present',
      !doc.querySelector('#ups [data-category="Evolution"]'));
    doc.querySelector('#up0').click();
    g.ranks.fill(5);
    const tracked=recipes.at(-1);
    g.level=3;g.pending=1;rt.openLevelUp();
    const firstOffer=doc.querySelector('#ups [data-category="Evolution"]');
    const pin=doc.querySelector('#recipePin');
    pin.value=String(tracked.i);pin.dispatchEvent(new w.Event('change'));
    check(id+' can prioritize another ready recipe without replacing the current offer',
      doc.querySelector('#ups [data-category="Evolution"]')===firstOffer&&
      doc.querySelector('#recipeProgress').textContent==='Ready for the next blessing');
    doc.querySelector('#ups [data-category="Specialization"]').click();
    for(const recipe of [tracked,...recipes.filter(other=>other!==tracked)]){
      g.pending=1;rt.openLevelUp();
      const offers=doc.querySelectorAll('#ups [data-category="Evolution"]');
      check(recipe.name+' is offered in order when several recipes are ready',
        offers.length===1&&offers[0].querySelector('.up-title').textContent===recipe.name);
      offers[0].click();
    }
    check(id+' can claim every evolution in the same run',Object.keys(g.evo).length===recipes.length);
  }
  rt.toMenu();
  abilities.open=abilitiesWereOpen;
  doc.querySelector('#hero-'+startingHero).click();
}
