import {THOUSAND_PALMS_DURATION} from '../game/heroes/nadi.js';

// Seconds of character choreography; effect lifetimes follow the actual skill state.
export const skillPoses={
  ustaz:[.32,.45,.65,.5,.95],
  rempit:[.32,.45,.55,.4,.85],
  nok:[.32,.45,.55,.8,.9],
  lan:[.32,.55,.7,.55,1],
  sari:[.32,.5,.45,.7,.95],
  asha:[.3,.5,.6,.5,.9],
  mira:[.32,.55,.6,.55,.95],
  dani:[.35,1.8,.36,.38,3],
  vanna:[.3,.6,.6,.55,1],
  keo:[.32,.55,.5,.6,1],
  nadi:[.30,THOUSAND_PALMS_DURATION,.42,.50,.80],
  lia:[.32,.5,.4,.6,.95]
};

export function isNokWave(q){
  return !('origin' in q&&q.origin==='item')&&(q.kind==='nur'||q.hitOptions?.slot===1||q.kneeStrike!==undefined);
}
