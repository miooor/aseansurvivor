export const CAMPAIGN_ROUTES = {
  west: ['johor', 'melaka', 'kl', 'selangor', 'perak', 'penang', 'kedah'],
  east: ['johor', 'pahang', 'terengganu', 'kelantan']
};

export function stageAvailable(route, stageId, {cleared, retainedStages}) {
  const index = CAMPAIGN_ROUTES[route].indexOf(stageId);
  if (index < 0) return false;
  // Keep the Perak unlock granted by clearing Kuala Lumpur before Selangor joined the route.
  if (stageId === 'perak' && cleared.includes('kl')) return true;
  return index === 0 || cleared.includes(CAMPAIGN_ROUTES[route][index - 1]) ||
    cleared.includes(stageId) || retainedStages.includes(stageId);
}

export function nextCampaignStage(route, save) {
  return CAMPAIGN_ROUTES[route].find(id => !save.cleared.includes(id) && stageAvailable(route, id, save));
}

export function campaignVictory(route, save) {
  const other = route === 'west' ? 'east' : 'west';
  const next = nextCampaignStage(route, save);
  const otherNext = nextCampaignStage(other, save);
  if (next) return {next, route, alternate: otherNext && otherNext !== next ? {stage:otherNext, route:other} : null};
  if (otherNext) return {title:route === 'west' ? 'West Coast complete' : 'East Coast complete', next:otherNext, route:other};
  return {title:'Malaysia complete', text:'All ten postcards are in your journal. Both coasts of Malaysia are yours to revisit.'};
}
