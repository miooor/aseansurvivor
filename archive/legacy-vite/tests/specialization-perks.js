// Controlled campaign encounters use the real blessing picker and combat runtime.
const FOE_HP = 1000;

function check(ok, message) {
  if (!ok) throw Error(message);
}

function fixture(rt, w, id, path) {
  rt.newGame(id, 0, false, {seed: 1701, upgrades: {}, autoMode: 4});
  const g = rt.G;
  g.exploration.visited = g.world.landmarks.map(site => site.id);
  check(!g.specialization && !g.identity.charge, `${id} leaked path or charge into a fresh run`);
  if (path !== null) {
    g.level = 2;
    rt.addXP(g.need);
    rt.step(0);
    const cards = w.document.querySelectorAll('[data-category="Specialization"]');
    check(cards.length === 2, `${id} needs two level-3 paths`);
    cards[path].click();
    check(g.specialization && !g.choosing, `${id} path selection failed`);
  }
  g.auto = false;
  g.cds[0] = g.spawnT = g.durianT = 999;
  g.st.crit = 0;
  g.noElements = true;
  const {p} = g;
  function aim(direction = 1) {
    w.document.querySelector('#game').dispatchEvent(new w.MouseEvent('mousemove', {
      clientX: w.innerWidth / 2 + direction * 200, clientY: w.innerHeight / 2
    }));
  }
  aim();
  function advance(seconds) {
    const end = g.t + seconds;
    for (let i = 0; i < Math.ceil(seconds / .05) + 1 && g.t < end - 1e-8; i++) {
      g.stop = 0;
      rt.step(1000 * Math.min(.05, end - g.t));
    }
    check(g.t >= end - 1e-8, `${id} encounter stalled`);
  }
  function foe(dx, dy = 0) {
    const x = p.x + dx, y = p.y + dy;
    const enemy = rt.makeGhost('pocong', x, y);
    Object.assign(enemy, {x, y, hp: FOE_HP, maxHp: FOE_HP, r: 4, spd: 0});
    return enemy;
  }
  function cast(slot) {
    if (slot === 4) g.ult = g.hero.ultNeed;
    check(slot === 4 || g.cds[slot] === 0, `${id} cast ${slot} is on cooldown`);
    rt.tryCast(slot, false);
    check(slot === 4 ? g.ult === 0 : g.cds[slot] > 0, `${id} cast ${slot} did not resolve`);
  }
  function key(code, pressed) {
    w.dispatchEvent(new w.KeyboardEvent(pressed ? 'keydown' : 'keyup', {code, bubbles: true}));
  }
  return {g, p, aim, advance, foe, cast, key, rt};
}

const damage = (enemy, before = FOE_HP) => before - enemy.hp;

const trials = {
  ustaz: [({g, p, foe, cast, advance}) => {
    const bait = foe(60);
    for (let i = 0; i < 4; i++) {
      g.cds[0] = 0;
      advance(.05);
    }
    check(g.identity.charge === 4, 'Sanctuary requires four basic casts');
    g.cds[0] = 999;
    bait.dead = true;
    g.projs.length = 0;
    const edge = foe(175);
    p.hp -= 50;
    const hp = p.hp;
    cast(3);
    const before = edge.hp;
    edge.kvx = edge.kvy = 0;
    advance(1.05);
    return [p.hp - hp, damage(edge, before), g.identity.charge];
  }, [[10, 0, 0], [14, 0, 0], [10, 12, 0]]],
  rempit: [({g, cast, advance, foe}) => {
    cast(2);
    advance(.2);
    const patch = g.zones.find(zone => zone.kind === 'fire');
    check(g.zones.filter(zone => zone.kind === 'fire').length >= 2, 'Horn needs two deposited patches');
    const edge = foe(patch.x - g.p.x - 90);
    g.cds[1] = 4;
    cast(3);
    return [4 - g.cds[1], damage(edge)];
  }, [[2, 10], [3, 10], [2, 30]]],
  nok: [({foe, cast, g, rt}) => {
    const far = foe(306 * g.technique.reach * .92);
    const rear = foe(-75);
    cast(1);
    for(let i=0;i<30&&far.hp===1000;i++){g.stop=0;rt.step(25)}
    return [damage(far), far.stun, damage(rear)];
  }, [[81, .45, 0], [94.5, .45, 0], [81, .7, 0]]],
  lan: [({g, foe, cast, advance, rt}) => {
    const target = foe(75);
    cast(3);
    target.kvx = target.kvy = 0;
    cast(1);
    advance(.15);
    const tide = g.identity.charge;
    rt.hit(target, 1, {origin: 'item'});
    rt.hit(target, 1, {dot: true});
    const excludedTide = g.identity.charge - tide;
    g.identity.charge = 100;
    cast(2);
    return [tide, Math.min(...g.sea.allies.map(ally => ally.t)), excludedTide, g.identity.charge];
  }, [[8, 14, 0, 0], [12, 14, 0, 0], [8, 17, 0, 0]]],
  sari: [({g, rt, foe, cast}) => {
    const bait = foe(75);
    cast(3);
    const window = g.identity.window;
    bait.dead = true;
    const target = foe(75);
    g.cds[1] = g.cds[2] = 5;
    rt.tryCast(1, false);
    const bonus = damage(target) / g.hero.skills[1].baseDamage - 1;
    return [window, bonus * 100, g.cds[2], g.identity.charge];
  }, [[4, 50, 5, 0], [6, 50, 5, 0], [4, 75, 5, 0]]],
  asha: [({g, cast, advance, foe}) => {
    const marked = foe(220);
    cast(1);
    g.cds[0] = 0;
    advance(.6);
    const before = marked.hp;
    const outside = foe(220, 170);
    cast(2);
    return [damage(marked, before), damage(outside), g.identity.charge];
  }, [[55, 0, 0], [66, 0, 0], [55, 12, 0]]],
  mira: [({p, cast, foe, g, rt, advance}) => {
    foe(60);
    foe(0, 60);
    cast(3);
    const onBash = g.identity.charge;
    rt.hurtPlayer(20, 'skill');
    const onBlock = g.identity.charge - onBash;
    advance(.4);
    rt.hurtPlayer(20, 'skill');
    const onSecondBlock = g.identity.charge - onBash - onBlock;
    const before = p.hp;
    cast(2);
    return [onBash, onBlock, onSecondBlock, p.hp - before];
  }, [[0, 1, 0, 6], [0, 2, 0, 12], [1, 1, 0, 12]]],
  dani: [({p, cast, key, g, advance}) => {
    cast(2);
    const duration = g.roster.dani.dust.until - g.t;
    key('KeyD', true);
    try { advance(.5); } finally { key('KeyD', false); }
    return [duration, p.vx / g.hero.speed * 100];
  }, [[5, 100], [6, 100], [5, 110]]],
  vanna: [({cast, g, foe, advance}) => {
    const target = foe(65);
    cast(3);
    const duration = g.roster.vanna.familiar.until - g.t;
    advance(.05);
    const slow = target.slowT;
    target.dead = true;
    advance(4.1);
    const arrival = foe(65);
    advance(.35);
    return [duration, slow || 0, damage(arrival)];
  }, [[4, 0, 0], [5, 0, 65], [4, .8, 0]]],
  keo: [({cast, g, foe, advance}) => {
    cast(1);
    advance(1.75);
    const first = foe(60), second = foe(0, 60);
    const q = g.cds[1];
    g.cds[2] = .6;
    cast(3);
    return [damage(first), damage(second), q - g.cds[1], g.cds[2]];
  }, [[25.2, 25.2, 0, .6], [16.8, 16.8, 1, 0], [46.2, 46.2, 0, .6]]],
  nadi: [({cast, advance, foe}) => {
    const target = foe(25, -35);
    cast(4);
    advance(.05);
    return [damage(target), target.slowT || 0];
  }, [[65, 0], [74.75, 0], [65, .6]]],
  lia: [({cast, g, p, aim, foe}) => {
    cast(2);
    const smoke = g.roster.lia.smoke;
    const first = foe(smoke.x - p.x + 45, -18);
    const second = foe(smoke.x - p.x + 65, 18);
    const cooldown = g.cds[2];
    aim(-1);
    cast(1);
    return [damage(first), damage(second), cooldown - g.cds[2]];
  }, [[32, 32, 0], [24, 24, 1], [60, 60, 0]]]
};

export async function runPerkAudit(w, {verify = true} = {}) {
  const rt = w.__asean;
  const save = w.localStorage.getItem('aseanSurvivor.v1');
  const rows = [];
  const errors = [];
  try {
    const roster = [...w.document.querySelectorAll('#heroes [id^="hero-"]')].map(el => el.id.slice(5));
    check(roster.sort().join() === Object.keys(trials).sort().join(), 'Specialization audit must cover the entire roster');
    for (const [id, [trial, expected]] of Object.entries(trials)) {
      await rt.scene.prepareHero(id);
      const samples = [null, 0, 1].map(path => {
        try {
          return trial(fixture(rt, w, id, path)).map(value => Number(value.toFixed(2)));
        } catch (error) {
          errors.push(`${id} (${path ?? 'base'}): ${error.message}`);
          return [];
        }
      });
      rows.push({id, samples});
      if (verify && String(samples) !== String(expected)) errors.push(`${id} expected ${JSON.stringify(expected)}`);
    }
    check(w.localStorage.getItem('aseanSurvivor.v1') === save, 'Specializations changed the save');
  } finally {
    rt.toMenu();
  }
  return {rows, errors};
}
