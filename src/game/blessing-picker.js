import {equipmentCastRank} from './equipment.js';
import {
  basicUpgrade, basicHitDamage, palmCounter, barrierHealing, bellReach, castCooldown, basicProjectileCount, dawnPierce, fanReach, floodRadius, exhaustDuration, flybyDuration, garudaFeathers,
  goldDustDuration, hornFear, lanternStun, orbitBeads, poiseDuration, rainInterval, rankDamage,
  spannerBounces, stanceDuration, kneeReach, troupeGuards
} from './skill-ranks.js';

export function availableEvolutions(game, recipes, choice) {
  return recipes.filter(({i,item}) => {
    const rank = game.ranks[i] + Number(choice?.type === 'skill' && choice.i === i);
    const level = (game.pass[item] || 0) + Number(choice?.type === 'pass' && choice.id === item);
    return !game.evo[i] && rank >= 5 && level >= 1;
  });
}

export function newlyAvailableEvolutions(game, recipes, choice) {
  const ready = availableEvolutions(game, recipes);
  return availableEvolutions(game, recipes, choice).filter(recipe => !ready.includes(recipe));
}

export function trackingCue(game, recipe, choice) {
  if (!recipe) return '';
  if (choice.type === 'evo' && choice.ev.i === recipe.i) return 'Claim pinned evolution';
  const needsRank = choice.type === 'skill' && choice.i === recipe.i && game.ranks[recipe.i] < 5;
  const needsItem = choice.type === 'pass' && choice.id === recipe.item && !game.pass[recipe.item];
  return needsRank || needsItem ? 'Advances pin' : '';
}

export function applyEvolution(game, recipe) {
  game.evo[recipe.i] = true;
  if (game.trackedEvolution === recipe.i) game.trackedEvolution = null;
}

const specialMetrics = {
  ustaz:{1:['Reach',fanReach],2:['Beads',orbitBeads],3:['Stun',(r,g) => lanternStun(r,g.technique),' s'],4:['Healing',barrierHealing,' HP/s']},
  rempit:{0:['Bounces',(r,g) => spannerBounces(r,g.evo[0])],2:['Trail duration',exhaustDuration,' s'],3:['Fear',hornFear,' s'],4:['Duration',flybyDuration,' s']},
  nok:{0:['Reach',bellReach],1:['Reach',(r,g) => kneeReach(r,g.technique)],3:['Duration',poiseDuration,' s']},
  lan:{2:['Base guards',troupeGuards],3:['Radius',(r,g) => floodRadius(r,g.technique)],4:['Strike interval',rank => rainInterval(rank)*1000,' ms']},
  sari:{3:['Stance',(r,g) => stanceDuration(r,g.technique),' s'],4:['Feathers',garudaFeathers]},
  dani:{2:['Duration',(r,g)=>goldDustDuration(r,g.evo[2]),' s']}
};

const COMPACT_METRIC = {'Trail duration':'Trail','Base guards':'Guards','Strike interval':'Interval','Targets per bolt':'Pierce',Cooldown:'CD',Healing:'Heal'};

export function skillRankOffer(game, slot) {
  const hero = game.hero, skill = hero.skills[slot];
  const rank = equipmentCastRank(game,slot,game.ranks[slot]);
  const metrics = [];
  let summary = '';
  function add(label, value, unit='', digits=3, compactLabel=COMPACT_METRIC[label]??label) {
    const before = Number(value(rank).toFixed(digits)), after = Number(value(rank+1).toFixed(digits));
    if (before === after) return;
    metrics.push(label+' '+before+' → '+after+unit);
    const delta = Number(Math.abs(after-before).toFixed(digits));
    summary||=compactLabel+' '+(after>before?'+':'−')+delta+(unit===' HP/s'?unit:unit.trim());
  }
  if(slot===0){
    const upgrade=basicUpgrade(hero.id,rank+1);
    if(upgrade)metrics.push(upgrade);
    const label=hero.id==='ustaz'?'Bolts':hero.id==='lan'?'Puppets':hero.id==='nadi'?'Targets':'Projectiles';
    add(label,r=>basicProjectileCount(hero.id,r,game.evo[0]));
  }
  const special = specialMetrics[hero.id]?.[slot];
  if (special) {
    const [label, value, unit] = special;
    add(label, r => value(r,game), unit);
  }
  if (hero.id === 'ustaz' && slot === 0) add('Targets per bolt',r=>dawnPierce(r)+Number(r>=2));
  const baseDamage = skill.techniqueDamage ? game.technique[skill.techniqueDamage] : skill.baseDamage;
  if (baseDamage) {
    add(skill.damageLabel || 'Base damage', r => baseDamage * rankDamage(r), '', 3, 'Dmg');
  } else if (slot === 0) {
    add('Base hit', r => basicHitDamage(hero,r,game.evo[slot]), '', 3, 'Hit');
  } else if (hero.id === 'sari' && slot === 3) {
    add('Base counter', r => palmCounter(r,game.technique), '', 3, 'Counter');
  }
  if (!skill.ult) add('Cooldown', r => castCooldown(skill,r,game.st.cd), ' s', 2);
  return {metrics,summary:summary||'Rank +1'};
}

export function skillChanges(game,slot){
  return skillRankOffer(game,slot).metrics;
}
