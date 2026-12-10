export const keoNadiLiaEvolutionCases={
  keo:[
    ['Sustained Reed',({g,foe,cast,basic})=>{
      foe(100);
      basic();
      const ordinary=g.projs.at(-1).pierce;
      cast(1);
      g.t+=1.75;
      basic();
      const onBeat=g.projs.at(-1).pierce;
      g.t+=.5;
      basic();
      return onBeat===ordinary+1&&g.projs.at(-1).pierce===ordinary;
    }],
    ['Open Chord',({g,foe,cast})=>{
      const side=foe(100,130);
      cast(1);
      if(side.hp<side.maxHp)return null;
      g.t+=1.75;
      cast(1);
      return side.hp<side.maxHp;
    }],
    ['Far Breath',({g,foe,cast,step})=>{
      const outer=foe(0,200);
      cast(1);
      g.t+=1.75;
      cast(3);
      if(outer.hp<outer.maxHp)return null;
      g.p.x+=300;
      step(17);
      return outer.hp<outer.maxHp&&!outer.stun;
    }],
    ['Countermelody',({g,foe,cast,step})=>{
      const origin=foe(-100,0);
      cast(1);
      g.t+=1.75;
      cast(4);
      cast(2);
      step(13);
      return origin.hp<origin.maxHp;
    }]
  ],
  nadi:[
    ['Remembered Path',({g,foe,cast,basic,step})=>{
      foe(160);
      basic();
      const ordinary=g.projs.at(-1).pierce;
      const guard=foe(54);
      cast(3);
      step();
      guard.dead=true;
      if(!g.identity.ready)return null;
      basic();
      return g.projs.at(-1).pierce===ordinary+1;
    }],
    ['Resounding Palms',({foe,cast,step})=>{
      const outer=foe(0,139);
      cast(1);
      step(17);
      if(outer.hp<outer.maxHp)return null;
      step(10);
      return outer.hp<outer.maxHp;
    }],
    ['Backflow',({g,foe,cast,step})=>{
      const back=foe(-210,0);
      cast(2);
      step(15);
      if(back.hp<back.maxHp)return null;
      const guard=foe(54);
      cast(3);
      step();
      guard.dead=true;
      if(!g.identity.ready)return null;
      cast(2);
      step(15);
      return back.hp<back.maxHp;
    }],
    ['Returning Lotus',({g,foe,cast,step})=>{
      cast(4);
      const target=foe(58);
      cast(3);
      step();
      const kit=g.roster.nadi,lotus=kit.lotus;
      if(!g.identity.ready||!lotus)return null;
      lotus.nextHit.set(target,g.t+1);
      cast(2);
      return !lotus.nextHit.has(target);
    }]
  ],
  lia:[
    ['Smoke Needle',({g,foe,cast,basic})=>{
      const target=foe(75);
      basic();
      const ordinary=g.projs.at(-1).pierce;
      const origin={x:g.p.x,y:g.p.y};
      cast(2);
      g.roster.lia.shadow=null;
      Object.assign(g.p,origin);
      basic();
      return g.projs.at(-1).pierce===ordinary+1&&!target.dead;
    }],
    ['Twin Crescent',({g,foe,cast})=>{
      const target=foe(60);
      cast(2);
      target.dead=true;
      const atSmoke=foe(-65,-5);
      cast(1);
      return atSmoke.hp<atSmoke.maxHp;
    }],
    ['Smoke Wheel',({foe,cast})=>{
      const target=foe(-65,25);
      cast(2);
      cast(3);
      return target.hp<target.maxHp&&target.slowT>0;
    }],
    ['Midnight Circuit',({g,foe,cast,step})=>{
      const targets=[foe(80,0),foe(160,80),foe(240,0)];
      cast(4);
      step(24);
      return targets.every(e=>e.hp<e.maxHp)&&g.dmgLog.length===8;
    }]
  ]
};
