import type {RunState} from '../game/runtime.js';
import {HERO_STRIDE_ROWS} from '../content/hero-art.js';
import {THOUSAND_PALMS_BEAT} from '../game/heroes/nadi.js';

const OCTANT = Math.PI / 4;
const CYCLE = Math.PI * 2;
const FINISH_HOLD = .055;
// Use Nadi's front and side poses for casts. The west profile has
// right-facing guard frames, so use the consistent southwest view there.
const NADI_CAST_FACING = [0, 1, 2, 3, 3, 3, 2, 0];
export const HERO_FOOT = 180 / 192;

type RecoveryFrame = {sheet: 'motion' | 'skills'; row: number};
const motion = (row: number): RecoveryFrame => ({sheet: 'motion', row});
const skill = (row: number): RecoveryFrame => ({sheet: 'skills', row});

type Recovery = {
  recoil: RecoveryFrame;
  ready: RecoveryFrame;
  catchTime: number;
  duration: number;
  lean: number;
};

// Each pair is a follow-through and a held stance from the directional sheets.
// Moving heroes return to the current stride phase.
const RECOVERIES: Record<string, Recovery> = {
  // Fadli gathers the lantern back to his chest.
  ustaz: {recoil: skill(6), ready: skill(4), catchTime: .14, duration: .38, lean: -.035},
  // Kama tips the bike forward, then settles back over the bars.
  rempit: {recoil: skill(7), ready: motion(7), catchTime: .10, duration: .29, lean: .10},
  // Nok retracts the punch to a high, closed guard.
  nok: {recoil: motion(5), ready: motion(7), catchTime: .08, duration: .33, lean: -.075},
  // Lan lowers the puppet hands before lifting them back into position.
  lan: {recoil: skill(4), ready: motion(4), catchTime: .15, duration: .41, lean: .06},
  // Sari folds the extended blade arm in against her body.
  sari: {recoil: motion(6), ready: skill(6), catchTime: .10, duration: .36, lean: -.09},
  // Auntie Karen stacks the cashed chopes and pockets the bundle.
  asha: {recoil: skill(3), ready: skill(0), catchTime: .09, duration: .28, lean: -.045},
  // The cook settles the heavy wok against his hip.
  mira: {recoil: skill(3), ready: skill(5), catchTime: .16, duration: .46, lean: -.095},
  // The Gold Sultan steadies the melter after firing, then lowers it to carry.
  dani: {recoil: motion(6), ready: motion(7), catchTime: .16, duration: .43, lean: .04},
  // Vanna sweeps the shuttle across and gathers the ribbon.
  vanna: {recoil: skill(3), ready: skill(6), catchTime: .13, duration: .37, lean: -.08},
  // Keo raises the reeds for a breath, then lowers them to playing height.
  keo: {recoil: skill(6), ready: skill(4), catchTime: .14, duration: .42, lean: -.05},
  // Nadi draws the palm strike back into guard.
  nadi: {recoil: skill(3), ready: skill(5), catchTime: .12, duration: .39, lean: .07},
  // Lia draws her throwing hand back into guard.
  lia: {recoil: motion(6), ready: skill(2), catchTime: .08, duration: .28, lean: .10},
};

type Pose = {
  key: string;
  frame: number;
  flipX?: boolean;
  rotation: number;
  stretch: number;
  lift: number;
};
type PlaybackRun = Pick<RunState, 't' | 'identity' | 'sea'> & {
  hero: Pick<RunState['hero'], 'id'>;
  p: Pick<RunState['p'], 'face' | 'moving' | 'normalMove'>;
};

export const facingOctant = (angle: number) => (Math.round(angle / OCTANT) + 8) % 8;
const turnDifference = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
const ease = (dt: number, speed: number) => 1 - Math.exp(-dt * speed);

const KICK_EXTENDS = .09;
const KICK_RETRACTS = .90;

export function nokFlyingKneePose(angle: number, progress: number, reduced: boolean) {
  const airborne = reduced || progress >= .10;
  const lift = reduced ? 12 : 12 + 49 * Math.sin(Math.PI * progress);
  return {frame: 8 * Number(airborne) + facingOctant(angle), lift};
}

export function nokCyclonePose(angle: number, progress: number, reduced: boolean) {
  const extended = reduced || (progress >= KICK_EXTENDS && progress < KICK_RETRACTS);
  const spin = extended && !reduced ? (progress - KICK_EXTENDS) / (KICK_RETRACTS - KICK_EXTENDS) * 2 * CYCLE : 0;
  // North and south foreshorten the kick. In reduced motion hold a readable diagonal.
  const facing = facingOctant(angle + spin);
  const quietFacing = reduced && facing % 4 === 2 ? facing - 1 : facing;
  const lift = reduced ? 0 : 24 * Math.sin(Math.PI * progress);
  return {row: Number(extended), facing: quietFacing, angle: quietFacing * OCTANT, lift};
}

export function nokKneeShotPose(angle: number, strike: number, side: number, progress: number, reduced: boolean) {
  const release = reduced || (progress > .16 && progress < .76);
  let row = 2;
  if (release) row = strike === 3 ? 5 : side > 0 ? 3 : 4;
  const spring = reduced ? 0 : Math.sin(Math.PI * progress);
  return {
    row,
    facing: facingOctant(angle),
    lift: spring * (strike === 3 ? 29 : 11),
    stretch: 1 + spring * (strike === 3 ? .075 : .027)
  };
}

export function castPose(slot: number, progress: number) {
  const releaseAt = slot === 0 ? .16 : .30;
  const row = slot === 0 ? 4 + Number(progress >= releaseAt) + Number(progress >= .40) + Number(progress >= .69)
    : (slot - 1) * 2 + Number(progress >= releaseAt);
  // Wind into the strike, then settle through the release. The envelope returns
  // to neutral before the cast ends so a follow-up can start immediately.
  const effort = progress <= 0 ? 0 : progress < releaseAt ? -.45 * Math.sin(Math.PI * progress / releaseAt)
    : Math.sin(Math.PI * (progress - releaseAt) / (1 - releaseAt));
  return {row, effort};
}

export class HeroPlayback {
  private stride = 0;
  private stepWeight = 0;
  private facing = 0;
  private travelling = false;
  private rideHeading: number | null = null;
  private rideBank = 0;
  private lastRelease = 0;
  private releaseAt = Infinity;
  private finish: {key: string; frame: number; facing: number; at: number; hold: boolean} | undefined;

  sample(run: PlaybackRun, idleIndex: number | undefined, dt: number, reduced: boolean): Pose {
    const {p, identity, t, sea, hero: {id}} = run;
    const motion = 'hero-motion-' + id;
    const bike = id === 'rempit';
    const moving = !!p.moving;
    const distance = p.normalMove ? Math.hypot(p.normalMove.dx, p.normalMove.dy) : 0;
    const stepping = moving && distance > .025;
    const intended = Math.atan2(p.face[1], p.face[0]);
    const heading = stepping && (bike || id === 'lia') ? Math.atan2(p.normalMove!.dy, p.normalMove!.dx) : intended;
    // Hold the current facing within a small margin at analog stick boundaries.
    if (!moving || !this.travelling || Math.abs(turnDifference(heading - this.facing * OCTANT)) > OCTANT / 2 + .055) {
      this.facing = facingOctant(heading);
    }
    this.travelling = moving;

    if (dt > 0) {
      this.stepWeight += (Number(stepping) - this.stepWeight) * ease(dt, stepping ? 21 : 17);
      if (stepping) {
        const distancePerPose = bike ? 16 : id === 'lia' ? 10.5 : 11.5;
        this.stride = (this.stride + Math.min(distance / distancePerPose, dt * 24)) % HERO_STRIDE_ROWS.length;
      }
      if (bike) {
        const turn = stepping && this.rideHeading !== null ? turnDifference(heading - this.rideHeading) : 0;
        const bank = Math.max(-.11, Math.min(.11, turn / dt * .037));
        this.rideBank += (bank - this.rideBank) * ease(dt, 12);
        if (Math.abs(this.rideBank) < .0001) this.rideBank = 0;
        this.rideHeading = stepping ? heading : null;
      }
    }

    const walk = moving && (stepping || this.stepWeight > .12);
    const walkRow = HERO_STRIDE_ROWS[reduced ? 0 : Math.floor(this.stride)];
    let key = walk || idleIndex === undefined ? motion : 'hero-directions';
    let frame = (walk ? walkRow : idleIndex ?? 7) * 8 + this.facing;
    const step = bike ? 0 : this.stepWeight;
    const footfall = this.stride / HERO_STRIDE_ROWS.length * CYCLE;
    const breathing = bike ? 0 : .022 * (1 - Math.cos(t * 2.8)) / 2;
    const spring = (1 - Math.cos(footfall * 2)) / 2;
    let lift = step * spring * 3.4;
    let stretch = 1 + breathing * (1 - step) + step * (.021 * spring - .01);
    let rotation = bike ? this.rideBank : Math.cos(this.facing * OCTANT) * Math.sin(footfall) * step * .036;

    const {castT, castMax, castSlot, castAngle, releaseT} = identity;
    if (id === 'nok' && sea && !sea.knee && !sea.leap) {
      const {cyclone, kneeShot} = sea;
      const action = cyclone ?? kneeShot;
      if (action) {
        const angle = Math.atan2(action.ay, action.ax), progress = action.elapsed / action.duration;
        const pose = 'strike' in action
          ? nokKneeShotPose(angle, action.strike, action.side, progress, reduced)
          : {...nokCyclonePose(angle, progress, reduced), stretch: 1};
        this.finish = undefined;
        return {key: 'hero-skills-nok', frame: pose.row * 8 + pose.facing, lift: pose.lift,
          stretch: pose.stretch, rotation: 0};
      }
    }
    // Preserve most heroes' travel facing during basic fire. Nadi shows the
    // palm release even when his stride would show his back.
    const movingBasic = walk && castSlot === 0 && id !== 'nadi';
    const nokActionEnded = id === 'nok' && sea && (castSlot === 2 || castSlot === 3);
    if (castT > 0 && !movingBasic && !nokActionEnded) {
      const aim = facingOctant(castAngle);
      const facing = id === 'nadi' ? NADI_CAST_FACING[aim] : bike && walk && castSlot >= 2 ? this.facing : aim;
      const progress = 1 - castT / castMax;
      const cast = castPose(castSlot, progress);
      const spin = id === 'dani' && castSlot === 1;
      const knee = id === 'nok' && castSlot === 1;
      const palms = id === 'nadi' && castSlot === 1;
      const wheel = id === 'lia' && castSlot === 3;
      key = castSlot === 0 ? motion : 'hero-skills-' + id;
      let row = spin ? 1 : knee ? 2 : palms && !reduced ? Math.floor((castMax - castT) / (THOUSAND_PALMS_BEAT / 2)) % 2 : cast.row;
      if (id === 'nok' && castSlot === 4 && sea) row = sea.leap ? 6 : 7;
      frame = row * 8 + facing;
      lift = 0;
      stretch = 1;
      rotation = 0;
      if (!bike && !spin && !knee && !wheel) {
        stretch += .032 * cast.effort;
        rotation = -.058 * Math.cos(facing * OCTANT) * cast.effort;
      }
      this.finish = {key, frame, facing, at: t + castT, hold: !spin && !knee && !palms && !wheel};
    } else if (castT > 0) {
      this.finish = undefined;
    } else if (!reduced && this.finish) {
      const recovery = RECOVERIES[id];
      const age = t - this.finish.at;
      if (recovery && age >= -1e-6 && age < recovery.duration) {
        const facing = walk ? this.facing : this.finish.facing;
        if (!walk) {
          if (this.finish.hold && age < FINISH_HOLD) {
            ({key, frame} = this.finish);
          } else {
            const settling = age < recovery.catchTime ? recovery.recoil : recovery.ready;
            key = 'hero-' + settling.sheet + '-' + id;
            frame = settling.row * 8 + facing;
          }
          lift = 0;
          stretch = 1;
        }
        rotation += recovery.lean * Math.cos(facing * OCTANT) * Math.sin(Math.PI * age / recovery.duration);
      } else {
        this.finish = undefined;
      }
    }

    // Signatures take their timing from the combat cue and keep the active pose.
    // Kama's release is already animated from the exhaust socket.
    if (releaseT > this.lastRelease) this.releaseAt = t;
    this.lastRelease = releaseT;
    const releaseAge = t - this.releaseAt;
    if (!bike && releaseT > 0 && releaseAge >= 0 && releaseAge < .36) {
      stretch += .036 * Math.sin(Math.PI * releaseAge / .36);
    }
    return {key, frame, lift: reduced ? 0 : lift, stretch: reduced ? 1 : stretch, rotation: reduced ? 0 : rotation};
  }
}
