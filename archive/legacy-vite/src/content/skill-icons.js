// survivor-ability-icons.webp rows and columns are fixed independently of the portrait atlas.
const HERO_ROWS=['ustaz','rempit','nok','lan','sari','asha','mira','dani','vanna','keo','nadi','lia'];
export const SIGNATURE_ICON_SLOT=5;

// Columns follow basic, Q, E, F, R, signature. Percentages align the tile edges.
export function skillIconPosition(heroId,slot){
  return slot*100/SIGNATURE_ICON_SLOT+'% '+HERO_ROWS.indexOf(heroId)*100/(HERO_ROWS.length-1)+'%';
}
