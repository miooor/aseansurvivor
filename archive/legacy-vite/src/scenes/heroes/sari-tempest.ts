import * as THREE from 'three';
import type {Enemy,Point,RunState} from '../../game/runtime.js';
import {GROUND_DEPTH, type Knot, type SpellRibbons} from '../SpellRibbons';
import {KERIS_TILE,paintTempestKeris} from './keris-art';

type Flight = NonNullable<NonNullable<RunState['sea']>['kerisFlight']>;
type Blade = Flight['blades'][number];
type TrailPoint = {age:number; point:Knot};
type BladeSprite = {
  mesh:THREE.Sprite;
  trail:TrailPoint[];
  phase?:Blade['phase'];
  launchEnded:number;
};
const GOLD=0xffc281, STEEL=0xe8e9ff, VIOLET=0xab79d3;
const saturate=(x:number)=>Math.max(0,Math.min(1,x));

function bladeAngle(blade:Blade,reduced:boolean) {
  const heading=Math.atan2(Math.sin(blade.angle),Math.cos(blade.angle));
  if(blade.phase==='hover')return blade.target?Math.PI-.22*Math.cos(heading):.35*Math.cos(heading);
  if(blade.phase==='dive')return Math.PI+Math.cos(heading)*(reduced ? .2 : .5);
  if(blade.phase==='bank'){
    if(reduced)return -heading-Math.PI/2;
    const curl=saturate(blade.elapsed/.24);
    return Math.PI+Math.sign(Math.cos(heading))*Math.PI*.76*curl;
  }
  return -heading-Math.PI/2;
}

function aimMark(batch:SpellRibbons,target:Enemy,alpha:number) {
  const radius=Math.min(34,target.r+7);
  // Open side marks leave the target and the floor tell readable.
  for(const sign of [-1,1]){
    const x=target.x+sign*radius,{y}=target;
    batch.strip([[x-sign*8,y-8,-5],[x,y,-5],[x-sign*8,y+8,-5]],2.3,VIOLET,alpha,false);
  }
}

export class SariTempest {
  readonly group=new THREE.Group();
  private blades:BladeSprite[]=[];
  private flight?:Flight;
  private texture:THREE.CanvasTexture;
  private marked=new Set<Enemy>();

  constructor(){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=KERIS_TILE*2;
    const ctx=canvas.getContext('2d')!;
    ctx.translate(KERIS_TILE,KERIS_TILE);
    ctx.scale(2,2);
    paintTempestKeris(ctx);
    this.texture=new THREE.CanvasTexture(canvas);
    this.texture.colorSpace=THREE.SRGBColorSpace;
    this.group.name='sari-keris-tempest';
  }

  private makeBlade(id:number):BladeSprite {
    const material=new THREE.SpriteMaterial({map:this.texture,depthWrite:false});
    const mesh=new THREE.Sprite(material);
    mesh.name='sari-tempest-blade-'+id;
    mesh.renderOrder=22;
    this.group.add(mesh);
    return {mesh,trail:[],launchEnded:-Infinity};
  }

  draw(flight:Flight|null|undefined,batch:SpellRibbons,reduced:boolean){
    if(flight!==this.flight){
      for(const sprite of this.blades){
        sprite.trail.length=0;
        sprite.phase=undefined;
        sprite.launchEnded=-Infinity;
      }
      this.flight=flight??undefined;
    }
    this.group.visible=!!flight;
    if(!flight)return;
    this.marked.clear();
    const fade=saturate((flight.duration-flight.age)/.25);
    for(const blade of flight.blades){
      const sprite=this.blades[blade.id]??(this.blades[blade.id]=this.makeBlade(blade.id));
      const {mesh,trail}=sprite;
      const rising=blade.phase==='launch';
      if(sprite.phase==='launch'&&!rising)sprite.launchEnded=flight.age;
      const crown=rising?1:saturate(1-(flight.age-sprite.launchEnded)/.2);
      const side=2*blade.id/Math.max(1,flight.blades.length-1)-1;
      const spread=side*56*crown;
      const lift=blade.height+crown*(reduced?62:91+18*Math.sin(blade.angle)-Math.abs(side)*12);
      const x=blade.x+spread;
      const scale=rising
        ? .72+.28*saturate((blade.height-24)/68)
        : blade.phase==='bank'&&!reduced ? 1-.16*Math.sin(Math.PI*saturate(blade.elapsed/.26)) : 1;
      mesh.visible=true;
      mesh.position.set(x,batch.elevationAt(blade.x,blade.y)+lift,blade.y*GROUND_DEPTH);
      mesh.scale.set(KERIS_TILE*.84*scale,KERIS_TILE*.84,1);
      mesh.material.rotation=rising ? -.60*side : bladeAngle(blade,reduced);
      mesh.material.opacity=fade*(rising?saturate((blade.height-24)/25):1);

      const airborne=blade.phase==='travel'||blade.phase==='bank'||blade.phase==='dive';
      if(reduced||!airborne||blade.phase!==sprite.phase)trail.length=0;
      sprite.phase=blade.phase;
      if(!reduced&&airborne){
        const last=trail.at(-1);
        if(!last||flight.age-last.age>=.024){
          trail.push({age:flight.age,point:[x,blade.y,lift-8]});
        }
        while(trail[0]&&flight.age-trail[0].age>.12)trail.shift();
        if(trail.length>1){
          const path=[...trail.map(sample=>sample.point),[x,blade.y,lift-8] as Knot];
          batch.strip(path,blade.phase==='dive'?7:4.5,VIOLET,.63*fade);
          batch.strip(path,1.7,STEEL,.68*fade);
        }
      }

      const target=blade.target;
      if(target&&!target.dead&&(blade.phase==='hover'||blade.phase==='dive')&&!this.marked.has(target)){
        aimMark(batch,target,fade*(target.boss ? .48 : .82));
        this.marked.add(target);
      }
    }
    for(let i=flight.blades.length;i<this.blades.length;i++)this.blades[i].mesh.visible=false;
  }

  dispose(){
    for(const {mesh} of this.blades)mesh.material.dispose();
    this.texture.dispose();
  }
}

export function drawTempestCrown(batch:SpellRibbons,p:Point,age:number,reduced:boolean){
  const alpha=saturate(1-age/.36)*.72;
  if(!alpha)return;
  const radius=reduced?72:58+36*saturate(age/.28);
  for(let part=0;part<5;part++){
    const arc:Knot[]=Array.from({length:9},(_,i)=>{
      const a=(part+i/12)*Math.PI*2/5;
      return [p.x+radius*Math.cos(a),p.y+radius*Math.sin(a),-5];
    });
    batch.strip(arc,3,GOLD,alpha,false);
  }
}

export function drawTempestImpact(batch:SpellRibbons,p:Point,angle:number,radius:number,life:number,reduced:boolean){
  const radiusCap=Math.min(55,radius);
  const point=(forward:number,side:number,lift=0):Knot=>[
    p.x+Math.cos(angle)*forward-Math.sin(angle)*side,
    p.y+Math.sin(angle)*forward+Math.cos(angle)*side,lift
  ];
  const alpha=saturate(life);
  const rise=reduced?.72:1.14-.42*alpha;
  const cut=[point(-radiusCap*.62,0,32*rise),point(-8,0,19*rise),point(radiusCap*.52,0,0)];
  batch.strip(cut,reduced?5:10,VIOLET,alpha);
  batch.strip(cut,3,STEEL,alpha);
  for(const side of [-1,1]){
    const edge=radiusCap*rise;
    batch.strip([point(-edge*.55,side*edge*.24),point(-edge*.19,side*edge*.63),point(edge*.35,side*edge*.72)],
      3,GOLD,alpha*.88,false);
    if(!reduced){
      batch.strip([point(edge*.28,side*edge*.35,12),point(edge*.52,side*edge*.62,20+edge*.25)],2.5,STEEL,alpha);
    }
  }
}
