import {TERRAIN_LOOKS} from './terrain-paint';
import {heroArt,HERO_MOTION_ROWS,NOK_FLYING_KNEE_URL} from '../content/hero-art.js';
import {HUNTING_ATLAS} from '../content/hunting-monsters.js';
import {BOSS_ESCORT_ATLAS} from '../content/boss-escorts.js';
import {WAVE_MONSTER_ATLAS} from '../content/wave-monsters.js';
import {NIGHT_ATLAS} from '../content/night-foes.js';
import {FOLKLORE_ATLAS,FOLKLORE_COMPANION_ATLAS,FOLKLORE_THIRD_ATLAS,FOLKLORE_FOURTH_ATLAS} from '../content/folklore-monsters.js';

export type Frame = {
  image: HTMLImageElement;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

export type SpriteBend = {
  strength: number;
  pin: number;
  tip: number;
  span?: readonly [left:number,right:number];
};

export type Actor = {
  x: number;
  y: number;
  key: string;
  frame: Frame;
  width: number;
  height: number;
  originX?: number;
  originY: number;
  rotation: number;
  tint: number;
  ground?: boolean;
  flash?: boolean;
  flipX?: boolean;
  bend?: SpriteBend;
  alpha: number;
};

type Sheet = {image: HTMLImageElement; cols: number; rows: number; frames: Map<string, Frame>};
const terrainUrls=import.meta.glob<string>('../../assets/terrain/*.webp',{eager:true,query:'?url',import:'default'});
const effectUrls=import.meta.glob<string>('../../assets/hero-effect-sprites/*.webp',{eager:true,query:'?url',import:'default'});
const effectUrl=(id:string)=>effectUrls['../../assets/hero-effect-sprites/'+id+'.webp'];
const coreHeroes=Object.keys(heroArt).filter(id=>heroArt[id].idleIndex!==undefined);
const heroSprite:Partial<Record<string,[string,string,number?,number?]>>={
  nok:['nok-flying-knee',NOK_FLYING_KNEE_URL,8,2],
  nadi:['nadi-buddha-lotus',new URL('../../assets/nadi-buddha-lotus.webp',import.meta.url).href]
};
const liaExtras={
  'lia-smoke':new URL('../../assets/lia-smoke.svg',import.meta.url).href,
  'lia-blade-wheel':new URL('../../assets/lia-blade-wheel.png',import.meta.url).href
};

export class SpriteAssets {
  private sheets=new Map<string,Sheet>();
  private pendingSheets=new Map<string,Promise<void>>();
  private pending=new Map<string,Promise<void>>();
  private readyStages=new Set<string>();

  load(key:string,url:string,cols=1,rows=1,priority?:'low'):Promise<void>{
    if(this.sheets.has(key))return Promise.resolve();
    const pending=this.pendingSheets.get(key);
    if(pending)return pending;
    const image=new Image();
    if(priority)image.fetchPriority=priority;
    image.src=url;
    const request=image.decode().then(()=>{
      this.sheets.set(key,{image,cols,rows,frames:new Map()});
    }).finally(()=>this.pendingSheets.delete(key));
    this.pendingSheets.set(key,request);
    return request;
  }

  boot(){
    return Promise.all([
      this.load('actors',new URL('../../assets/survivors-atlas.png',import.meta.url).href,4,4),
      this.load('hero-directions',new URL('../../assets/heroes-directions.png',import.meta.url).href,8,5),
      this.load('rice-paddies',new URL('../../assets/malaysia-rice-paddies.webp',import.meta.url).href,2,2),
      this.load('river-current',new URL('../../assets/river-current.webp',import.meta.url).href),
      this.load('kampung-timber-bridge',new URL('../../assets/kampung-timber-bridge.webp',import.meta.url).href),
      this.load('malaysia-landmarks',new URL('../../assets/malaysia-landmarks.webp',import.meta.url).href,3,3),
      this.load('kampung-buildings',new URL('../../assets/kampung-buildings.png',import.meta.url).href,2,2),
      this.load('regional-foliage',new URL('../../assets/regional-foliage.webp',import.meta.url).href,4,3),
      this.load('region-props',new URL('../../assets/region-props.png',import.meta.url).href,3,2),
      this.load('regional-byways',new URL('../../assets/regional-byways.webp',import.meta.url).href,5,2),
      this.load('stage-scene-props',new URL('../../assets/stage-scene-props.webp',import.meta.url).href,4,4),
      this.load('malaysia-scenery',new URL('../../assets/malaysia-scenery.webp',import.meta.url).href,3,3),
      this.load('malaysia-buildings',new URL('../../assets/malaysia-buildings.webp',import.meta.url).href,4,2),
      this.load('briarback-thorns',new URL('../../assets/briarback-thorns.webp',import.meta.url).href,2,1),
      this.load('shrines',new URL('../../assets/shrines.webp',import.meta.url).href,7,3),
      this.load('campaign-pickups',new URL('../../assets/campaign-pickups.webp',import.meta.url).href,4,2),
      this.load('quest-props',new URL('../../assets/malaysia-quest-props.webp',import.meta.url).href,4,3),
      this.load('regional-workers',new URL('../../assets/regional-workers.webp',import.meta.url).href,3,8),
      this.load(NIGHT_ATLAS,new URL('../../assets/malaysia-night-foes.webp',import.meta.url).href,4,6),
      this.load(WAVE_MONSTER_ATLAS,new URL('../../assets/malaysia-wave-monsters.webp',import.meta.url).href,4,4),
      this.load(BOSS_ESCORT_ATLAS,new URL('../../assets/malaysia-boss-escorts.webp',import.meta.url).href,4,4),
      this.load(HUNTING_ATLAS,new URL('../../assets/malaysia-hunting-monsters.webp',import.meta.url).href,4,4),
      this.load('classic-ghost-motion',new URL('../../assets/classic-ghost-motion.webp',import.meta.url).href,4,4),
      this.load('penanggal-pair',new URL('../../assets/penanggal-pair.webp',import.meta.url).href,2,1),
      this.load('traveller',new URL('../../assets/johor-traveller-motion.webp',import.meta.url).href,3,1),
      this.load('malaysia-monsters',new URL('../../assets/malaysia-monsters-motion.webp',import.meta.url).href,3,9),
      this.load(FOLKLORE_ATLAS,new URL('../../assets/malaysia-folklore.webp',import.meta.url).href,5,2),
      this.load(FOLKLORE_COMPANION_ATLAS,new URL('../../assets/malaysia-folklore-companion.webp',import.meta.url).href,3,3),
      this.load(FOLKLORE_THIRD_ATLAS,new URL('../../assets/malaysia-folklore-third.webp',import.meta.url).href,3,3),
      this.load(FOLKLORE_FOURTH_ATLAS,new URL('../../assets/malaysia-folklore-fourth.webp',import.meta.url).href,3,3),
      this.prepareStage('johor'),this.prepareHero('ustaz')
    ]);
  }

  isStagePrepared(id:string){return this.readyStages.has(id)}

  async prepareStage(id:string){
    if(this.isStagePrepared(id))return;
    const {ground,path,paving,shoulder}=TERRAIN_LOOKS[id];
    const tiles=new Set(['ground-detail','harbour-timber',...ground,path,paving,shoulder]);
    const requests=Array.from(tiles,key=>this.load(key,terrainUrls['../../assets/terrain/'+key+'.webp']));
    if(id==='kl')requests.push(this.load('kl-buildings',new URL('../../assets/kl-buildings.webp',import.meta.url).href,3,2));
    if(id==='selangor')requests.push(
      this.load('klang-warehouse',new URL('../../assets/klang-warehouse.webp',import.meta.url).href),
      this.load('mooring-wraith',new URL('../../assets/mooring-wraith.webp',import.meta.url).href,3,1)
    );
    if(id==='penang'||id==='kelantan')requests.push(
      this.load('regional-workstations',new URL('../../assets/regional-workstations.webp',import.meta.url).href,2,1)
    );
    await Promise.all(requests);
    this.readyStages.add(id);
  }

  prepareRaid(){
    return Promise.all([
      this.load('raya-portal',new URL('../../assets/hantu-raya-portal.webp',import.meta.url).href,1,1,'low'),
      this.load('raya-lair',new URL('../../assets/hantu-raya-lair.webp',import.meta.url).href,1,1,'low')
    ]);
  }

  prepareTestArt(){
    return Promise.all([
      ...Object.keys(TERRAIN_LOOKS).map(id=>this.prepareStage(id)),
      ...coreHeroes.map(id=>this.prepareHero(id)),this.prepareRaid()
    ]);
  }

  has(key:string){return this.sheets.has(key)}

  image(key:string){return this.sheets.get(key)!.image}

  frame(key:string,index:number):Frame{
    const {image,cols,rows,frames}=this.sheets.get(key)!;
    const name=String(index);
    const cached=frames.get(name);
    if(cached)return cached;
    const col=index%cols,row=Math.floor(index/cols);
    const x=Math.round(col*image.width/cols),y=Math.round(row*image.height/rows);
    const frame={image,name,x,y,width:Math.round((col+1)*image.width/cols)-x,height:Math.round((row+1)*image.height/rows)-y};
    frames.set(name,frame);
    return frame;
  }

  hasEffects(id:string){return this.sheets.has('hero-effects-'+id)}

  previewEffect(id:string,slot:number,beat:number){
    if(id==='dani'&&slot>0)return this.sheets.has('gold-sultan-preview')?this.frame('gold-sultan-preview',slot-1):undefined;
    if(id==='nadi'&&slot===4)return this.frame('nadi-buddha-lotus',0);
    if(this.hasEffects(id))return this.frame('hero-effects-'+id,slot*4+beat);
  }

  isHeroPrepared(id:string){
    const special=heroSprite[id];
    return this.has('hero-motion-'+id)&&this.has('hero-skills-'+id)&&(!special||this.has(special[0]))&&
      (id!=='lia'||Object.keys(liaExtras).every(key=>this.has(key)));
  }

  prepareHero(id:string):Promise<void>{
    const art=heroArt[id];
    if(!art)return Promise.reject(new Error('Unknown hero artwork: '+id));
    const pending=this.pending.get(id);
    if(pending)return pending;
    const special=heroSprite[id];
    const required=[
      this.load('hero-motion-'+id,art.motion,8,HERO_MOTION_ROWS),
      this.load('hero-skills-'+id,art.skills,8,8),
      ...(special?[this.load(...special)]:[]),
      ...(id==='lia'?Object.entries(liaExtras).map(([key,url])=>this.load(key,url)):[])
    ];
    const effect=effectUrl(id);
    const request=Promise.allSettled([
      ...required,
      // The scene draws procedural effects when an optional sheet is absent.
      ...(effect?[this.load('hero-effects-'+id,effect,4,5)]:[]),
      ...(id==='dani'?[this.load('gold-sultan-preview',new URL('../../assets/gold-sultan-preview.webp',import.meta.url).href,4,1)]:[])
    ]).then(results=>{
      const failure=results.slice(0,required.length).find(result=>result.status==='rejected');
      if(failure)throw failure.reason;
    }).finally(()=>this.pending.delete(id));
    this.pending.set(id,request);
    return request;
  }

  retainHeroes(keep:Set<string>,release:(key:string)=>void){
    for(const id of Object.keys(heroArt)){
      if(keep.has(id)||this.pending.has(id))continue;
      const effectKey='hero-effects-'+id;
      release(effectKey);
      if(id==='lia')for(const key of Object.keys(liaExtras))if(this.sheets.delete(key))release(key);
      if(id==='dani')this.sheets.delete('gold-sultan-preview');
      if(coreHeroes.includes(id))continue;
      this.sheets.delete(effectKey);
      for(const kind of ['motion','skills']){
        const key='hero-'+kind+'-'+id;
        if(this.sheets.delete(key))release(key);
      }
    }
  }
}
