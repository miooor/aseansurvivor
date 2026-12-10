const PULSE_INTERVAL=7;
const REINFORCEMENT_LIMIT=4;

export function installHauntedLantern(api,encounters){
  function summon(event){
    const reinforcements=api.G.enemies.filter(e=>e.encounter===event.id&&e!==event.target&&!e.dead);
    const count=Math.min(2,REINFORCEMENT_LIMIT-reinforcements.length);
    if(count<=0)return;
    for(let i=0;i<count;i++){
      const angle=event.nextPulseAt/2+i*Math.PI;
      encounters.spawn(event,i?'pocong':'toyol',event.x+Math.cos(angle)*145,event.y+Math.sin(angle)*145);
    }
    api.ring(event.x,event.y,145,'#ff9e71',.55);
  }

  encounters.register('hauntedLantern',{
    start(event){
      const target=encounters.spawn(event,'hauntedLantern',event.x,event.y);
      target.stationary=true;
      event.target=target;
      event.guidance={x:event.x,y:event.y,verb:'Destroy',label:event.name};
      event.nextPulseAt=api.G.clock+PULSE_INTERVAL;
      summon(event);
    },
    meter:event=>[Math.max(0,event.target.hp),event.target.maxHp],
    progress:()=>'Destroy the lantern to stop the reinforcements.',
    update(event){
      if(event.target.dead){
        api.ring(event.x,event.y,100,'#ffcc8a',.6);
        encounters.complete(event);
        return;
      }
      if(api.G.clock>=event.nextPulseAt){
        event.nextPulseAt=api.G.clock+PULSE_INTERVAL;
        summon(event);
      }
    }
  });
  api.HOOKS.kill.push(enemy=>enemy.type==='hauntedLantern');
}
