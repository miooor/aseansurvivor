# Ability specializations

At the level 3 blessing in a campaign, the first two cards offer paths for one of the survivor’s skills. Each path trades one property for another and adds a perk that rewards part of the survivor’s kit. The third card gives an ordinary blessing and brings both paths back at the next level. Press a card’s number, focus and activate it with the keyboard, or tap it. The skill button displays the selected path for the rest of the run. Retry and practice start with the base kit. Paths cost one blessing and use no coins or save fields.

## Controlled encounter results

Run the development server with Docker Compose. In a fresh browser profile, open [/tests/specializations.html](../tests/specializations.html) and select **Run encounters**. The fixture uses real rank-one campaign casts, 1,000-HP stationary pocong with a four-unit test radius, fixed aim, with critical hits, elemental modifiers and automatic casts disabled. Each result cell lists the two measurements in the order shown. Damage is in HP, distances in world units and knockback in initial velocity units. The delayed trials advance the simulation in 50 ms steps.

| Hero and ability | Two measurements | Base | First path | Second path |
|---|---|---|---|---|
| Ustaz Fadli · Seruan | Stun seconds at 80 / damage at 250 | 1 / 0 | Steady Lantern 1.5 / 0 | Beacon Circle 0.6 / 15 |
| Mat Rempit “Kama” · Ekzos Panas | One patch’s damage at its centre from 2.5–3 s / damage 32 units to the side in the first 0.5 s | 0 / 0 | Long Fuse 11 / 0 | Flared Pipe 0 / 11 |
| Nok · Ember Flying Knee | Damage 350 units ahead / damage 65 units to the side at 16 ahead | 0 / 0 | Long Knee 94.5 / 0 | Sweeping Knee 0 / 54 |
| Cô Lan · Flood the Stage | Slow seconds at 80 / damage at 265 | 3 / 0 | Deep Current 5 / 0 | Lake Swell 1.8 / 14 |
| Sari · Sash Reversal | Damage at 145 units / damage at 82 units | 0 / 28 | Long Reach 21 / 21 | Tight Turn 0 / 42 |
| Auntie Karen · Tissue Packet Chope | Live chopes at 7 s / arrival damage at 126 from stamp centre | 0 / 0 | Chope Early 1 / 0 | Bulk Buy 0 / 24 |
| Captain "Pag Pag" Garcia · Stockpot Guard | HP saved against a 20-damage projectile at 3.5 s / opening shove | 0 / 180 | Heavy Stockpot 5 / 100 | Hammered Rim 0 / 300 |
| The Gold Sultan · Gold Dust | Rivet damage at 120 within 0.5 s / basic attack rate bonus | 0 / 50% | Deep Gold 8 / 25% | Quick Gold 0 / 80% |
| Vanna · Foldstep | Familiar damage at ranges 45 / 170 | 45 / 0 | Tight Knot 65 / 0 | Loose Weave 32 / 32 |
| Keo · Held Breath | Stun seconds / pulse damage on a fresh measure | 0.8 / 18 | Fermata 1.4 / 12 | Sharp Accent 0.4 / 28 |
| Nadi · Buddha Lotus | Flight duration in seconds / lotus radius | 7 / 110 | Lasting Bloom 9 / 85 | Wide Bloom 5 / 145 |
| Lia Soares · Crescent Cut | Damage at 330 / 70 | 0 / 32 | Long Crescent 24 / 24 | Deep Cut 0 / 48 |

The Kama test isolates one deposited patch, normalizes its tick phase and stops further emission. On a moving bike, the longer patch lifetime increases the distance of road left burning behind Kama. The emission duration still follows skill rank. Nok’s sweet spot tracks the chosen reach. Nadi’s lotus uses the chosen radius for both collision and screen-edge bounces.

## Kit perk measurements

The same harness selects each path through the level 3 picker in a fresh Johor run with seed 1701 and zero permanent ranks. It measures the kit interactions below with critical hits, elements, waves and durians disabled. Damage is in HP. Times are in seconds. The first table measures the original trades. This table measures the additional perks.

| Hero | Measurement | Prior behavior | First path | Second path |
|---|---|---|---|---|
| Ustaz Fadli | Charged Sanctuary healing per second / damage at 175 after Seruan | 10 / 0 | 14 / 0 | 10 / 12 |
| Kama | Wheelie cooldown refund / damage 90 units from two overlapping ignited patches | 2 / 10 | 3 / 10 | 2 / 30 |
| Nok | Flying Knee tip damage / stun / rear damage | 81 / 0.45 / 0 | 94.5 / 0.45 / 0 | 81 / 0.7 / 0 |
| Cô Lan | Tide earned by a Dragonwake hit on a slowed foe / empowered troupe lifetime | 8 / 14 | 12 / 14 | 8 / 17 |
| Sari | Sash Momentum window / empowered Crescent Reap bonus | 4 / 50% | 6 / 50% | 4 / 75% |
| Auntie Karen | Direct payout / receipt damage on a foe 170 units from the payout | 55 / 0 | 66 / 0 | 55 / 12 |
| Captain “Pag Pag” Garcia | Portions from two bash hits / portions from the first block / healing when served | 0 / 1 / 6 | 0 / 2 / 12 | 1 / 1 / 12 |
| The Gold Sultan | Gold Dust duration / movement speed while active, relative to base | 5 / 100% | 6 / 100% | 5 / 110% |
| Vanna | Familiar lifetime / slow on its first target / damage to an arrival at 4.15 seconds | 4 / 0 / 0 | 5 / 0 / 65 | 4 / 0.8 / 0 |
| Keo | Timed Held Breath damage / Q refund after hitting two foes | 16.8 Fermata, 39.2 Sharp Accent / 0 | 16.8 / 1 | 46.2 / 0 |
| Nadi | First Buddha Lotus contact damage before any rebound / slow | 65 / 0 | 74.75 / 0 | 65 / 0.6 |
| Lia Soares | Crescent Cut damage per foe after Shadowstep / total E refund for hitting two foes in Smoke | 24 Long Crescent, 48 Deep Cut / 0 | 24 / 1 | 60 / 0 |

Kama’s Horn damages an enemy only once from overlapping ignitions, in addition to the horn hit. Lan’s item hits and damage over time award no Tide. Mira’s second block in the same guard awards no additional portion. The harness gives Keo only 0.6 seconds left on E to verify its refund stops at zero. Lia’s two smoke contacts issue a single refund.

### Balance notes

- Tight Knot is the strongest close-range damage change in these fixtures. A 5-second familiar can fit nine pulses at 0.6-second intervals, up to 585 rank-one damage if a target stays within 95 units. Base Foldstep can fit seven for 315. Loose Weave trades damage for a 195-unit reach and can keep one ordinary enemy slowed while it remains the nearest target. Test Tight Knot against moving bosses and elites before changing its numbers.
- Sharp Accent deals 46.2 per target on a timed cast, compared with Fermata’s 16.8. Fermata trades damage for 1.4 seconds of ordinary-enemy stun and a refund on both follow-up skills. The choice depends on whether the encounter rewards control and a second cast or immediate damage. Instant linked casts favor immediate effects and give up the timed perks.
- Deep Gold trades 15 points of its former 40% attack bonus for a brass rivet launcher. Aim E with the pointer or held touch stick. Auto-cast aims at the nearest target. Place the launcher where enemies will cross its marked lane, up to 340 units from the cast position. Each rivet deals 8 base damage at rank one to its first target, and the launcher fires every 0.55 s after a short windup. Cover stops the shots.
- Deep Gold shares Gold Dust’s timer, including +1 s from the path, +0.5 s per effective rank, and +2 s from Lasting Gold. Each effective rank also adds 2 base damage per rivet. Recasting replaces the launcher and clears its current shot. Raid transitions, raid victory, and ending or restarting a run clear the launcher. Both Gold Dust paths can cover their own cooldown at earned rank 5 with Lasting Gold. Quick Gold favors basic attack frequency and repositioning.
- Deep Cut gains its damage bonus during the three-second Shadowstep decoy window, including after Blade Wheel reveals Lia. Rank-5 Shadowstep concealment can outlast this window.

A supplemental wave run used seed 1701, auto-cast All, two-second clockwise movement inputs from east, and up to 900 steps of 50 ms. It took the first basic-attack blessing when available and otherwise the first ordinary blessing. Auntie Karen and Keo fell before 36 seconds on every path under those inputs. Their follow-up tests should aim chopes and pace timed releases manually. Loose Weave outlasted Tight Knot in the same horde script, so the narrow familiar’s higher stationary damage is insufficient on its own to justify a nerf.

## Other upgrade routes

- **Earned ranks and passives.** Blessings raise skills and passives only for the current run. A standard damage rank adds 25% of rank-one damage and a standard cooldown rank removes 7% of the base cooldown. Follow each skill’s details for its additional changes. The five basic ranks also change how attacks travel or how many foes they can hit. Nadi adds simultaneous targets at ranks 3 and 5.
- **Evolutions.** The UI smoke harness claims all 60 recipes through blessings and as rank-one raid orbs. Its combat cases and the Node kit tests compare original and evolved effects. Earned rank 5 plus one level of the recipe passive unlocks a separate claim. Equipment may raise a cast above rank 5, while the recipe still reads earned rank. Fajar Penuh hits enemies in range at every angle, including directly behind Fadli. [Browser cases](../tests/evolutions.js) · [Node kit cases](../tests/market-heroes-evolutions.mjs)
- **Permanent upgrades.** The shop saves five ranks across nine shared stat tracks per survivor. Coins share a wallet. Buying all five ranks of one track costs 450–625 coins depending on the track. At rank 5, the maximum individual bonuses are +15 HP, +10% damage, +10% movement speed, 10% shorter cooldowns, 10% damage reduction, +1 HP/s, +40% pickup range, +20% ember XP and +40% coin payout.

The browser checks also cover deferring the offer, selecting by number or button, preventing a second path, retrying, and entering practice. A repeat using an existing v1-format save with 173 coins, three owned heroes and a Johor clear preserved its serialized value. Desktop keyboard and emulated phone touch selections were verified in Chromium.

The perk measurements cover controlled fights in Chromium against stationary targets. Campaign win rates, prolonged boss pressure, gear combinations and player preference require full-run playtests.

[Keyboard capture](screenshots/specialization-keyboard.png) · [Touch capture](screenshots/specialization-touch.png)
