import {QUEST_BEATS,RESIDENTS} from '../content/quest-voices.js';
import {BUNIAN_WAYFARER} from '../content/folklore-monsters.js';
import {seededRandom} from './run-random.js';

export function createResidents(g){
  const random=seededRandom(g.setup.seed^0x74c10ca1);
  const people=[...RESIDENTS[g.stage.id]];
  const sites=g.world.landmarks;
  const stops=[sites[0],sites[1+Math.floor(random()*(sites.length-1))]];
  return stops.map(site=>{
    const [name,row,line]=people.splice(Math.floor(random()*people.length),1)[0];
    const angle=random()*Math.PI*2;
    return {...g.world.safePoint(site.x+240*Math.cos(angle),site.y+240*Math.sin(angle),32),name,row,line};
  });
}

export function installConversations($,canvas){
  const box=$('npcDialogue'),talk=$('npcTalk'),name=$('npcName'),speech=$('npcLine'),next=$('npcNext');
  const touch=matchMedia('(pointer: coarse)');
  let current=null,page=0;
  function close(g){
    if(!current)return;
    if(box.contains(document.activeElement))canvas.focus({preventScroll:true});
    current.actor.talking=false;
    current=null;box.hidden=true;
    if(g)g.speaker=null;
  }
  function show(){
    name.textContent=current.name;
    talk.hidden=!current.prompt;
    name.hidden=speech.hidden=next.hidden=current.prompt;
    if(!current.prompt){
      speech.textContent=current.lines[page];
      next.textContent=page+1===current.lines.length?'Farewell':'Next ▸';
      current.actor.greeted=true;
    }
    current.actor.talking=!current.prompt;
    box.hidden=false;
  }
  talk.onclick=()=>{
    if(!current?.prompt||box.hidden)return;
    current.prompt=false;show();next.focus({preventScroll:true});
  };
  next.onclick=()=>{
    if(!current||next.hidden||box.hidden)return;
    if(++page<current.lines.length){show();return;}
    current.actor.talking=false;current.run.speaker=null;box.hidden=true;
    canvas.focus({preventScroll:true});
  };
  function update(g){
    if(g.practice||g.raid||g.over||g.won||g.paused||g.choosing||g.lootModal){close(g);return;}
    let actor=null,voice=null,phase='',line=null,nearest=160;
    function consider(point,person,state,spokenLine){
      const distance=Math.hypot(point.x-g.p.x,point.y-g.p.y);
      if(distance>=nearest)return;
      nearest=distance;actor=point;voice=person;phase=state;line=spokenLine;
    }
    if(g.bunian&&!touch.matches)consider(g.bunian,BUNIAN_WAYFARER,'wayfarer');
    for(const event of Object.values(g.encounters)){
      if(!event.discovered||!['available','active'].includes(event.status))continue;
      const beat=event.stepIndex??event.track??(event.wave-1);
      const spoken=event.status==='active'&&(QUEST_BEATS[event.id]?.[beat]??event.voice.reply);
      consider(event.companion??event.caller??event,event.voice,event.status,spoken);
    }
    if(!actor||!touch.matches){
      if(g.bunian&&touch.matches)consider(g.bunian,BUNIAN_WAYFARER,'wayfarer');
      for(const resident of g.residents)consider(resident,resident,'resident');
    }
    if(!actor){close(g);return;}
    if(current?.actor===actor&&current.phase===phase&&current.line===line)return;
    close(g);
    const lines=voice.lines??(phase==='resident'?[voice.line]:phase==='active'?[line]:[voice.offer,voice.reply]);
    const prompt=touch.matches&&(phase==='resident'||phase==='wayfarer');
    current={actor,run:g,name:voice.name,phase,line,lines,prompt};
    talk.setAttribute('aria-label','Talk to '+voice.name);
    g.speaker=actor;
    page=0;show();
  }
  return {update,close};
}
