import {ENCOUNTERS} from './encounters.js';
import {ROUTE_CHALLENGES} from './route-challenges.js';
import {STAGE_PROPS,STAGE_SCENES} from './stage-scenes';
import {HALF,type MapPoint,type MapRect,type World} from './world.js';
import {seededRandom} from '../game/run-random.js';

type Prop = keyof typeof STAGE_PROPS;
type Detail = readonly [art:Prop|number, east:number, south:number, width:number];

const GROUPS = {
  estate:[['cargo',-88,-26,101],['pots',23,44,72],[7,101,-10,105],[4,149,45,81]],
  field:[['rice',-76,-18,109],['cargo',37,16,94],[6,116,-27,102],[7,-145,45,81]],
  pottery:[['pottery',-79,13,104],['pots',27,-18,86],['flowers',101,44,78]],
  tea:[['tea',-79,31,106],['cart',55,-34,125],['pots',133,23,68]],
  textiles:[['batik',-82,-13,117],['cargo',26,30,83],['pots',104,15,74]],
  plaza:[['flowers',-90,1,100],['tea',20,-36,94],['flowers',109,49,84]],
  loading:[['cargo',-86,-18,115],['rope',26,28,87],['sign',114,11,83]],
  quay:[['rope',-97,-17,82],['cargo',11,20,111],['nets',121,-24,121]],
  mooring:[['rope',-92,0,83],['cargo',20,0,92],['nets',132,0,116]],
  dredge:[['ore',-80,-12,137],['cargo',43,38,97],[11,121,-16,103]],
  scree:[[11,-148,39,96],[10,-86,-31,127],[11,37,13,99],[4,134,-32,106]],
  bund:[[6,-150,-22,102],[5,-62,47,109],[6,45,-36,113],[7,152,17,94]],
  nursery:[['seedlings',-81,-24,123],['pots',38,29,83],[7,126,-31,117]],
  reeds:[[7,-146,22,132],[5,-41,-23,121],[7,70,41,113],[8,152,-23,96]],
  slipway:[['boatRibs',-62,-22,182],['rope',75,26,87],['cargo',158,-29,93],['nets',48,-96,112]],
  wau:[['kites',-84,-12,121],['batik',31,43,98],['pots',121,3,76]],
  boat:[['sampan',0,0,182]]
} as const satisfies Record<string,readonly Detail[]>;

type Group = readonly [motif:keyof typeof GROUPS,east:number,south:number,deck?:true];
type Setting = {
  landmarks:Record<string,Group>;
  approaches:readonly Group[];
  cover:readonly number[];
  clearing:readonly [x:number,y:number,radius:number];
};

// Landmark offsets follow their frontage. The other groups dress the roadsides,
// working ground and dry edges between named stops.
const SETTINGS:Record<string,Setting> = {
  johor:{
    landmarks:{grove:['estate',420,60],river:['quay',430,-385],market:['tea',-360,-120],
      timbalan:['plaza',-180,300]},
    approaches:[['estate',-3830,-3750],['field',-1040,-3630],['estate',515,-3060],
      ['quay',1940,-3610],['reeds',3120,-3850],['estate',3870,-2010],['field',-3690,-1130],
      ['tea',-3200,530],['quay',1950,-15],['reeds',3540,540],['field',-3720,2890],
      ['estate',-2330,3700],['bund',-470,3560],['reeds',860,3890],['quay',2190,3820],
      ['boat',1348,-2680]],
    cover:[4,5,7,7,8,9,10],clearing:[-500,2370,500]
  },
  melaka:{
    landmarks:{quay:['quay',220,-370],gate:['tea',380,135],clock:['plaza',382,230],jonker:['textiles',335,310]},
    approaches:[['pottery',-2200,-3820],['pottery',-1240,-3040],['plaza',360,-3590],
      ['tea',1880,-3540],['textiles',3500,-3550],['pottery',-3750,-1710],['plaza',3420,-1600],
      ['quay',-2570,-180],['pottery',-3680,1020],['quay',-956,1830],['tea',3220,430],
      ['pottery',-2900,3400],['quay',-1030,3790],['textiles',1400,3700],['plaza',3950,2510],
      ['boat',-568,-2210]],
    cover:[4,6,8,8,9,9,11],clearing:[2010,-880,490]
  },
  kl:{
    landmarks:{arcade:['tea',-390,-136],depot:['loading',-60,420],rooftop:['plaza',240,120],night:['tea',-300,240]},
    approaches:[['plaza',-3810,-3710],['textiles',-2210,-3320],['tea',-790,-3380],
      ['plaza',1040,-3710],['tea',3650,-2700],['tea',-3870,-1180],['plaza',-3270,355],
      ['plaza',2880,-940],['tea',3800,390],['textiles',-3400,1470],['plaza',-930,2550],
      ['tea',920,3530],['plaza',2440,3650],['tea',3780,3120],['plaza',3480,2100],
      ['plaza',-2150,3910],['plaza',-690,590]],
    cover:[4,8,8,9,9],clearing:[1650,2550,480]
  },
  selangor:{
    landmarks:{'shop-houses':['textiles',240,-300],'batu-bank':['mooring',84,-468],mangroves:['nursery',434,-124],
      'port-lookout':['quay',90,416]},
    approaches:[['quay',-1970,-3650],['textiles',-550,-3610],['quay',1460,-3450],['quay',3310,-3360],
      ['plaza',-3710,-1750],['tea',-2960,30],['reeds',1320,-590],['nursery',3740,-300],
      ['quay',-3520,2390],['textiles',-1790,2920],['reeds',26,2180],['quay',-466,3860],
      ['quay',1610,3670],['reeds',2070,2600],['nursery',3880,2040],['boat',745,-2400]],
    cover:[4,5,7,8,8,9,9],clearing:[-1520,-640,430]
  },
  perak:{
    landmarks:{quarry:['dredge',0,-300],pond:['dredge',-120,-480],ridge:['dredge',236,-340],tt5:['dredge',-474,205]},
    approaches:[['scree',-3770,-3670],['dredge',-2040,-3370],['scree',-340,-3620],
      ['dredge',979,-2950],['scree',-3570,-1380],['dredge',-2700,-269],['bund',-20,-1860],
      ['dredge',3500,-1120],['scree',-3660,1020],['reeds',-2190,2340],['dredge',-708,2940],
      ['bund',775,3830],['scree',2060,3590],['dredge',3910,3440],['scree',3776,770],
      ['scree',-1840,3950]],
    cover:[4,5,8,10,10,11,11],clearing:[980,2370,500]
  },
  penang:{
    landmarks:{boats:['textiles',-444,80],jetty:['mooring',-362,-175,true],
      fishing:['mooring',-396,168,true],warehouse:['quay',120,360]},
    approaches:[['tea',-3870,-4000],['plaza',-1800,-3680],['textiles',-778,-3000],['quay',-193,-2310],
      ['plaza',-3450,-2060],['tea',-2860,-555],['textiles',-3630,380],['quay',-2100,510],
      ['plaza',-3110,1920],['tea',-3850,3280],['textiles',-2180,3820],['quay',-575,3710],
      ['mooring',831,3195,true],['mooring',1820,3170,true],['mooring',3060,3220,true],
      ['mooring',912,-852,true],['boat',1300,2120],['boat',3590,-1820]],
    cover:[4,5,7,8,8,9,11],clearing:[-1910,-2360,490]
  },
  kedah:{
    landmarks:{terrace:['field',-35,428],wind:['field',-162,445],watch:['field',492,76],keriang:['tea',-449,212]},
    approaches:[['field',-3730,-3960],['bund',-1730,-3820],['field',-408,-3120],['field',1540,-3690],
      ['bund',3690,-3480],['field',3640,-1760],['bund',-3740,-872],['field',2420,-609],
      ['bund',3710,1630],['field',-2820,2290],['bund',-3608,3550],['field',-1750,3800],
      ['field',-489,2330],['bund',1006,3560],['field',1810,2420],['scree',3820,3970]],
    cover:[5,6,6,6,7,8,9],clearing:[-700,3030,510]
  },
  pahang:{
    landmarks:{lookout:['mooring',92,360],causeway:['nursery',-120,360],wharf:['quay',383,168],
      'nipah-boardwalk':['nursery',170,412]},
    approaches:[['nursery',-3760,-3720],['reeds',-2050,-3100],['nursery',-620,-3610],['reeds',433,-2840],
      ['nursery',3790,-2020],['reeds',-3740,-1030],['nursery',-2450,-460],['reeds',2240,-670],
      ['nursery',3670,260],['reeds',-3360,1430],['nursery',-935,1960],['reeds',520,2230],
      ['reeds',-1810,3800],['nursery',-155,3880],['reeds',1860,3650],['nursery',3680,3400],
      ['boat',950,-2565],['boat',1156,1960]],
    cover:[4,4,5,7,7,7,8,10],clearing:[2590,2200,510]
  },
  terengganu:{
    landmarks:{shed:['slipway',180,-300],slip:['mooring',-360,-187,true],
      dock:['mooring',335,185,true],'duyong-point':['mooring',-392,194,true]},
    approaches:[['textiles',-1810,-3830],['tea',-168,-3710],['slipway',528,-2920],
      ['reeds',-3830,-1980],['slipway',-2800,-530],['quay',450,-1840],['slipway',-3810,1470],
      ['quay',-128,1300],['slipway',-950,1960],['quay',-2080,2794],['reeds',-3620,3110],
      ['slipway',-320,3690],['reeds',665,3860],['mooring',1650,3290,true],
      ['boat',1360,-720],['boat',2350,2170],['boat',3500,3090]],
    cover:[4,5,7,8,8,9,11],clearing:[-2840,2060,490]
  },
  kelantan:{
    landmarks:{studio:['wau',420,-120],grove:['nursery',410,-110],field:['wau',-384,295],bank:['mooring',-240,420]},
    approaches:[['textiles',-3840,-3870],['wau',-1480,-3820],['field',100,-3330],
      ['bund',1450,-3210],['field',3700,-3350],['wau',3860,-1850],['field',-3650,-128],
      ['tea',-2410,-93],['reeds',3590,1240],['field',-3860,2845],['wau',-2580,3650],
      ['bund',-1060,2410],['field',415,3050],['reeds',1760,3540],['bund',3870,3920]],
    cover:[4,5,5,6,6,7,7,9],clearing:[-1240,3080,510]
  }
};

export type StageDetail = MapPoint & {
  key:'stage-scene-props'|'regional-foliage';
  frame:number;
  width:number;
  tint:number;
};

function footprint(x:number,y:number,width:number){
  return {x:x-width*.3,y:y-width*.15,w:width*.6,h:width*.3};
}

function overlaps(a:MapRect,b:MapRect,pad=0){
  return a.x+a.w+pad>b.x&&a.x-pad<b.x+b.w&&a.y+a.h+pad>b.y&&a.y-pad<b.y+b.h;
}

export function buildStagePopulation(world:World){
  const setting=SETTINGS[world.id];
  const details:StageDetail[]=[];
  const occupied=STAGE_SCENES[world.id].flatMap(scene=>scene.props.map(([,dx,dy,width])=>
    footprint(scene.x+dx,scene.y+dy,width)));
  const open=world.landmarks.map(({x,y})=>({x,y,radius:226}));
  const route=ROUTE_CHALLENGES[world.id as keyof typeof ROUTE_CHALLENGES];
  open.push({...route.entry,radius:225},...route.posts.map(({x,y})=>({x,y,radius:175})));
  if(world.id==='johor'){
    for(const {x,y} of Object.values(ENCOUNTERS))open.push({x,y,radius:270});
  }
  if(world.gangway)open.push({...world.gangway.winch,radius:world.gangway.radius+94});
  if(world.wauLookout)open.push({...world.wauLookout.station,radius:world.wauLookout.radius+80});
  const [cx,cy,radius]=setting.clearing;
  open.push({x:cx,y:cy,radius});
  const fields=world.paddies.map(([x,y])=>({x,y,w:922,h:796}));

  function place(art:Prop|number,x:number,y:number,width:number,deck=false){
    const r=Math.max(24,width*.3),box=footprint(x,y,width);
    if(occupied.some(area=>overlaps(box,area,12)))return;
    if(art==='sampan'){
      if(!world.waters.some(w=>x-width*.47>=w.x&&x+width*.47<=w.x+w.w&&y-32>=w.y&&y+32<=w.y+w.h)||
        world.bridges.some(b=>overlaps(box,b,42))||world.gangway&&overlaps(box,world.gangway,82))return;
    }else{
      if(!world.walkable(x,y,r)||!world.clearOfRoads(box,30))return;
      if(deck){
        if(!world.bridges.some(b=>x-r>=b.x&&x+r<=b.x+b.w&&y-r>=b.y&&y+r<=b.y+b.h))return;
      }else if(world.bridges.some(b=>overlaps(box,b,34)))return;
      if(fields.some(field=>overlaps(box,field,16))||
        world.courts.some(c=>((x-c.x)/(c.rx+r))**2+((y-c.y)/(c.ry+r))**2<1)||
        open.some(p=>Math.hypot(x-p.x,y-p.y)<p.radius+r)||
        world.wauLookout&&overlaps(box,world.wauLookout,100))return;
    }
    occupied.push(box);
    if(typeof art==='number')details.push({x,y,width,key:'regional-foliage',frame:art,tint:0xe5e4d3});
    else details.push({x,y,width,key:'stage-scene-props',frame:STAGE_PROPS[art],tint:0xf8f0df});
  }

  for(const {id,x,y} of world.landmarks){
    const group=setting.landmarks[id];
    if(!group)continue;
    const [motif,east,south,deck]=group;
    for(const [art,dx,dy,width] of GROUPS[motif])place(art,x+east+dx,y+south+dy,width,deck);
  }
  for(const [motif,x,y,deck] of setting.approaches){
    for(const [art,dx,dy,width] of GROUPS[motif])place(art,x+dx,y+dy,width,deck);
  }

  // Scatter low cover between the authored groups independently of the run seed.
  // The broad stagger and small pairs leave bare ground between patches.
  const seed=[...world.id].reduce((hash,ch)=>Math.imul(hash,31)+ch.charCodeAt(0),27);
  const random=seededRandom(seed);
  const spacing=world.id==='kl'?420:360;
  for(let row=0,y=-HALF+spacing/2;y<HALF;row++,y+=spacing){
    for(let x=-HALF+spacing/2+(row%2)*spacing*.4;x<HALF;x+=spacing){
      const px=x+(random()-.5)*spacing*.78,py=y+(random()-.5)*spacing*.78;
      const frame=setting.cover[Math.floor(random()*setting.cover.length)];
      place(frame,px,py,42+random()*43);
      if(random()<.44){
        const angle=random()*Math.PI*2;
        const detail=setting.cover[Math.floor(random()*setting.cover.length)];
        place(detail,px+Math.cos(angle)*91,py+Math.sin(angle)*78,33+random()*28);
      }
    }
  }
  return details;
}
