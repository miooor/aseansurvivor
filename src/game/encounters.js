import {questPropFrames} from '../content/quest-art.js';
import {stageDestinations} from '../content/encounters.js';
import {REGIONAL_QUESTS} from '../content/regional-quests.js';
import {questRoutes,reachesQuestPoint} from './quest-routes.js';

export function installEncounters(api,equipment,stations){
  const {$,HOOKS}=api;
  const active=()=>Object.values(api.G?.encounters||{}).find(e=>e.status==='active');
  const remaining=e=>api.G.enemies.filter(n=>n.encounter===e.id&&!n.dead).length;
  function remove(event){
    const id=event.id,g=api.G,stash=g.raid?.stash;
    delete event.companion;delete event.guidance;delete event.destination;delete event.target;
    for(const key of ['enemies','projs','eprojs','zones','fx']){
      g[key]=g[key].filter(e=>e.encounter!==id);
      if(stash)stash[key]=stash[key].filter(e=>e.encounter!==id);
    }
  }
  function spawn(event,type,x,y,elite){
    const enemy=api.makeGhost(type,x,y);
    if(event)enemy.encounter=event.id;
    if(elite){
      enemy.elite=elite;enemy.scale=1.35;enemy.r*=enemy.scale;
      Object.assign(enemy,api.safePoint(enemy.x,enemy.y,enemy.r));
      enemy.hp*=3;enemy.maxHp*=3;enemy.dmg*=1.25;enemy.vulnerable=0;
    }
    return enemy;
  }
  function abandon(event=active()){
    if(!event||event.status!=='active')return;
    event.status='abandoned';remove(event);api.banner(event.name+' abandoned. No reward.',3);sync();
  }
  function complete(event){
    const g=api.G;if(!event||event.status!=='active'||g.over||g.won)return;
    event.status='completed';remove(event);equipment.grant(event.id,event.slot);
    api.banner(event.name+' completed · choose your '+event.slot,3);sync();
  }
  const routes=questRoutes(api,spawn,complete,stations);
  const behaviors=Object.fromEntries(Object.values(REGIONAL_QUESTS).map(d=>[d.id,routes]));
  behaviors.rescue={
    start(event){for(let i=0;i<6;i++){const a=i*Math.PI/3;spawn(event,i?'pocong':'stalker',event.x+Math.cos(a)*180,event.y+Math.sin(a)*180,i?null:'Armoured');}},
    meter:event=>event.companion?routes.meter(event):[6-remaining(event),6],
    progress:event=>event.companion?routes.progress(event):remaining(event)?`${remaining(event)} captors remaining`:'Captors defeated · return to the traveller',
    update(event,dt){
      if(event.companion)routes.update(event,dt);
      else if(!remaining(event)&&reachesQuestPoint(api.G,event))routes.start(event);
    }
  };
  const blocked=g=>g.paused||g.choosing||!!g.lootModal||g.over||g.won||!!g.raid;
  function sync(){
    const g=api.G,event=active();
    if(g)for(const e of Object.values(g.encounters))if(g.exploration.visited.includes(e.landmark))e.discovered=true;
    const prompt=$('encounterPrompt');
    prompt.hidden=!event||g.over||g.won||!!g.raid;if(prompt.hidden)return;
    const behavior=behaviors[event.id];
    if(prompt.dataset.view!==event.id){
      prompt.dataset.view=event.id;
      const frame=questPropFrames[event.id]??11;
      $('eventArt').style.backgroundPosition=(frame%4*100/3)+'% '+(Math.floor(frame/4)*50)+'%';
      $('eventName').textContent=event.name;
      $('eventBrief').textContent=event.description;
    }
    const progress=$('eventProgress'),message=behavior.progress(event);
    if(progress.textContent!==message)progress.textContent=message;
    const meter=$('eventMeter');
    const [value,max]=behavior.meter(event);
    meter.max=max;meter.value=value;
    $('eventAbandon').disabled=blocked(g);
  }
  HOOKS.dmgMul.push(e=>e.elite==='Armoured'&&!(e.vulnerable>0)?.7:1);
  HOOKS.newGame.push(g=>{
    g.encounters={};
    if(g.practice)return;
    for(const d of stageDestinations(g.stage.id)){
      const site=d.x===undefined?g.world.landmarks.find(place=>place.id===d.landmark):d;
      const point=api.safePoint(site.x,site.y,40);
      const event={...d,...point,status:'available',discovered:false};
      if(d.steps){
        event.guidance={...point,verb:'Visit',label:d.name};
        event.description+=' Reward: choose one '+d.slot+'.';
      }
      g.encounters[d.id]=event;
    }
  });
  HOOKS.cleanup.push(()=>{if(api.G)for(const event of Object.values(api.G.encounters)){if(event.status==='active')event.status='abandoned';remove(event)}$('encounterPrompt').hidden=true;});
  HOOKS.update.push(dt=>{
    const g=api.G;if(blocked(g))return;
    const event=active();
    if(event){behaviors[event.id].update?.(event,dt);return;}
    const near=Object.values(g.encounters).find(e=>e.status==='available'&&reachesQuestPoint(g,e));
    if(!near)return;
    $('eventDetails').open=false;near.status='active';near.discovered=true;
    behaviors[near.id].start(near);
    api.banner(near.name,2.5);
  });
  $('eventAbandon').onclick=()=>{if(api.G&&!blocked(api.G))abandon()};
  return {active,sync,spawn,complete,abandon,register(id,behavior){behaviors[id]=behavior;}};
}
