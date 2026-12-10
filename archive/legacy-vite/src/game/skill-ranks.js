// Shared by casts and their rank previews.
export const rankDamage = rank => 1 + .25 * (rank - 1);
export const castCooldown = (skill, rank, modifier) => skill.cd * (1 - .07 * (rank - 1)) * modifier;
export function remainingSkillCooldown(run, slot) {
  if (slot > 0 && run.practice?.noCooldown) return 0;
  if (run.hero.id === 'sari' && (slot === 1 || slot === 2) && run.identity.charge >= run.hero.identity.max) return 0;
  return run.cds[slot];
}
export function basicProjectileCount(hero,rank,evolved=false){
  const extra=Math.floor((rank-1)/2);
  if(hero==='mira')return Number(rank>=2)+extra;
  return 1+extra+Number(hero==='lan'&&rank>=4||hero==='sari'&&evolved);
}
export const spannerBounces = (rank, evolved) => 1 + Math.floor((rank - 1) / 2) + (evolved ? 2 : 0);
export const orbitBeads = rank => 5 + rank;
export const lanternStun = (rank, technique) => (1 + .15 * (rank - 1)) * technique.stun;
export const goldDustDuration = (rank, evolved, extraDuration=0) => 5 + .5 * (rank - 1) + (evolved ? 2 : 0) + extraDuration;
export const barrierHealing = rank => 8 * rankDamage(rank);
export const exhaustDuration = rank => 5 + .5 * (rank - 1);
export const hornFear = rank => 2 + .25 * (rank - 1);
export const flybyDuration = rank => 6 + .5 * (rank - 1);
export const buddhaLotusDuration = (rank, technique) => technique.duration + .5 * (rank - 1);
export const tripleKneeReach = rank => 372 + 18 * (rank - 1);
export const troupeGuards = rank => 3 + (rank >= 3 ? 1 : 0) + (rank >= 5 ? 1 : 0);
export const rainInterval = rank => Math.max(.1, .17 - .012 * (rank - 1));
export const sariSlashReach = rank => 80 + 5 * (rank - 1);
export const sashReach = (rank, technique) => (124 + 7 * (rank - 1)) * technique.sashReach;
export const sashDamage = (rank, technique) => 28 * rankDamage(rank) * technique.sashDamage;
export const kerisFlightCount = rank => 5 + Number(rank >= 3) + Number(rank >= 5);

export const dawnPierce = rank => rank >= 4 ? 2 : 1;
export const fanReach = rank => 230 + 12 * rank;
export const bellReach = rank => 84 + 5 * rank;
export const bellWaveReach = rank => 340 + 20 * (rank - 1);
export const kneeReach = (rank, technique) => (294 + 12 * rank) * technique.reach;
export const cycloneRadius = rank => 92 + 5 * (rank - 1);
export const floodRadius = (rank, technique) => (205 + 13 * rank) * technique.radius;

export function basicHitDamage(hero, rank, evolved) {
  const base = hero.basicDamage * rankDamage(rank);
  if (evolved && hero.id === 'rempit') return base * 1.3;
  if (evolved && hero.id === 'sari') return base * 1.15;
  return base;
}

export function basicUpgrade(hero,rank){
  if(hero==='nadi')return rank===3||rank===5?'Aim one more palm at another foe':undefined;
  const boomerang=hero==='lan'||hero==='sari';
  switch(rank){
    case 2:return boomerang?'Pierce · +25% damage after the first target':'Pierce · pass through one extra target';
    case 3:return 'Chain · jump to a nearby foe for 65% damage';
    case 4:return 'Fork · split into two shards for 50% damage each';
    case 5:return boomerang?'Return · +50% damage on the way back':'Return · fly back and hit foes again';
  }
}
