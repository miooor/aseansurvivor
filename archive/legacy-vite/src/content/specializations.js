// Each pair changes one cast's tradeoffs and adds a perk to the hero's kit.
function path(name,description,perk,values){return {name,description,perk,values}}
function skill(slot,base,first,second){
  return {slot,base,paths:[first,second].map(path=>({...path,values:{...base,...path.values}}))};
}

export const SPECIALIZATIONS={
  ustaz:skill(3,{radius:1,stun:1,sanctuaryHeal:10,sanctuaryRadius:150},
    path('Steady Lantern','Stun lasts 50% longer in a 25% smaller wave.','Charged Sanctuary heals 14 HP/s, up from 10.',{radius:.75,stun:1.5,sanctuaryHeal:14}),
    path('Beacon Circle','Reach 30% farther with a 40% shorter stun.','Charged Sanctuary reaches 200 units, up from 150.',{radius:1.3,stun:.6,sanctuaryRadius:200})),
  rempit:skill(2,{life:2.2,radius:24,ignitionRefund:2,ignitionRadius:72},
    path('Long Fuse','Lay a longer, narrower trail. Each patch lasts 3.2 s with radius 16.','Ignite two patches with your horn to take 3 s off Wheelie, up from 2 s.',{life:3.2,radius:16,ignitionRefund:3}),
    path('Flared Pipe','Lay a shorter, wider trail. Each patch lasts 1.4 s with radius 36.','Your horn ignites each patch in a radius of 100, up from 72.',{life:1.4,radius:36,ignitionRadius:100})),
  nok:skill(1,{reach:1,half:Math.PI/3,tipDamage:1.5,tipStun:.45},
    path('Long Knee','Reach 35% farther with a narrower 72° arc.','The tip deals 75% extra damage, up from 50%.',{reach:1.35,half:Math.PI/5,tipDamage:1.75}),
    path('Sweeping Knee','Trade 25% reach for a wide 160° arc.','The tip stuns ordinary ghosts for 0.7 s, up from 0.45 s.',{reach:.75,half:4*Math.PI/9,tipStun:.7})),
  lan:skill(3,{radius:1,slow:3,tidePerHit:8,troupeDuration:14},
    path('Deep Current','Slow ghosts for 5 s in a 25% smaller wave.','Direct hits on slowed enemies earn 12 Tide, up from 8.',{radius:.75,slow:5,tidePerHit:12}),
    path('Lake Swell','Reach 30% farther. The slow lasts 1.8 s.','High Tide troupe lasts 17 s, up from 14 s.',{radius:1.3,slow:1.8,troupeDuration:17})),
  sari:skill(3,{sashReach:1,sashDamage:1,momentumWindow:4,momentumDamage:1.5},
    path('Long Reach','Sash Reversal reaches 35% farther and deals 25% less damage.','Spend Sash Momentum within 6 s, up from 4 s.',{sashReach:1.35,sashDamage:.75,momentumWindow:6}),
    path('Tight Turn','Sash Reversal deals 50% more damage with 25% less reach.','Momentum adds 75% damage to Crescent Reap, up from 50%.',{sashReach:.75,sashDamage:1.5,momentumDamage:1.75})),
  asha:skill(1,{radius:100,expiry:6,payout:1,receiptReach:140},
    path('Chope Early','Chopes last 9 s. Slap a smaller radius of 72.','Direct Cash Out payouts deal 20% more damage.',{radius:72,expiry:9,payout:1.2}),
    path('Bulk Buy','Slap a radius of 140. Chopes expire after 4 s.','Cash Out receipts reach 200 units, up from 140.',{radius:140,expiry:4,receiptReach:200})),
  mira:skill(3,{duration:3,force:180,blockPortions:1,bashPortion:0},
    path('Heavy Stockpot','Cover up for 4.5 s with a lighter 100-force shove.','The first blow you block banks two hot portions.',{duration:4.5,force:100,blockPortions:2}),
    path('Hammered Rim','Push with 300 force. The guard lasts 1.8 s.','Hitting two enemies with the bash banks one hot portion.',{duration:1.8,force:300,bashPortion:1})),
  dani:skill(2,{damage:1.25,fireRate:1.5,extraDuration:0,moveSpeed:1},
    path('Deep Gold','Plant a stationary rivet launcher in the aimed direction. Deal 25% more attack damage and fire basic attacks 25% faster.','Gold Dust and the launcher last 1 s longer.',{fireRate:1.25,extraDuration:1,rivetDamage:8}),
    path('Quick Gold','Deal 15% more damage and fire basic attacks 80% faster.','Move 10% faster while Gold Dust is active.',{damage:1.15,fireRate:1.8,moveSpeed:1.1})),
  vanna:skill(3,{radius:140,pulse:45,familiarDuration:4,familiarSlow:0},
    path('Tight Knot','The familiar strikes within 95 units for 65 base damage.','The familiar lasts 5 s, up from 4 s.',{radius:95,pulse:65,familiarDuration:5}),
    path('Loose Weave','The familiar strikes within 195 units for 32 base damage.','Familiar strikes slow ordinary ghosts for 0.8 s.',{radius:195,pulse:32,familiarSlow:.8})),
  keo:skill(3,{stun:.8,damage:18,timedRefund:0,timedDamage:1.4},
    path('Fermata','Stun for 1.4 s. The pulse deals 12 base damage.','Land a timed Held Breath to take 1 s off Q and E.',{stun:1.4,damage:12,timedRefund:1}),
    path('Sharp Accent','Deal 28 base damage. The stun lasts 0.4 s.','Timed Held Breath gains 65% damage, up from 40%.',{stun:.4,damage:28,timedDamage:1.65})),
  nadi:skill(4,{radius:110,duration:7,lotusDamage:1,lotusSlow:0},
    path('Lasting Bloom','The lotus bounces for 9 s with a radius of 85.','Lotus hits deal 15% more damage.',{radius:85,duration:9,lotusDamage:1.15}),
    path('Wide Bloom','The lotus sweeps a radius of 145 for 5 s.','Lotus hits slow ordinary ghosts for 0.6 s.',{radius:145,duration:5,lotusSlow:.6})),
  lia:skill(1,{length:290,damage:32,smokeRefund:0,shadowCutDamage:1},
    path('Long Crescent','Reach 370 units for 24 base damage.','Land Crescent Cut on a foe in Smoke to take 1 s off Shadowstep.',{length:370,damage:24,smokeRefund:1}),
    path('Deep Cut','Strike for 48 base damage within 220 units.','Crescent Cut deals 25% more damage while the Shadowstep decoy is active.',{length:220,damage:48,shadowCutDamage:1.25}))
};
