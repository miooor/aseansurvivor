// Run from the development game's console with await (await import('/tests/painted-battle.js')).checkPaintedBattle().
// Supply an in-memory sheet through the production asset loader while art is in flight.
export async function checkPaintedBattle(rt=window.__asean){
  const check=(pass,message)=>{if(!pass)throw Error(message)};
  const {scene}=rt,assets=scene.assets;
  await scene.prepareHero('mira');
  const key='hero-effects-mira',grid=document.createElement('canvas');
  grid.width=128;grid.height=160;
  const ctx=grid.getContext('2d');
  for(let i=0;i<20;i++){
    ctx.fillStyle='hsl('+i*18+' 60% 55%)';
    ctx.fillRect(i%4*32+3,Math.floor(i/4)*32+10,25,12);
  }
  const fixture=grid.toDataURL();
  await assets.load(key,fixture,4,5);
  rt.newGame('mira',0);
  const g=rt.G;
  g.paused=true;
  g.roster.mira.wave={...g.p,ax:1,ay:0,distance:100,length:340,width:120};
  const render=()=>{scene.update(0,0);scene.drawTerrain()};
  try{
    render();
    const body=scene.terrain.actors.group.children.find(o=>o.name===key);
    check(body?.visible&&body.geometry.instanceCount===1,'the battlefield submits one sprite for the live wave');
    const uv=body.geometry.getAttribute('frameRect');
    check(Math.abs(uv.getY(0))<.001&&Math.abs(uv.getW(0)-.2)<.001,'the crest crops the ultimate row');
    check(body.material.depthTest&&!body.material.depthWrite,'effect transparency respects actor depth');
    const actor=scene.terrain.actors.group.children.find(o=>o.name==='hero-motion-mira');
    check(actor&&actor.renderOrder<body.renderOrder,'actors write their depth before translucent paint');
    const pose=body.geometry.getAttribute('pose');
    check(pose.getX(0)===g.p.x+100,'the crest follows the simulation front');
    const before=uv.getX(0);
    render();
    check(before===uv.getX(0),'a paused wave keeps its frame');
    g.roster.mira.wave=null;render();
    check(!body.visible,'the wave leaves the draw list on expiry');
    let disposed=false;
    body.material.uniforms.atlas.value.addEventListener('dispose',()=>{disposed=true});
    rt.toMenu();scene.update(0,0);
    check(disposed&&!body.parent,'returning to the menu releases the effect texture and batch');

    const {heroArt}=await import('../src/content/hero-art.js');
    for(const id of Object.keys(heroArt)){
      await scene.prepareHero(id);
      const sheet='hero-effects-'+id;
      await assets.load(sheet,fixture,4,5);
      for(let slot=0;slot<5;slot++){
        rt.newGame(id,0);
        const run=rt.G;
        run.auto=false;run.cds[0]=slot===0?0:999;run.spawnT=run.durianT=999;
        const foe=rt.makeGhost('pocong',run.p.x+65,run.p.y);
        Object.assign(foe,{hp:9999,maxHp:9999,spd:0,stun:999});
        run.ult=run.hero.ultNeed;
        if(slot)rt.tryCast(slot);
        scene.update(0,24);scene.drawTerrain();
        const batch=scene.terrain.actors.group.getObjectByName(sheet);
        const rect=batch?.geometry.getAttribute('frameRect');
        const rows=batch?.visible?Array.from({length:batch.geometry.instanceCount},(_,i)=>4-Math.round(rect.getY(i)*5)):[];
        check(rows.includes(slot),id+' '+slot+' submits its illustrated row on a real cast');
      }
    }
  }finally{if(rt.G)rt.toMenu()}
}
