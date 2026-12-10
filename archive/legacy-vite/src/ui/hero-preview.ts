import type {Frame, SpriteAssets} from '../scenes/SpriteAssets';
import {paintTempestKeris} from '../scenes/heroes/keris-art';
import {castPose, HERO_FOOT, nokCyclonePose, nokFlyingKneePose, nokKneeShotPose} from '../scenes/hero-playback';

const CAST_INTERVAL = 1050;
const FRAME_INTERVAL = 145;
const CAST_DURATION = FRAME_INTERVAL * 4;
const TEMPEST_DURATION = 1660;
const TEMPEST_INTERVAL = 1950;
const FACING = 2; // South-facing, like the lineup portraits.
const SPRITE_SIZE = 320;
const FOOT_Y = SPRITE_SIZE * .96;
const SLOT_COUNT = 5; // Basic attack, Q, E, F, R.

export function createHeroPreview(art: SpriteAssets, wheel: HTMLElement, signal: AbortSignal) {
  const toggle = document.querySelector<HTMLButtonElement>('#heroPreviewToggle')!;
  const icon = toggle.querySelector('span')!;
  const skills = document.getElementById('heroSkills')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.createElement('canvas');
  canvas.className = 'hero-preview';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.width = canvas.height = SPRITE_SIZE;
  canvas.hidden = true;
  const ctx = canvas.getContext('2d');
  let selected: {id: string; portrait: HTMLElement; requested: boolean} | undefined;
  let highlighted: Element | undefined;
  let paused = false;
  let elapsed = 0;

  function showIdle() {
    if (selected) selected.portrait.hidden = false;
    canvas.hidden = true;
    highlighted?.classList.remove('preview-cast');
    highlighted = undefined;
  }

  function syncMotion() {
    toggle.hidden = reduced.matches || !ctx;
    if (toggle.hidden) showIdle();
  }

  function draw(frame: Frame, x: number, y: number, width: number, height: number) {
    ctx!.drawImage(frame.image, frame.x, frame.y, frame.width, frame.height, x, y, width, height);
  }

  function drawNokPreview(ctx: CanvasRenderingContext2D, slot: number, progress: number) {
    const aim = Math.PI / 4;
    const strike = Math.floor(progress * 3) + 1, beat = progress * 3 % 1;
    const side = strike === 2 ? 1 : -1;
    const cyclone = slot === 2 ? nokCyclonePose(aim, progress, false) : undefined;
    const kneeShot = slot === 3 ? nokKneeShotPose(aim, strike, side, beat, false) : undefined;
    const action = cyclone ?? kneeShot;
    const flyingKnee = nokFlyingKneePose(aim, progress, false);
    const pose = action ? art.frame('hero-skills-nok', action.row * 8 + action.facing) : art.frame('nok-flying-knee', flyingKnee.frame);
    const height = SPRITE_SIZE * (kneeShot?.stretch ?? 1);
    const width = height * pose.width / pose.height;
    const x = SPRITE_SIZE / 2 + (slot === 3 ? 0 : (progress - .5) * 80);
    const lift = action ? action.lift * 1.7 : flyingKnee.lift - 12;

    if (cyclone?.row === 1) {
      ctx.beginPath();
      ctx.ellipse(x, FOOT_Y - lift - 79, 111, 30, 0, cyclone.angle - 2.45, cyclone.angle);
      ctx.strokeStyle = '#e7774f';
      ctx.lineWidth = 9;
      ctx.stroke();
      ctx.strokeStyle = '#ffe5b5';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    draw(pose, x - width / 2, FOOT_Y - height * HERO_FOOT - lift, width, height);

    if (kneeShot) {
      const tip = x + 65 + 81 * beat, base = FOOT_Y - 110 - lift + 39 * beat;
      const span = strike === 3 ? 39 : 29;
      ctx.globalAlpha = Math.min(1, 3 * (1 - beat));
      ctx.beginPath();
      ctx.moveTo(tip - 35 + 16 * side, base - span);
      ctx.quadraticCurveTo(tip + 20, base, tip - 35 - 16 * side, base + span);
      ctx.strokeStyle = '#e7774f';
      ctx.lineWidth = strike === 3 ? 13 : 8;
      ctx.stroke();
      ctx.strokeStyle = strike === 3 ? '#ffda8e' : '#fff0cb';
      ctx.lineWidth = strike === 3 ? 5 : 3;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function drawTempestPreview(ctx: CanvasRenderingContext2D, x: number, y: number, progress: number) {
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
    const ease = (t: number) => t * t * (3 - 2 * t);
    for (let i = 0; i < 5; i++) {
      const side = i - 2;
      const beat = Math.max(0, Math.min(1, (progress - .027 * i) / .87));
      const fanX = x + side * 38, fanY = y - 207 + Math.abs(side) * 9;
      const hoverX = 165 + i * 27, hoverY = y - 136 + (i % 2) * 16;
      let bladeX: number, bladeY: number, angle: number;
      if (beat < .27) {
        const t = ease(beat / .27);
        bladeX = lerp(x, fanX, t);
        bladeY = lerp(y - 111, fanY, t);
        angle = side * .24;
      } else if (beat < .55) {
        const t = (beat - .27) / .28;
        bladeX = lerp(fanX, hoverX, ease(t));
        bladeY = lerp(fanY, hoverY, t) - 19 * Math.sin(Math.PI * t);
        angle = lerp((hoverX > fanX ? 1 : -1) * Math.PI / 2, Math.PI, ease(t));
      } else if (beat < .70) {
        bladeX = hoverX;
        bladeY = hoverY;
        angle = Math.PI;
      } else if (beat < .84) {
        const t = ((beat - .70) / .14) ** 2;
        bladeX = hoverX;
        bladeY = lerp(hoverY, y - 54, t);
        angle = Math.PI;
      } else {
        const t = (beat - .84) / .16;
        bladeX = hoverX - 20 * t;
        bladeY = y - 54 - 72 * ease(t);
        angle = lerp(Math.PI, 2 * Math.PI - .5, t);
        ctx.globalAlpha = .75 * (1 - t);
        ctx.strokeStyle = '#ffc281';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(hoverX - 16 * t, y - 34);
        ctx.lineTo(hoverX, y - 46);
        ctx.lineTo(hoverX + 16 * t, y - 34);
        ctx.stroke();
      }
      ctx.save();
      ctx.globalAlpha = Math.min(1, beat * 23, (1 - beat) * 9);
      ctx.translate(bladeX, bladeY);
      ctx.rotate(angle);
      const size = .66 * Math.min(1, .5 + beat * 4);
      ctx.scale(size, size);
      paintTempestKeris(ctx);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function drawSariPreview(ctx: CanvasRenderingContext2D, slot: number, progress: number, cycle: number) {
    const {row} = castPose(slot, progress);
    const step = slot === 2;
    const tempest = slot === 4;
    const alternate = cycle % 2 === 1;
    const ranged = slot === 0 && alternate;
    const swing = slot === 3 && alternate ? Math.sin(Math.PI * progress / 2) : 0;
    const x = (tempest ? 109 : 133) + (step ? 62 * progress : 38 * swing);
    const y = FOOT_Y - (step ? 37 * progress : 45 * swing);
    const recover = tempest && progress > .42;
    const pose = art.frame(slot === 0 || recover ? 'hero-motion-sari' : 'hero-skills-sari',
      (slot === 0 ? (ranged ? row : 5) : tempest ? (recover || progress < .09 ? 6 : 7) : row) * 8 + (step ? 7 : 0));
    const height = SPRITE_SIZE * .92;
    const width = height * pose.width / pose.height;
    const violet = '#d381dc', cream = '#fff1cf', gold = '#ffc16e';

    if (step) {
      for (const p of [.08, .36, .64]) {
        if (progress < p) continue;
        const echoX = 133 + 62 * p, echoY = FOOT_Y - 37 * p;
        ctx.strokeStyle = violet;
        ctx.lineWidth = 2;
        ctx.globalAlpha = .55;
        ctx.beginPath();
        ctx.ellipse(echoX, echoY, 26, 9, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = .25;
        draw(pose, echoX - width / 2, echoY - height * HERO_FOOT, width, height);
      }
      ctx.globalAlpha = 1;
    }
    draw(pose, x - width / 2, y - height * HERO_FOOT, width, height);
    if (tempest) {
      drawTempestPreview(ctx, x, y, progress);
      return;
    }
    if (step) return;

    ctx.save();
    ctx.globalAlpha = Math.min(1, 5 * progress, 4 * (1 - progress));
    ctx.translate(x, y - 94);
    if (ranged) {
      ctx.translate(52 + 73 * Math.sin(Math.PI * progress), 0);
      ctx.beginPath();
      ctx.moveTo(-19, 4);
      ctx.bezierCurveTo(-8, -13, 1, 9, 17, -6);
      ctx.strokeStyle = violet;
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.strokeStyle = cream;
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (slot < 2) {
      const radius = slot === 1 ? 106 : 73;
      ctx.beginPath();
      ctx.ellipse(5, -3, radius, radius * .34, 0, -.98, 1.08);
      ctx.strokeStyle = violet;
      ctx.lineWidth = slot === 1 ? 13 : 7;
      ctx.stroke();
      ctx.strokeStyle = cream;
      ctx.lineWidth = 3;
      ctx.stroke();
      if (slot === 1 && progress > .4) {
        ctx.beginPath();
        ctx.ellipse(92, 69, 26, 10, 0, 0, Math.PI * 2);
        ctx.strokeStyle = gold;
        ctx.stroke();
      }
    } else if (slot === 3) {
      const turn = Math.sin(Math.PI * progress);
      const end = alternate ? 130 - 38 * swing : 84 + 45 * (1 - progress);
      const targetY = alternate ? 10 + 45 * swing : 31 * turn;
      const line = new Path2D();
      line.moveTo(22, 0);
      line.quadraticCurveTo(48, -24 * turn, end, targetY);
      ctx.strokeStyle = '#bd4856';
      ctx.lineWidth = 11;
      ctx.stroke(line);
      ctx.strokeStyle = gold;
      ctx.lineWidth = 3;
      ctx.stroke(line);
      ctx.beginPath();
      ctx.arc(end, targetY, alternate ? 15 : 8, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  toggle.addEventListener('click', () => {
    paused = !paused;
    const label = paused ? 'Play skill preview' : 'Pause skill preview';
    toggle.title = label;
    toggle.setAttribute('aria-label', label);
    icon.textContent = paused ? '▶' : 'Ⅱ';
  }, {signal});
  reduced.addEventListener('change', syncMotion, {signal});
  syncMotion();

  return {
    select(id: string, portrait: HTMLElement) {
      showIdle();
      selected = {id, portrait, requested: false};
      portrait.after(canvas);
      elapsed = -300;
    },
    update(delta: number) {
      if (!selected || !ctx || reduced.matches || paused || document.hidden || !wheel.offsetWidth) return;
      const {id, portrait} = selected;
      if (!art.isHeroPrepared(id)) {
        if (!selected.requested) {
          selected.requested = true;
          // The idle portrait is the fallback if artwork cannot be loaded.
          void art.prepareHero(id).catch(() => {});
        }
        return;
      }
      selected.requested = false;
      const cycleLimit = CAST_INTERVAL * (SLOT_COUNT - 1) + (id === 'sari' ? TEMPEST_INTERVAL : CAST_INTERVAL);
      elapsed = (elapsed + delta) % (cycleLimit * (id === 'sari' ? 2 : 1));
      const cycle = Math.floor(elapsed / cycleLimit);
      const cycleTime = elapsed % cycleLimit;
      const slot = Math.min(SLOT_COUNT - 1, Math.floor(cycleTime / CAST_INTERVAL));
      const castTime = cycleTime - slot * CAST_INTERVAL;
      const beat = Math.floor(castTime / FRAME_INTERVAL);
      const duration = id === 'sari' && slot === 4 ? TEMPEST_DURATION : id === 'nok' && slot === 3 ? 900 : CAST_DURATION;
      if (slot < 0 || castTime >= duration) {
        if (!canvas.hidden) showIdle();
        return;
      }
      const progress = castTime / duration;
      ctx.clearRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
      if (id === 'nok' && slot > 0 && slot < 4) {
        drawNokPreview(ctx, slot, progress);
      } else if (id === 'sari') {
        drawSariPreview(ctx, slot, progress, cycle);
      } else {
        const {row, effort} = castPose(slot, progress);
        const effect = art.previewEffect(id, slot, beat);
        if (effect) {
          ctx.globalAlpha = id === 'dani' && slot > 0 ? [.42, .70, .8, .50][beat] : .7;
          draw(effect, 0, 0, SPRITE_SIZE, SPRITE_SIZE);
          ctx.globalAlpha = 1;
        }
        const skyfall = id === 'nok' && slot === 4;
        const airborne = skyfall && progress < .5;
        const poseRow = skyfall ? (airborne ? 6 : 7) : row;
        const lift = airborne ? 62 * Math.sin(Math.PI * progress * 2) : 0;
        const pose = art.frame((slot === 0 ? 'hero-motion-' : 'hero-skills-') + id, poseRow * 8 + FACING);
        const width = SPRITE_SIZE * pose.width / pose.height;
        const height = SPRITE_SIZE * (1 + (id === 'rempit' ? 0 : .032 * effort));
        draw(pose, (SPRITE_SIZE - width) / 2, FOOT_Y - height * HERO_FOOT - lift, width, height);
      }
      const skill = skills.children[slot];
      if (highlighted !== skill) {
        highlighted?.classList.remove('preview-cast');
        highlighted = skill;
        highlighted?.classList.add('preview-cast');
      }
      portrait.hidden = true;
      canvas.hidden = false;
    }
  };
}
