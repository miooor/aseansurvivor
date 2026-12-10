import {HALF,WORLD_SIZE} from '../src/content/world.js';
import {STAGE_PROPS} from '../src/content/stage-scenes.ts';
import {sceneryPose} from '../src/scenes/ScenerySprites.ts';

// A 1,440-unit sector is close to a playfield view. Sample the terrain so
// open water and other mostly inaccessible sectors can remain sparse.
const SECTORS=6;
const SAMPLES=5;
const SIZE=WORLD_SIZE/SECTORS;

function sparseSectors(world,scenery){
  const counts=new Uint16Array(SECTORS*SECTORS);
  for(const actor of scenery){
    const col=Math.floor((actor.x+HALF)/SIZE),row=Math.floor((actor.y+HALF)/SIZE);
    if(col>=0&&col<SECTORS&&row>=0&&row<SECTORS&&actor.alpha>0)counts[row*SECTORS+col]++;
  }

  const sparse=[];
  for(let row=0;row<SECTORS;row++)for(let col=0;col<SECTORS;col++){
    const count=counts[row*SECTORS+col];
    if(count>=3)continue;
    const left=-HALF+col*SIZE,top=-HALF+row*SIZE;
    let walkable=0;
    for(let j=0;j<SAMPLES;j++)for(let i=0;i<SAMPLES;i++){
      const x=left+(i+.5)*SIZE/SAMPLES,y=top+(j+.5)*SIZE/SAMPLES;
      if(world.walkable(x,y,32))walkable++;
    }
    if(walkable>SAMPLES*SAMPLES/2)sparse.push({x:left+SIZE/2,y:top+SIZE/2,count});
  }
  return sparse;
}

export function checkStagePopulation(world,scenery,sampanFrame){
  const sparse=sparseSectors(world,scenery);
  const props=scenery.filter(actor=>actor.key==='stage-scene-props'&&actor.alpha>0);
  const bareLandmarks=world.landmarks.filter(site=>!props.some(actor=>
    Math.hypot(actor.x-site.x,actor.y-site.y)<=550
  )).map(site=>site.name);
  const invalidPlacements=[];
  for(const {population,key,frame,x,y,width,motion} of scenery){
    if(!population)continue;
    const radius=Math.max(14,width*.25);
    const floating=key==='stage-scene-props'&&Number(frame.name)===sampanFrame;
    const valid=floating
      ?motion==='bob'&&world.waters.some(bank=>
        x-width*.45>=bank.x&&x+width*.45<=bank.x+bank.w&&y-28>=bank.y&&y+28<=bank.y+bank.h)
      :world.walkable(x,y,radius)&&world.clearOfRoads({x:x-radius,y:y-radius,w:radius*2,h:radius*2});
    if(!valid)invalidPlacements.push({key,frame:frame.name,x,y});
  }
  return {pass:[sparse,bareLandmarks,invalidPlacements].every(list=>list.length===0),
    sparse,bareLandmarks,invalidPlacements};
}

const poseOf=({x,y,width,height,rotation,originX,originY})=>[x,y,width,height,rotation,originX,originY];
const samePose=(a,b)=>a.length===b.length&&a.every((value,i)=>value===b[i]);
const samples=[0,1.25,2.5,3.75,5];
const changesPose=actor=>{
  const first=poseOf(sceneryPose(actor,samples[0]));
  return samples.slice(1).some(time=>!samePose(poseOf(sceneryPose(actor,time)),first));
};
const fabricFrames=[STAGE_PROPS.batik,STAGE_PROPS.nets,STAGE_PROPS.kites];
const solidFrames=[STAGE_PROPS.cargo,STAGE_PROPS.pottery,STAGE_PROPS.ore,STAGE_PROPS.boatRibs,STAGE_PROPS.rope];
const emitterKinds=new Map([
  [STAGE_PROPS.cart,'steam'],[STAGE_PROPS.tea,'steam'],
  [STAGE_PROPS.ore,'lantern'],[STAGE_PROPS.sign,'lantern']
]);
const hasBend=({bend})=>bend?.strength>0&&bend.pin!==bend.tip&&
  [bend.pin,bend.tip].every(value=>value>=0&&value<=1);

function checkEmitters(props,atmosphere,check){
  const sources=props.filter(actor=>emitterKinds.has(Number(actor.frame.name)));
  if(!sources.length)return;
  const effects=new Map([
    ...atmosphere.mist.map(({actor,sprites})=>[actor,sprites]),
    ...atmosphere.lamps.map(({actor,sprite})=>[actor,[sprite]])
  ]);
  const sprites=sources.flatMap(actor=>effects.get(actor)??[]);
  const state=()=>sprites.flatMap(sprite=>[
    ...sprite.position.toArray(),...sprite.scale.toArray(),sprite.material.opacity
  ]);
  atmosphere.draw(0,false,false);
  const start=state();
  atmosphere.draw(1,false,false);
  check('animates effects on newly placed working props',sources.every(actor=>
    actor.emitter?.kind===emitterKinds.get(Number(actor.frame.name))&&effects.has(actor))&&
    sprites.every(sprite=>sprite.visible)&&!samePose(state(),start),{sources:sources.length});
  atmosphere.draw(1,true,false);
  check('freezes working prop effects under reduced motion',samePose(state(),start));
  atmosphere.draw(1,false,false,()=>false);
  check('culls offscreen working prop effects',sprites.length>0&&sprites.every(sprite=>!sprite.visible));
}

export function checkPopulationMotion(rt,stage,index,gameWindow){
  const checks=[];
  const check=(name,pass,details={})=>checks.push({name:stage.name+' '+name,pass,...details});
  const {scene}=rt;
  const {terrain}=scene;
  const g=rt.G;
  const foliage=terrain.scenery.filter(actor=>actor.population&&actor.key==='regional-foliage');
  const plants=foliage.filter(actor=>Number(actor.frame.name)<8);
  const stones=foliage.filter(actor=>Number(actor.frame.name)>=8);
  const stillPlants=plants.filter(actor=>!hasBend(actor));
  check('animates newly placed plants',plants.length>0&&stillPlants.length===0,
    {plants:plants.length,stillPlants:stillPlants.length});
  const props=terrain.scenery.filter(actor=>actor.population&&actor.key==='stage-scene-props');
  const solids=props.filter(actor=>solidFrames.includes(Number(actor.frame.name)));
  check('keeps newly placed stones and heavy props still',stones.length>0&&[...stones,...solids].every(actor=>
    !actor.bend&&samples.every(time=>samePose(poseOf(sceneryPose(actor,time)),poseOf(actor)))),
    {stones:stones.length,props:solids.length});
  check('pins foliage below its moving tips',plants.length>0&&plants.every(actor=>
    actor.bend?.pin>0&&actor.bend.pin<actor.bend.tip&&!changesPose(actor)));
  const fabric=props.filter(actor=>fabricFrames.includes(Number(actor.frame.name)));
  if(fabric.length)check('pins newly placed fabric to its display where used',fabric.every(actor=>
    hasBend(actor)&&actor.bend.span&&actor.bend.span[0]<actor.bend.span[1]&&!changesPose(actor)),{props:fabric.length});
  const boats=props.filter(actor=>Number(actor.frame.name)===STAGE_PROPS.sampan);
  if(boats.length)check('keeps bobbing sampans within their water',boats.every(actor=>
    changesPose(actor)&&samples.every(time=>{
      const {x,y,width}=sceneryPose(actor,time);
      return g.world.waters.some(bank=>x-width*.45>=bank.x&&x+width*.45<=bank.x+bank.w&&
        y>=bank.y&&y<=bank.y+bank.h);
    })),{boats:boats.length});
  checkEmitters(props,terrain.atmosphere,check);

  const plant=plants.find(actor=>Math.abs(actor.x)>HALF/2&&g.world.walkable(actor.x,actor.y,24));
  if(!plant){
    check('submits an outer-map plant to the atlas',false);
    return checks;
  }
  function draw(){
    scene.drawTerrain();
    const sheet=terrain.actors.group.getObjectByName(plant.key);
    if(!sheet?.visible)return;
    const {geometry}=sheet;
    const pose=geometry.getAttribute('pose');
    const bend=geometry.getAttribute('bend');
    const style=geometry.getAttribute('style');
    for(let i=0;i<geometry.instanceCount;i++){
      if(pose.getX(i)!==Math.fround(plant.x)||pose.getY(i)!==Math.fround(plant.y))continue;
      const shadow=terrain.actors.group.children.find(mesh=>mesh.geometry===geometry&&mesh.material.defines.SILHOUETTE);
      return {
        time:sheet.material.uniforms.sceneryTime?.value,
        shadowTime:shadow?.material.uniforms.sceneryTime?.value,
        pin:bend?.getX(i),tip:bend?.getY(i),strength:style.getY(i),
        lift:pose.getZ(i),casts:pose.getW(i)===1
      };
    }
  }
  const reduced=gameWindow.matchMedia('(prefers-reduced-motion: reduce)').matches;
  Object.assign(g.p,{x:plant.x,y:plant.y});
  const start=draw();
  g.auto=false;g.spawnT=g.durianT=999;
  g.t=1.25;
  scene.update(0,50);
  const moving=draw();
  check('submits an outer-map plant with its world anchor and shadow',!!moving&&moving.casts&&moving.lift===0&&
    moving.strength>0&&moving.pin===Math.fround(plant.bend?.pin)&&moving.tip===Math.fround(plant.bend?.tip),
    {x:plant.x,y:plant.y});
  check(reduced?'disables ground-cover bending under reduced motion':'drives ground-cover bending with the run clock',
    !!start&&!!moving&&moving.shadowTime===moving.time&&
    (reduced?moving.time<0:start.time===0&&moving.time===g.t&&moving.time>start.time));

  const pauseTime=g.t;
  rt.togglePause();
  scene.update(50,50);
  const paused=draw();
  check('freezes the scenery clock on pause',g.paused&&g.t===pauseTime&&
    !!moving&&!!paused&&paused.time===moving.time);

  // Keep the sampled plant and move the camera several view widths away.
  g.p.x=-Math.sign(plant.x)*HALF/2;
  check('culls offscreen population sprites',!draw());

  rt.newGame('ustaz',index,false,{seed:2});
  Object.assign(rt.G.p,{x:plant.x,y:plant.y});
  scene.update(0,0);
  const reset=draw();
  check('restores the same scenery and initial pose on a fresh run',rt.G.t===0&&
    !!start&&!!reset&&Object.keys(start).every(key=>start[key]===reset[key]));
  return checks;
}
