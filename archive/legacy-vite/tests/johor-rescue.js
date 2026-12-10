// Accepted seam: real runtime in browser, actual HTML controls, deterministic staging.
// Failure scope: accidental activation, ambient kills resolving the event, duplicate
// rewards, stale run state, blocked actors, modal overlap and compounding modifiers.
const $=id=>document.getElementById(id),frame=$('game');let rt,doc;
const ready=setInterval(()=>{rt=frame.contentWindow.__asean;if(rt){clearInterval(ready);doc=frame.contentDocument;$('run').disabled=false;$('status').textContent='Ready'}},100);
let checks=[];
function check(name,pass){checks.push({name,pass:!!pass});if(!pass)throw Error(name)}
function start(hero='ustaz',stage=0){rt.toMenu();rt.newGame(hero,stage);doc.getElementById('menu').hidden=true;const g=rt.G;g.auto=false;g.cds.fill(999);g.spawnT=g.durianT=g.pupT=999;g.p.invuln=999;g.noElements=true;return g}
function step(n=1){for(let i=0;i<n;i++)rt.scene.update(0,50)}
function click(id){if(id==='eventAbandon')doc.getElementById('eventDetails').open=true;const b=doc.getElementById(id);check(id+' is available',!!b&&!b.hidden&&!b.disabled);b.click()}
// The results screen ignores clicks for 350 ms after a defeat; step past that guard without running frames.
function pastGuard(fn){const perf=frame.contentWindow.performance,now=perf.now;perf.now=()=>now.call(perf)+1000;try{fn()}finally{delete perf.now}}
// Keep the player beside the moving traveller. The simulation owns the route,
// ambush trigger and arrival. Clear dropped XP to isolate equipment checks.
function finishEscort(g){
  const event=g.encounters.rescue;
  let ambushes=0;
  for(let i=0;i<900&&event.status==='active';i++){
    const npc=event.companion;
    Object.assign(g.p,{x:npc.x,y:npc.y});
    const enemies=g.enemies.filter(e=>e.encounter==='rescue'&&!e.dead);
    if(enemies.length){ambushes++;enemies.forEach(e=>rt.kill(e));}
    g.gems=[];step();
  }
  check('One bridge ambush before arrival',ambushes===1);
  check('Traveller reaches the bridge',event.status==='completed');
}
function rescue(){const g=start();Object.assign(g.p,{x:2400,y:1300});step();check('Nearby traveller explains objective and danger',doc.getElementById('encounterPrompt')?.textContent.includes('six captors'));check('Walking nearby never starts the event',g.enemies.filter(e=>e.encounter==='rescue').length===0);click('eventStart');check('Six event-owned captors appear',g.enemies.filter(e=>e.encounter==='rescue'&&!e.dead).length===6);const ambient=rt.makeGhost('pocong',g.p.x+90,g.p.y);rt.kill(ambient);step();check('GPS points to a captor with a combat verb',!doc.getElementById('objectiveGps').hidden&&doc.getElementById('gpsVerb').textContent==='Defeat');check('Map follows a live captor',doc.getElementById('mapObjective').textContent.includes('Captor'));check('Three.js labels distinguish event captors',rt.scene.terrain.labels.group.children.some(o=>o.name==='◆ Captor'));check('No quest credit for ambient kills',doc.getElementById('eventMeter').value===0);check('Ambient death does not advance rescue',doc.getElementById('eventProgress').textContent.includes('6 captors'));for(const e of [...g.enemies])if(e.encounter==='rescue')rt.kill(e);step();check('GPS switches to the rescue action',doc.getElementById('gpsVerb').textContent==='Rescue');check('Map returns to traveller after the fight',doc.getElementById('mapObjective').textContent.includes('Traveller'));check('All six captors credited',doc.getElementById('eventMeter').value===6);check('Final rescue requires deliberate interaction',doc.getElementById('lootPanel')?.hidden!==false);click('eventInteract');check('Freeing the traveller starts the escort without loot',!!g.encounters.rescue.companion&&!g.rewards.length);finishEscort(g);check('Rescue offers exactly three weapons',doc.querySelectorAll('#lootChoices button').length===3);}
$('run').onclick=async()=>{checks=[];let result='PASS',error;try{await rt.audio.unlock();check('Real audio context is running',rt.audio.context?.state==='running');rescue();travellerAnimation();weapons();lifecycle();boundaries();await responsive()}catch(e){result='FAIL';error=e.message}finally{$('status').textContent=result+' · '+checks.filter(c=>c.pass).length+'/'+checks.length+' checks'+(error?' · '+error:'');$('report').textContent=JSON.stringify({date:new Date().toISOString(),result,error,checks},null,2);if(rt.G)rt.G.paused=true}};
$('download').onclick=()=>{const a=document.createElement('a'),url=URL.createObjectURL(new Blob([$('report').textContent],{type:'application/json'}));a.href=url;a.download='johor-rescue-report.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};

function travellerAnimation(){
  const g=start(),npc=g.encounters.rescue;
  Object.assign(g.p,{x:2400,y:1300});step();
  const pose=()=>rt.scene.sprites.get(npc)?.frame.name;
  check('Traveller starts in the waiting pose',pose()==='0');
  step(20);
  check('Traveller beckons for help',pose()==='1');
  click('eventStart');
  for(const e of g.enemies)if(e.encounter==='rescue')rt.kill(e);
  step();
  check('Traveller relaxes after the captors are defeated',pose()==='2');
}

// Controlled real hits/casts retain the real damage, projectile and identity paths.
function equip(id){const g=rt.G;g.rewards.push({event:'fixture-'+g.rewards.length,slot:'weapon',offer:[id],consumed:false});step();const b=doc.querySelector('[data-item="'+id+'"]');check('Can choose '+id,!!b);b.click();}
function damage(enemy,amount,options={}){const g=rt.G;g.st.crit=0;const before=enemy.hp;g.projs.push({x:enemy.x,y:enemy.y,vx:0,vy:0,r:6,dmg:amount,life:1,pierce:1,hit:new Set(),...options});step();return before-enemy.hp;}
function weapons(){
let g=start();equip('quarryHammer');check('Quarry Hammer gives exactly −10% speed',Math.abs(g.st.spd-.9)<.0001);let e=rt.makeGhost('pocong',g.p.x+200,g.p.y);e.hp=e.maxHp=10000;e.stun=999;check('Quarry Hammer gives 20% outgoing damage',Math.abs(damage(e,100)-120)<.001);equip('quarryHammer');check('Re-equipping does not compound speed',Math.abs(g.st.spd-.9)<.0001);equip('riverNeedle');check('Replacement restores base speed',g.st.spd===1);e.slowT=10;check('River Needle boosts direct slowed hits',Math.abs(damage(e,100)-125)<.001);check('River Needle excludes periodic damage',Math.abs(damage(e,100,{dot:true})-100)<.001);e.slowT=0;check('River Needle excludes unslowed hits',Math.abs(damage(e,100)-100)<.001);equip('huntersEdge');check('Hunters Edge excludes ordinary enemies',Math.abs(damage(e,100)-100)<.001);e.elite='Test';check('Hunters Edge boosts elite damage',Math.abs(damage(e,100)-130)<.001);e.elite=null;e.boss=true;check('Hunters Edge boosts boss damage',Math.abs(damage(e,100)-130)<.001);
g=start();Object.assign(g.p,{x:2400,y:1300});step();click('eventStart');e=g.enemies.find(e=>e.elite);e.stun=999;check('Armoured health is scaled once',Math.abs(e.maxHp-195*(1+g.clock/150))<.2);check('Armoured contact damage is scaled once',Math.abs(e.dmg-15*Math.sqrt((1+g.clock/150)*g.diff))<.01);check('Armoured reduces damage by 30%',Math.abs(damage(e,100)-70)<.001);e.vulnerable=1.5;check('Armoured vulnerability permits full damage',Math.abs(damage(e,100)-100)<.001);
for(const hero of ['ustaz','rempit','nok','lan','sari']){g=start(hero);equip('splitEmber');g.st.crit=0;e=rt.makeGhost('pocong',g.p.x+60,g.p.y);e.hp=e.maxHp=10000;e.stun=999;for(let i=0;i<4;i++){g.cds[0]=0;step();}check(hero+' fourth basic makes two extra bolts',g.projs.filter(p=>p.origin==='item').length===2);check(hero+' extra bolts use unmodified basic damage',g.projs.filter(p=>p.origin==='item').every(p=>Math.abs(p.dmg-({ustaz:12,rempit:11,nok:15,lan:9,sari:10}[hero])*.4)<.001));}
}
function lifecycle(){
let g=start(),saved=frame.contentWindow.localStorage.getItem('aseanSurvivor.v1');Object.assign(g.p,{x:2400,y:1300});step();check('Discovered event has named minimap marker',doc.querySelector('[data-event="rescue"]')?.textContent.includes('Trapped Traveller'));click('eventStart');const actors=g.enemies.filter(e=>e.encounter==='rescue');for(const e of actors){check('Captor spawns on valid ground '+e.id,g.world.walkable(e.x,e.y,e.r));const actor={x:0,y:0,r:24};for(let i=0;i<3000&&Math.hypot(actor.x-e.x,actor.y-e.y)>100;i++){const[dX,dY]=g.world.routeDirection(actor,e);Object.assign(actor,g.world.moveOnMap(actor.x,actor.y,actor.x+dX*30,actor.y+dY*30,24))}check('Captor is reachable '+e.id,Math.hypot(actor.x-e.x,actor.y-e.y)<100)}
const elite=actors.find(e=>e.elite);Object.assign(g.p,{x:elite.x+150,y:elite.y});elite.skillT=0;step();check('Elite shows warning before charge',elite.windup>0&&elite.vulnerable===0);step(30);check('Elite exposes a post-charge vulnerability window',elite.vulnerable>0);step(32);check('Elite armour returns after vulnerability',elite.vulnerable===0);
rt.raid.spawnPortal();const portal=rt.raid.state.portal,time=g.clock;
Object.assign(g.p,{x:portal.x,y:portal.y});step(5);
const gps=doc.getElementById('objectiveGps'),guide=doc.getElementById('raidGuide');
check('Walking into a blocked rift names the active quest on screen',
  !g.raid&&!guide.hidden&&guide.textContent.includes('Finish or abandon Trapped Traveller'));
check('Blocked rift leaves the quest arrow in place',!gps.hidden&&!gps.hasAttribute('data-rift'));
check('Active event does not stop survival clock',g.clock>time);
check('Rift lifetime preserved while entry blocked',portal.life===60);
Object.assign(g.p,{x:0,y:0});step();check('Leaving does not abandon event',g.encounters.rescue.status==='active');Object.assign(g.p,{x:2400,y:1300});step();click('eventAbandon');step();check('Abandon removes all owned actors',!g.enemies.some(e=>e.encounter==='rescue'));check('Abandon is final and grants no reward',g.encounters.rescue.status==='abandoned'&&g.rewards.length===0);check('Abandoned marker is removed',!doc.querySelector('[data-event="rescue"]'));
check('Open rift uses the shared objective arrow in purple',
  !gps.hidden&&gps.hasAttribute('data-rift')&&doc.getElementById('gpsVerb').textContent==='Enter'&&
  doc.getElementById('mapObjective').textContent.includes('Spirit Rift'));
Object.assign(g.p,{x:portal.x,y:portal.y});step();
check('Walking into the existing rift now starts the raid',!!g.raid);
g=start();Object.assign(g.p,{x:2400,y:1300});step();click('eventStart');for(const e of [...g.enemies])if(e.encounter==='rescue')rt.kill(e);g.gems=[];step();click('eventInteract');rt.addXP(g.need);check('Escort reward waits during level up',doc.getElementById('lootPanel').hidden);step();check('Only upgrade modal appears',g.choosing&&doc.getElementById('lootPanel').hidden);const frozen=g.clock;step(10);check('Upgrade freezes event and world clock',g.clock===frozen);click('up0');step();finishEscort(g);check('Arrival reward appears after upgrade',!doc.getElementById('lootPanel').hidden&&!g.choosing);const offer=[...doc.querySelectorAll('#lootChoices button')];check('Offer items are distinct',new Set(offer.map(b=>b.dataset.item)).size===3);const rewardClock=g.clock;step(10);check('Reward freezes clock',g.clock===rewardClock);const picked=offer[0].dataset.item;offer[0].click();offer[1].click();check('Stale duplicate input cannot replace reward',g.equipment.weapon===picked&&g.rewards.filter(r=>r.consumed).length===1);click('equipmentButton');check('Inspection lists three slots and equipped description',doc.getElementById('lootCurrent').textContent.includes('weapon:')&&doc.getElementById('lootCurrent').textContent.includes('charm: Empty')&&doc.getElementById('lootCurrent').textContent.includes('relic: Empty'));const inspectClock=g.clock;step(5);check('Inspection freezes clock',g.clock===inspectClock);rt.togglePause();check('Pause cannot stack over inspection',doc.getElementById('pause').hidden);frame.contentWindow.dispatchEvent(new frame.contentWindow.KeyboardEvent('keydown',{code:'Escape',key:'Escape',bubbles:true}));check('Escape closes read-only inspection',doc.getElementById('lootPanel').hidden);check('Inspection restores equipment control focus',doc.activeElement===doc.getElementById('equipmentButton'));check('Equipment does not change persistent save',frame.contentWindow.localStorage.getItem('aseanSurvivor.v1')===saved);
rt.newGame('ustaz',1);check('Other stage has no encounter leakage',['rescue','ward','hunt'].every(id=>!rt.G.encounters[id])&&Object.values(rt.G.equipment).every(v=>v===null));
g=start();Object.assign(g.p,{x:2400,y:1300});step();click('eventStart');rt.endGame(false);check('Defeat clears active event and pending rewards',g.encounters.rescue.status==='abandoned'&&!g.enemies.some(e=>e.encounter)&&g.rewards.length===0);pastGuard(()=>click('again'));check('Retry resets event and all equipment',rt.G.encounters.rescue.status==='available'&&Object.values(rt.G.equipment).every(v=>v===null));
g=start();const e=rt.makeGhost('pocong',200,0);rt.kill(e);const kills=g.kills,gems=g.gems.length;rt.kill(e);check('Repeated death cannot duplicate enemy rewards',g.kills===kills&&g.gems.length===gems);
}
function boundaries(){
let g=start('lan');equip('splitEmber');g.st.crit=0;let e=rt.makeGhost('pocong',200,0);e.hp=e.maxHp=10000;e.stun=999;e.slowT=99;const charge=g.identity.charge,voices=rt.audio.playCount;damage(e,10,{origin:'item'});check('Item-origin hit cannot generate High Tide',g.identity.charge===charge);check('Item-origin hit does not advance basic counter',!g.itemState.splitEmber);check('Item-origin hit emits no skill audio',rt.audio.playCount===voices);
g=start();equip('splitEmber');step(10);check('No target basic casts do not advance Split Ember',!g.itemState.splitEmber);g.cds[0]=0;step();check('Rejected basic cast still does not advance',!g.itemState.splitEmber);e=rt.makeGhost('pocong',g.p.x+180,g.p.y);e.hp=e.maxHp=10000;e.stun=999;g.cds[0]=0;step();const counter=g.itemState.splitEmber;click('equipmentButton');g.cds[0]=0;step(20);check('Inspection cannot advance casts or item counters',g.itemState.splitEmber===counter);click('lootClose');equip('quarryHammer');equip('splitEmber');check('Removing and re-equipping clears spread counter',!g.itemState.splitEmber);
g=start();equip('quarryHammer');g.ranks.fill(5);g.pass={sambal:5,kopi:5,nasi:5,kemboja:5,pelita:5,guli:5};rt.openLevelUp();const upgrade=[...doc.querySelectorAll('#ups button')].find(b=>b.textContent.includes('Teh Tarik'));check('Speed upgrade is offered',!!upgrade);upgrade.click();check('Passive and equipment speed resolve from base',Math.abs(g.st.spd-.99)<.0001);equip('riverNeedle');check('Replacement retains passive speed without compounding',Math.abs(g.st.spd-1.1)<.0001);
g=start();Object.assign(g.p,{x:2400,y:1300});step();click('eventStart');for(const e of [...g.enemies])if(e.encounter==='rescue')rt.kill(e);g.gems=[];step();click('eventInteract');finishEscort(g);click('lootSkip');check('Skip consumes reward without equipment',g.rewards[0].consumed&&g.equipment.weapon===null);step();check('Skipped reward never reopens',doc.getElementById('lootPanel').hidden);
g=start();rt.togglePause();doc.getElementById('equipmentButton').click();check('Inspection cannot unpause a paused run',g.paused&&doc.getElementById('lootPanel').hidden);rt.togglePause();equip('quarryHammer');rt.raid.enter();check('Equipment remains active inside raid',!!g.raid&&g.equipment.weapon==='quarryHammer'&&g.st.spd===.9);rt.toMenu();check('Menu clears equipment and encounter UI',doc.getElementById('equipmentButton').hidden&&doc.getElementById('encounterPrompt').hidden&&doc.getElementById('lootPanel').hidden);
}
async function responsive(){
for(const width of [320,390]){
frame.style.width=width+'px';await new Promise(r=>setTimeout(r,150));let g=start();Object.assign(g.p,{x:2400,y:1300});step();
const map=doc.getElementById('worldMap'),quest=doc.getElementById('questToggle'),panel=doc.getElementById('questPrompts');
check(width+'px navigation starts as two compact controls',!map.querySelector('details').open&&
  map.querySelector('summary').contains(doc.getElementById('objectiveGps'))&&quest.offsetHeight>=44&&!panel.getClientRects().length);
quest.click();click('eventStart');step();
check(width+'px accepting a quest folds away its card',quest.getAttribute('aria-expanded')==='false'&&!panel.getClientRects().length);
quest.click();
check(width+'px expanded quest clears the player',panel.getBoundingClientRect().top>frame.contentWindow.innerHeight/2+12);
check(width+'px event has no horizontal overflow',doc.documentElement.scrollWidth<=width);check(width+'px event touch targets are at least 44px',[...doc.querySelectorAll('#encounterPrompt button, #eventDetails summary')].filter(b=>b.getClientRects().length).every(b=>b.getBoundingClientRect().height>=44));for(const e of [...g.enemies])if(e.encounter==='rescue')rt.kill(e);g.gems=[];step();click('eventInteract');finishEscort(g);check(width+'px comparison has no horizontal overflow',doc.documentElement.scrollWidth<=width);const buttons=[...doc.querySelectorAll('#lootPanel button')].filter(b=>!b.hidden);check(width+'px reward touch targets are at least 44px',buttons.every(b=>b.getBoundingClientRect().height>=44));buttons.at(-1).focus();frame.contentWindow.dispatchEvent(new frame.contentWindow.KeyboardEvent('keydown',{code:'Tab',key:'Tab',bubbles:true}));check(width+'px keyboard focus wraps to first choice',doc.activeElement===buttons[0]);buttons[0].focus();frame.contentWindow.dispatchEvent(new frame.contentWindow.KeyboardEvent('keydown',{code:'Tab',key:'Tab',shiftKey:true,bubbles:true}));check(width+'px reverse focus stays in modal',doc.activeElement===buttons.at(-1));buttons[0].click();click('equipmentButton');check(width+'px equipped inspection fits',doc.documentElement.scrollWidth<=width);click('lootClose');}
frame.style.width='100%';
}
const preview=document.createElement('div');preview.style.margin='12px 0';$('game').before(preview);
for(const mode of ['active','elite','reward','equipped']){const b=document.createElement('button');b.textContent='Preview '+mode;b.onclick=()=>{frame.style.width='100%';const g=start();Object.assign(g.p,{x:2400,y:1300});step();doc.getElementById('eventStart').click();if(mode==='elite'){const e=g.enemies.find(e=>e.elite);Object.assign(g.p,{x:e.x+150,y:e.y});e.skillT=0;step();}if(mode==='reward'||mode==='equipped'){for(const e of [...g.enemies])if(e.encounter==='rescue')rt.kill(e);g.gems=[];step();doc.getElementById('eventInteract').click();finishEscort(g);if(mode==='equipped'){doc.querySelector('#lootChoices button').click();doc.getElementById('equipmentButton').click();}}g.paused=true;step();};preview.append(b);}
