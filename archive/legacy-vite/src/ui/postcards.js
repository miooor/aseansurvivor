import {CAMPAIGN_ROUTES} from '../content/campaign-routes.js';

const albumOrder=[...new Set([...CAMPAIGN_ROUTES.west,...CAMPAIGN_ROUTES.east])];
const art=import.meta.glob('../../assets/postcards/*.webp',{eager:true,query:'?url',import:'default'});

function element(tag,className,text){
  const node=document.createElement(tag);
  node.className=className;
  node.textContent=text??'';
  return node;
}

export function stageIllustration(stage){
  return art['../../assets/postcards/'+stage.id+'.webp'];
}

function illustration(stage){
  const img=element('img','postcard-image');
  img.alt='';
  img.src=stageIllustration(stage);
  return img;
}

export function postcard(stage){
  const {place,title,note}=stage.story.postcard;
  const card=element('article','travel-card');
  const face=element('div','postcard-face');
  const image=illustration(stage);
  image.alt=stage.story.postcard.artDescription;
  face.append(image,element('span','postcard-place',stage.name));
  const back=element('div','postcard-back');
  const number=String(albumOrder.indexOf(stage.id)+1).padStart(2,'0');
  back.append(element('div','postcard-imprint','Malaysia   /   '+number+' of 10'),
    element('h3','postcard-title',title),element('p','postcard-note',note),element('p','postcard-mark',place));
  card.append(face,back);
  return card;
}

export function routeButton(button,stage,route){
  const label=(route==='west'?'West Coast':'East Coast')+' · '+stage.name;
  button.replaceChildren(illustration(stage),element('span','route-caption',label));
}

export function installAlbum(stages,readSave,signal){
  const dialog=document.getElementById('postcardAlbum');
  const grid=document.getElementById('albumGrid'),detail=document.getElementById('albumDetail');
  let selected=null;
  function render(){
    const {cleared,travelNotes=[]}=readSave();
    const notes=document.getElementById('journalNotes');
    const entries=stages.flatMap(stage=>Object.entries(stage.story.discoveries)
      .filter(([id])=>travelNotes.includes(stage.id+'/'+id))
      .map(([,note])=>element('li','journal-entry',stage.name+' · '+note)));
    notes.replaceChildren(...entries);
    document.getElementById('journalEmpty').hidden=entries.length>0;
    const earned=albumOrder.filter(id=>cleared.includes(id));
    document.getElementById('albumCount').textContent=earned.length+' / 10 collected · '+(earned.length===10?'Malaysia complete':earned.length?'Select a postcard to read it.':'Clear a stage to collect its postcard.');
    if(!earned.includes(selected))selected=null;
    detail.hidden=!selected;
    detail.replaceChildren(...(selected?[postcard(stages.find(stage=>stage.id===selected))]:[]));
    grid.replaceChildren(...albumOrder.map((id,index)=>{
      const stage=stages.find(item=>item.id===id);
      const button=element('button','album-slot');
      button.type='button';
      button.dataset.stage=id;
      button.disabled=!earned.includes(id);
      button.setAttribute('aria-pressed',String(selected===id));
      if(!button.disabled)button.append(illustration(stage));
      button.append(element('span','album-number',String(index+1).padStart(2,'0')),
        element('strong','album-location',stage.name),element('small','album-status',button.disabled?'Uncollected':stage.story.postcard.place));
      button.onclick=()=>{
        selected=id;
        render();
        detail.tabIndex=-1;
        detail.focus();
        dialog.scrollTop=0;
      };
      return button;
    }));
  }
  function open(){
    selected=null;
    render();
    dialog.showModal();
    dialog.scrollTop=0;
  }
  for(const id of ['openAlbum','resultAlbum'])document.getElementById(id).addEventListener('click',open,{signal});
  document.getElementById('closeAlbum').addEventListener('click',()=>dialog.close(),{signal});
  return {refresh(){if(dialog.open)render()}};
}
