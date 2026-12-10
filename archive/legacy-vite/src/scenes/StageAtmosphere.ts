import * as THREE from 'three';
import {STAGE_SCENES} from '../content/stage-scenes';
import type {World} from '../content/world.js';
import type {SceneryActor} from './ScenerySprites';
import {GROUND_DEPTH} from './SpellRibbons';

const AMBER=0xf5aa52;

type Emitter = {actor:SceneryActor;phase:number};
export type SceneryView = (x:number,y:number,width:number,height:number)=>boolean;

function hazeTexture(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d')!;
  const haze=ctx.createRadialGradient(32,32,0,32,32,31);
  haze.addColorStop(0,'rgba(255,255,255,1)');
  haze.addColorStop(.37,'rgba(255,255,255,.46)');
  haze.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=haze;ctx.fillRect(0,0,64,64);
  return new THREE.CanvasTexture(canvas);
}

export class StageAtmosphere{
  readonly group=new THREE.Group();
  private pennants:THREE.Mesh[]=[];
  private mist:(Emitter&{sprites:THREE.Sprite[];x:number;y:number;z:number})[]=[];
  private lamps:(Emitter&{sprite:THREE.Sprite})[]=[];
  private haze=hazeTexture();

  constructor(world:World,scenery:readonly SceneryActor[]){
    this.group.name='stage-atmosphere';
    const wood=new THREE.MeshStandardMaterial({color:0x73553a});
    const cable=new THREE.MeshStandardMaterial({color:0x8e795a});
    const cloth=new Map<number,THREE.MeshStandardMaterial>();
    for(const scene of STAGE_SCENES[world.id]){
      if(!scene.flags||!scene.palette?.length)continue;
      const [ax,ay,bx,by]=scene.flags;
      const startX=scene.x+ax,startY=scene.y+ay,endX=scene.x+bx,endY=scene.y+by;
      const span=Math.hypot(endX-startX,endY-startY);
      const sag=Math.min(27,span*.073);
      const a=new THREE.Vector3(startX,118+world.elevationAt(startX,startY),startY*GROUND_DEPTH);
      const b=new THREE.Vector3(endX,118+world.elevationAt(endX,endY),endY*GROUND_DEPTH);
      const anchor=(t:number)=>a.clone().lerp(b,t).add(new THREE.Vector3(0,-Math.sin(Math.PI*t)*sag,0));
      const curve=new THREE.CatmullRomCurve3(Array.from({length:13},(_,i)=>anchor(i/12)));
      this.group.add(new THREE.Mesh(new THREE.TubeGeometry(curve,24,.85,4),cable));
      for(const end of [a,b]){
        const post=new THREE.Mesh(new THREE.CylinderGeometry(2.4,3.6,124,6),wood);
        post.position.copy(end).y-=58;
        this.group.add(post);
      }
      const count=Math.max(4,Math.floor(span/27));
      for(let i=0;i<count;i++){
        const color=scene.palette[i%scene.palette.length];
        if(!cloth.has(color))cloth.set(color,new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide}));
        const points=new THREE.BufferGeometry();
        points.setAttribute('position',new THREE.Float32BufferAttribute([-7,0,0,8,0,0,2,-17,2],3));
        points.computeVertexNormals();
        const flag=new THREE.Mesh(points,cloth.get(color));
        flag.position.copy(anchor((i+.5)/count));
        this.pennants.push(flag);this.group.add(flag);
      }
    }
    if(!this.pennants.length){wood.dispose();cable.dispose()}

    for(const actor of scenery){
      const source=actor.emitter;
      if(!source)continue;
      const phase=actor.x*.043+actor.y*.027;
      const x=actor.x+actor.width*(source.u-(actor.originX??.5));
      // In the 45-degree view, equal height and depth offsets bring an
      // emitter forward of the sprite without moving its painted attachment.
      const y=world.elevationAt(actor.x,actor.y)+actor.height*(source.v+actor.originY-1)*GROUND_DEPTH+24;
      const z=actor.y*GROUND_DEPTH+24;
      if(source.kind==='lantern'){
        const sprite=new THREE.Sprite(new THREE.SpriteMaterial({
          map:this.haze,color:AMBER,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending
        }));
        sprite.renderOrder=22;
        sprite.position.set(x,y,z);
        sprite.scale.setScalar(actor.width*.36);
        this.group.add(sprite);
        this.lamps.push({actor,sprite,phase});
      }else{
        const sprites=Array.from({length:3},()=>{
          const sprite=new THREE.Sprite(new THREE.SpriteMaterial({
            map:this.haze,color:0xe0dac0,transparent:true,depthWrite:false
          }));
          sprite.renderOrder=22;
          this.group.add(sprite);
          return sprite;
        });
        this.mist.push({actor,sprites,x,y,z,phase:phase-Math.floor(phase)});
      }
    }
  }

  draw(time:number,reduced:boolean,raid:boolean,inView?:SceneryView){
    this.group.visible=!raid;
    if(raid)return;
    const t=reduced?0:time;
    for(const [index,flag] of this.pennants.entries()){
      flag.rotation.x=.25+.39*Math.sin(t*2.1+index*.47);
      flag.rotation.y=.20*Math.cos(t*1.7+index*.58);
      flag.rotation.z=.13*Math.sin(t*1.4+index*.25);
    }
    for(const {actor,sprite,phase} of this.lamps){
      sprite.visible=inView?.(actor.x,actor.y,actor.width,actor.height)??true;
      if(sprite.visible)sprite.material.opacity=.30+.085*Math.sin(phase+t*1.8);
    }
    for(const {actor,sprites,x,y,z,phase} of this.mist){
      const visible=inView?.(actor.x,actor.y,actor.width+30,actor.height+90)??true;
      for(let n=0;n<sprites.length;n++){
        const sprite=sprites[n];
        sprite.visible=visible;
        if(!visible)continue;
        const step=(t*.45+phase+n/sprites.length)%1;
        sprite.position.set(x+25*step*step,y+step*69,z);
        sprite.scale.set(10+step*34,14+step*29,1);
        sprite.material.opacity=.29*Math.sin(Math.PI*step);
      }
    }
  }

  dispose(){
    this.group.removeFromParent();
    const materials=new Set<THREE.Material>();
    this.group.traverse(object=>{
      if(object instanceof THREE.Mesh)object.geometry.dispose();
      if(object instanceof THREE.Mesh||object instanceof THREE.Sprite)materials.add(object.material);
    });
    for(const material of materials)material.dispose();
    this.haze.dispose();
  }
}
