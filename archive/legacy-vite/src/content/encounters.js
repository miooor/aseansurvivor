import {REGIONAL_QUESTS} from './regional-quests.js';

export const ENCOUNTERS={
  hunt:{name:'Thorn Hunt',landmark:'grove',x:-1800,y:1400,slot:'relic',description:'Reopen the grove road for Ayu’s brother. Follow the two tracks left by his bicycle and drive off Briarback. Reward: choose one relic.'},
  ward:{name:'Lantern Ward',landmark:'fields',x:-1700,y:-1350,slot:'charm',description:'Keep Din’s field lantern lit so the cyclists can reach the landing. Protect its 300 HP through three waves while they ride past. Reward: choose one charm.'},
  rescue:{name:'Trapped Traveller',landmark:'market',x:2400,y:1300,slot:'weapon',description:'Find Salmah at the market. Defeat her six captors, free her and escort her through the ambush to her daughter at the market bridge. Reward: choose one weapon.'}
};

export function stageDestinations(stageId){
  if(stageId==='johor')return Object.entries(ENCOUNTERS).map(([id,event])=>({id,...event}));
  const quest=REGIONAL_QUESTS[stageId];
  return quest?[quest]:[];
}
