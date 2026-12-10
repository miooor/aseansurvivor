import {STILL_PALM_RADIUS,THOUSAND_PALMS_RADIUS} from '../../game/heroes/nadi.js';
import type {SurvivalScene} from '../SurvivalScene';
import type {Point,RunState} from '../../game/runtime.js';

interface PalmWave extends Point {ax:number;ay:number;distance:number;width:number;empowered:boolean;palms:number}
export interface BuddhaLotus extends Point {radius:number;start:number;until:number;boostUntil:number;reboundUntil:number;redirectAt:number}
export interface MonkKit {
  barrage:{beat:number;next:number}|null;
  waves:PalmWave[];
  guard:{start:number;until:number;perfectUntil:number;spent:boolean}|null;
  lotus:BuddhaLotus|null;
}

export function drawNadi(scene:SurvivalScene,g:RunState){
  const s=g.roster.nadi as MonkKit|undefined;
  if(!s)return;
  const gold=0xf6cb7d;
  const p=g.p;
  if(s.barrage)scene.circle(scene.floor,p.x,p.y,THOUSAND_PALMS_RADIUS,gold,.06,2);
  if(s.guard&&s.guard.until>g.t){
    const perfect=!s.guard.spent&&s.guard.perfectUntil>g.t;
    scene.circle(scene.floor,p.x,p.y,STILL_PALM_RADIUS,gold,perfect?.65:.4,perfect?4:3);
    scene.circle(scene.floor,p.x,p.y,STILL_PALM_RADIUS-9,gold,.22,1);
  }
  for(const f of g.fx){
    if(f.kind==='ring'&&f.hero==='nadi')scene.circle(scene.floor,f.x,f.y,f.r??STILL_PALM_RADIUS,gold,.14*f.life/f.max,3);
  }
}
