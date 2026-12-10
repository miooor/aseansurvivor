import {REGIONAL_QUESTS} from './regional-quests.js';

export const ENCOUNTERS={
  hunt:{name:'Thorn Hunt',landmark:'grove',x:-1800,y:1400,slot:'relic',description:'Enter the grove to face Briarback and its two guards. Dodge the thorn patches and defeat Briarback to disperse the guards. Reward: choose one relic.'},
  ward:{name:'Lantern Ward',landmark:'fields',x:-1700,y:-1350,slot:'charm',description:'Protect a 300-HP lantern through three waves of 4, 6 and 8 enemies. Final wave: Armoured Palm Stalker. Reward: choose one charm.'},
  rescue:{name:'Trapped Traveller',landmark:'market',x:2400,y:1300,slot:'weapon',description:'Defeat six captors, including an Armoured Palm Stalker. Return to the traveller, then stay with them through an ambush to the market bridge. Reward: choose one weapon.'},
  hauntedLantern:{name:'Haunted Lantern',landmark:'river',x:1930,y:-1100,slot:'belt',description:'A haunted lantern at the riverbank calls in more ghosts every few seconds. Destroy it to stop the reinforcements. Reward: choose one belt.'}
};

export function stageDestinations(stageId){
  if(stageId==='johor')return Object.entries(ENCOUNTERS).map(([id,event])=>({id,...event}));
  const quest=REGIONAL_QUESTS[stageId];
  return quest?[quest]:[];
}
