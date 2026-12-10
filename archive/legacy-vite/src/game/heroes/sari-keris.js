const REACH=112;
const DAMAGE=8;
const COOLDOWN=1.4;
const MARK_WINDOW=2;
const STRIKE_TIME=.18;
const RETURN_TIME=.28;

function shoulder(p,clearLine){
  for(const offset of [64,-64,32,-32]){
    const point={x:p.x+offset,y:p.y+6};
    if(clearLine(p,point,0))return point;
  }
  return {x:p.x,y:p.y};
}

export function resetSariKeris(g,clearLine){
  if(!g.keris)return;
  Object.assign(g.keris,shoulder(g.p,clearLine),{
    phase:'idle',elapsed:0,angle:0,target:null,mark:null,markUntil:0,readyAt:Math.max(g.keris.readyAt??0,g.t)
  });
}

export function markSariKeris(g,target){
  if(!g.keris||target.dead)return;
  g.keris.mark=target;
  g.keris.markUntil=g.t+MARK_WINDOW;
}

export function installSariKeris(api){
  const {HOOKS,nearest,clearLine,hit}=api;
  HOOKS.newGame.push(g=>{
    g.keris=g.hero.id==='sari'?{}:null;
    resetSariKeris(g,clearLine);
  });
  HOOKS.cleanup.push(()=>{if(api.G)resetSariKeris(api.G,clearLine)});
  HOOKS.update.push(dt=>{
    const g=api.G,k=g.keris;
    if(!k||g.over||dt<=0)return;
    if(g.won||g.raid?.won){
      resetSariKeris(g,clearLine);
      return;
    }
    const p=g.p;
    const valid=e=>e&&!e.dead&&!e.objective&&e.nightEcho!=='gasp'&&(e.type!=='body'||e.near)&&
      Math.hypot(e.x-p.x,e.y-p.y)<REACH&&clearLine(p,e,0)&&clearLine(k,e,0);
    if(k.mark&&(g.t>=k.markUntil||k.mark.dead))k.mark=null;
    if(k.phase==='idle'){
      Object.assign(k,shoulder(p,clearLine));
      if(g.t<k.readyAt)return;
      const marked=valid(k.mark)&&g.enemies.includes(k.mark)?k.mark:null;
      const target=marked??nearest(p.x,p.y,REACH,undefined,valid);
      if(!target)return;
      if(marked)k.mark=null;
      Object.assign(k,{phase:'strike',target,elapsed:0,readyAt:g.t+COOLDOWN,
        from:{x:k.x,y:k.y},angle:Math.atan2(target.y-k.y,target.x-k.x)});
      return;
    }

    k.elapsed+=dt;
    const outbound=k.phase==='strike';
    const destination=outbound?k.target:shoulder(p,clearLine);
    const progress=Math.min(1,k.elapsed/(outbound?STRIKE_TIME:RETURN_TIME));
    const eased=1-(1-progress)**2;
    const next={x:k.from.x+(destination.x-k.from.x)*eased,y:k.from.y+(destination.y-k.from.y)*eased};
    const clear=clearLine(k,next,0);
    if(outbound){
      if(clear&&valid(destination)&&g.enemies.includes(destination)){
        Object.assign(k,next);
        k.angle=Math.atan2(destination.y-k.from.y,destination.x-k.from.x);
        if(progress<1)return;
        hit(destination,destination.boss?DAMAGE/2:DAMAGE,{origin:'companion',element:'physical'});
        // A lethal strike can move the run into victory and reset the blade.
        if(k.phase!=='strike')return;
      }
      Object.assign(k,{phase:'return',target:null,elapsed:0,from:{x:k.x,y:k.y}});
    }else if(!clear||progress===1){
      Object.assign(k,destination,{phase:'idle',elapsed:0});
    }else Object.assign(k,next);
  });
}
