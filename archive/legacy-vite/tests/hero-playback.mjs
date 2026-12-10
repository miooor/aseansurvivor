import assert from 'node:assert/strict';
import {heroArt} from '../src/content/hero-art.js';
import {skillPoses} from '../src/content/skill-visuals.js';
import {HeroPlayback, castPose, nokFlyingKneePose} from '../src/scenes/hero-playback.ts';

assert.deepEqual(Object.keys(heroArt).sort(), Object.keys(skillPoses).sort());
assert.equal(Object.keys(heroArt).length, 12);
const strideRows = [0, 8, 1, 9, 2, 10, 3, 11];

for (const [id, art] of Object.entries(heroArt)) {
  for (let direction = 0; direction < 8; direction++) {
    const angle = direction * Math.PI / 4;
    const castAngle = angle + Math.PI;
    const castDirection = (direction + 4) % 8;
    const poseDirection = id === 'nadi' ? [0, 1, 2, 3, 3, 3, 2, 0][castDirection] : castDirection;
    const player = {face: [Math.cos(angle), Math.sin(angle)], normalMove: null, moving: false};
    const run = {t: 0, hero: {id}, p: player, identity: {castT: 0, castMax: 1, castSlot: 0, castAngle, releaseT: 0}};
    const playback = new HeroPlayback();
    const sample = (dt = 0, reduced = false) => {
      run.t += dt;
      return playback.sample(run, art.idleIndex, dt, reduced);
    };
    const idle = sample();
    const idleFrame = (art.idleIndex ?? 7) * 8 + direction;
    assert.equal(idle.key, art.idleIndex === undefined ? 'hero-motion-' + id : 'hero-directions');
    assert.equal(idle.frame, idleFrame);
    if (id !== 'rempit') {
      const later = sample(.4);
      assert.notEqual(later.stretch, idle.stretch, id);
      assert.equal(later.frame, idleFrame);
      assert.equal(later.lift, 0);
    }
    assert.equal(sample(0, true).stretch, 1);

    player.moving = true;
    player.normalMove = {dx: player.face[0] * 4, dy: player.face[1] * 4};
    const walk = Array.from({length: 30}, () => sample(1 / 40));
    assert.deepEqual([...new Set(walk.map(pose => pose.frame))], strideRows.map(row => row * 8 + direction));
    assert.ok(walk.every(pose => pose.key === 'hero-motion-' + id));
    const quietWalk = sample(0, true);
    assert.equal(quietWalk.frame, direction);
    assert.equal(quietWalk.lift, 0);
    assert.equal(quietWalk.rotation, 0);
    assert.equal(quietWalk.stretch, 1);
    const paused = sample();
    assert.deepEqual(sample(), paused, 'Repeated renders at one simulation timestamp freeze playback');

    Object.assign(run.identity, {castT: .2, castMax: .32});
    const movingBasic = sample();
    if (id === 'nadi') {
      assert.equal(movingBasic.frame, 40 + poseDirection, 'Buddha Palm shows Nadi casting while he moves');
    } else {
      assert.equal(movingBasic.frame, paused.frame, 'Basic attacks preserve the active stride and travel facing');
    }
    run.identity.castT = 0;
    player.normalMove = {dx: 0, dy: 0};
    for (let n = 0; n < 20; n++) sample(1 / 40);
    assert.equal(sample().frame, idleFrame, 'Pushing into a wall settles to idle');
    player.moving = false;
    player.normalMove = null;

    for (let slot = 0; slot < 5; slot++) {
      const castMax = skillPoses[id][slot];
      Object.assign(run.identity, {castMax, castSlot: slot, castT: castMax});
      const frames = new Set();
      for (let i = 0; i < 120; i++) {
        run.identity.castT = castMax * (1 - i / 120);
        const pose = sample(castMax / 120);
        frames.add(pose.frame);
        assert.equal(pose.key, 'hero-' + (slot === 0 ? 'motion' : 'skills') + '-' + id);
        assert.equal(pose.frame % 8, poseDirection, `${id} cast ${slot} at facing ${castDirection}`);
        const quiet = sample(0, true);
        assert.equal(quiet.stretch, 1);
        assert.equal(quiet.rotation, 0);
      }
      const rows = slot === 0 ? [4, 5, 6, 7]
        : id === 'dani' && slot === 1 ? [1]
        : id === 'nok' && slot === 1 ? [2]
        : [(slot - 1) * 2, (slot - 1) * 2 + 1];
      assert.deepEqual([...frames], rows.map(row => row * 8 + poseDirection));
      run.identity.castT = 0;
      if (slot === 4) {
        const hold = sample(.025);
        assert.equal(hold.frame, [...frames].at(-1), 'Stationary casts follow through with their own release');
        assert.equal(sample(0, true).frame, idleFrame, 'Reduced motion skips decorative recovery');
        const recoil = sample(.048);
        const ready = sample(.13);
        assert.equal(recoil.frame % 8, poseDirection);
        assert.equal(ready.frame % 8, poseDirection);
        assert.notDeepEqual([recoil.key, recoil.frame], [ready.key, ready.frame], id);
        player.moving = true;
        player.normalMove = {dx: player.face[0] * 4, dy: player.face[1] * 4};
        const movingRecovery = sample(.025);
        assert.equal(movingRecovery.key, 'hero-motion-' + id);
        assert.ok(strideRows.includes(Math.floor(movingRecovery.frame / 8)) && movingRecovery.frame % 8 === direction, id);
        player.moving = false;
        player.normalMove = null;
        Object.assign(run.identity, {castSlot: 2, castMax: .5, castT: .5});
        assert.equal(sample().frame, 16 + poseDirection, 'A new cast immediately takes precedence over recovery');
        run.identity.castT = .01;
        sample(.49);
        run.identity.castT = 0;
      }
      assert.equal(sample(.65).frame, idleFrame, 'Recovery expires to the directional idle');
    }

    for (const duration of [.6, 1.2]) {
      run.identity.releaseT = duration;
      sample();
      run.identity.releaseT -= .12;
      const empowered = sample(.12);
      assert.equal(empowered.frame, idleFrame);
      assert.equal(sample(0, true).stretch, 1);
      run.identity.releaseT -= .24;
      const recovered = sample(.24);
      run.identity.releaseT = 0;
      assert.ok(Math.abs(sample().stretch - recovered.stretch) < 1e-10);
      assert.ok(id === 'rempit' ? empowered.stretch === 1 : empowered.stretch > recovered.stretch);
    }
    assert.equal(new HeroPlayback().sample({...run, t: 0}, art.idleIndex, 0, false).frame, idleFrame);
  }
}

for (let slot = 0; slot < 5; slot++) {
  const poses = Array.from({length: 100}, (_, i) => castPose(slot, i / 100));
  assert.equal(new Set(poses.map(pose => pose.row)).size, slot === 0 ? 4 : 2);
  assert.ok(Math.abs(castPose(slot, 0).effort) < 1e-10);
  assert.ok(Math.abs(castPose(slot, 1).effort) < 1e-10);
}

console.log('PASS · 12 heroes × 8 facings × 8 travel poses · idle, casts, recovery, signatures and reduced motion');

const nok = new HeroPlayback();
const nokRun = {
  hero: {id: 'nok'}, t: 5, p: {face: [1, 0], moving: false},
  identity: {castSlot: 2, castT: .56, castMax: .56, castAngle: 0, releaseT: 0},
  sea: {cyclone: {ax: 1, ay: 0, radius: 110, elapsed: 0, duration: .56}, kneeShot: null},
};
const nokPose = (reduced = false) => nok.sample(nokRun, heroArt.nok.idleIndex, 0, reduced);
assert.equal(nokPose().frame, 0, 'Cyclone starts with the chambered leg');
const kickDirections = Array.from({length: 25}, (_, i) => {
  nokRun.sea.cyclone.elapsed = (.11 + i * .0328) * .56;
  const pose = nokPose();
  assert.equal(Math.floor(pose.frame / 8), 1, 'Cyclone uses the extended-leg directional cels');
  assert.ok(pose.lift > 0);
  return pose.frame % 8;
});
assert.equal(new Set(kickDirections).size, 8, 'Cyclone turns through every compass facing');
assert.ok(kickDirections.filter((direction, i) => i && direction < kickDirections[i - 1]).length >= 2);
const quietKick = nokPose(true);
nokRun.sea.cyclone.elapsed += .06;
assert.deepEqual(nokPose(true), quietKick, 'Reduced motion holds an extended kick cel');
assert.equal(quietKick.lift, 0);
nokRun.sea.cyclone.elapsed = .55;
assert.equal(nokPose().frame, 0, 'Cyclone retracts toward the chosen heading');
nokRun.sea.cyclone = null;
Object.assign(nokRun.identity, {castSlot: 3, castT: .24, castMax: .24, castAngle: 0});
const kneeShots = [1, 2, 3].map(strike => {
  nokRun.sea.kneeShot = {strike, side: strike === 2 ? 1 : -1, ax: 1, ay: 0, elapsed: .10, duration: .24};
  return nokPose();
});
assert.deepEqual(kneeShots.map(pose => pose.frame), [32, 24, 40], 'Each strike uses its own directional cel');
assert.ok(kneeShots.every(pose => !pose.flipX), 'Direction and leading knee are built into the cels');
assert.ok(kneeShots[2].lift > kneeShots[0].lift && kneeShots[2].stretch > kneeShots[0].stretch);
assert.equal(nokPose(true).lift, 0, 'Reduced motion keeps a planted knee strike');
nokRun.sea.kneeShot = null;
assert.equal(nokPose().key, 'hero-directions', 'The cast timer cannot bring back the old F animation');
for (let facing = 0; facing < 8; facing++) {
  const angle = facing * Math.PI / 4;
  assert.equal(nokFlyingKneePose(angle, 0, false).frame, facing);
  assert.equal(nokFlyingKneePose(angle, .5, false).frame, 8 + facing);
  assert.equal(nokFlyingKneePose(angle, .5, true).lift, 12);
}
Object.assign(nokRun.identity, {castSlot: 4, castT: .62, castMax: .9});
nokRun.sea.leap = {t: .28, dur: .45};
assert.equal(nokPose().frame, 48, 'Skyfall uses the tucked leap pose while airborne');
nokRun.sea.leap = null;
nokRun.identity.castT = .45;
assert.equal(nokPose().frame, 56, 'Skyfall plants both feet on landing');
console.log('PASS · Nok cyclone turns, kick recovery, reduced motion and alternating triple knee');
