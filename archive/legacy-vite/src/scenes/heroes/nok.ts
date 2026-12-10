import type {Point,RunState} from '../../game/runtime.js';
import {nokCyclonePose} from '../hero-playback';
import {isNokWave} from '../../content/skill-visuals.js';
import type {Knot,SpellRibbons} from '../SpellRibbons';

type Ink = Pick<SpellRibbons,'strip'|'glow'>;
type Shot = RunState['projs'][number];
const EMBER = 0xff7045;
const GOLD = 0xffbe69;
const WHITE = 0xffecc9;

const curve = (steps: number, point: (u: number) => Knot) =>
  Array.from({length: steps + 1}, (_, i) => point(i / steps));

function local(p: Point, angle: number, reach: number, side: number, height: number): Knot {
  const dx = Math.cos(angle), dy = Math.sin(angle);
  return [p.x + reach * dx - side * dy, p.y + reach * dy + side * dx, height];
}

function wave(ink: Ink, q: Shot) {
  const angle = Math.atan2(q.vy, q.vx), storm = q.hitOptions?.slot === 1;
  const span = q.r + 11;
  const point = (u: number, height: number) => local(q, angle, 5 - (storm ? 41 : 34) * u * u, span * u, height);
  const crescent = curve(14, u => point(2 * u - 1, 33 + 10 * Math.sin(Math.PI * u)));
  ink.strip(crescent, storm ? 13 : 9, EMBER, .92);
  ink.strip(crescent, storm ? 5 : 3.5, WHITE, .96);
  for (const side of [-1,1]) {
    const wake = curve(9, u => local(q, angle, -12 - u * (storm ? 82 : 54), side * (span * .55 - u * 6), 36 - 20 * u));
    ink.strip(wake, storm ? 6 : 4, GOLD, .78);
  }
}

function kneeCrescent(ink: Ink, q: Shot) {
  const angle = Math.atan2(q.vy, q.vx), side = q.kneeSide ?? -1;
  const finisher = q.kneeStrike === 3;
  const width = q.r * (finisher ? 1.35 : 1.12);
  // Lean the leading edge toward the striking side while keeping the stroke
  // in a single raised plane so it stays open from each facing.
  const arc = curve(20, t => {
    const u = 2 * t - 1;
    return local(q,angle,11 - 37 * u * u + side * 17 * u,u * width,51);
  });
  ink.strip(arc,finisher ? 19 : 12,EMBER,.94);
  ink.strip(arc,finisher ? 8 : 5,finisher ? GOLD : WHITE,.98);
  if (!finisher) return;
  ink.strip(arc.map(([x,y,h]) => [x,y,h + 10]),3,WHITE,.9);
  ink.glow(arc[12],26,GOLD,.72);
}

export function drawNokCombat(ink: Ink, g: RunState, reduced: boolean) {
  const {p,sea} = g;
  if (!sea) return;
  const {cyclone} = sea;
  for (const q of g.projs) {
    if (!isNokWave(q)) continue;
    if (q.kneeStrike) kneeCrescent(ink,q);
    else wave(ink,q);
  }

  if (cyclone) {
    const progress = cyclone.elapsed / cyclone.duration;
    const pose = nokCyclonePose(Math.atan2(cyclone.ay,cyclone.ax),progress,reduced);
    const radius = cyclone.radius;
    // Trace behind the kick at ankle height and keep the center clear for the sprite.
    const fade = reduced ? .46 : Math.min(1, .45 + progress * 12, (1 - progress) * 13);
    const trail = curve(24, u => local(p,pose.angle - (1 - u) * 2.45,radius * (.78 + u * .15),0,34 + pose.lift + 11 * u));
    ink.strip(trail,13,EMBER,fade);
    ink.strip(trail.slice(5),4,WHITE,fade);
    const ground = curve(24, u => local(p,pose.angle + Math.PI * u - .5,radius,0,4));
    ink.strip(ground,4,GOLD,fade * .55);
  }
}
