# Regional quests

Approach a local civilian and choose **Accept quest** in the encounter prompt. Gold marks the civilian. The green ground marker names the current action and destination. During a fight it follows the targeted ghost. Active quests take priority on the minimap. The map’s destination picker also lets you route to a discovered quest before starting it.

Each optional quest helps a resident with a local problem, from finding a safe ferry step to launching a wau over the river. Walk within speaking distance to hear them. The dialogue box follows the speaker’s head, including on slopes and during escorts. **Next** advances a conversation and **Farewell** dismisses it. Two other residents appear per run from a cast of three for each stage. Replay with the same setup to meet the same pair.

| Stage | Resident | What the player does | Reward |
| --- | --- | --- | --- |
| Johor | Salmah at the abandoned market | Free her from six captors, clear the bridge ambush and reunite her with her daughter. | Weapon |
| Johor | Din at the rice fields | Keep the lantern burning through three waves while the field workers cycle home. | Charm |
| Johor | Ayu in the palm groves | Follow a bicycle rut and a torn leather strap to Briarback to reopen the road to her brother. | Relic |
| Melaka | Mei, quay clerk | Recover the lamp at Old River Quay and light the steps for the circling boat. | Quay Seal |
| Kuala Lumpur | Zul, hawker | Count supper orders at Central Market Lane, deliver the packets to the depot and signal with a tiffin. | Tiffin Carrier |
| Selangor | Devi, harbour clerk | Collect the ferry tide log, clear Old Quay Warehouse and mark the last dry step at the landing. | Harbour Token |
| Perak | Leong, assayer | Sound the tailings bank, clear the dredge exit and signal the crew from Ore Cart Siding. | Assayer’s Mallet |
| Pulau Pinang | Siew, fisher | Accompany her to the winch, lower the gangway and reach her son on the Fishing Platform. | Jetty Rope Bracelet |
| Kedah | Yah, irrigation keeper | Read the chalk at Pintu Air, turn the field inlet and mark the safe road at the watch post. | Padi Sheaf |
| Pahang | Idris, nursery keeper | Collect white cloth, mark the true channel by the canopy walk and count returning boats at Reed Wharf. | Nipah Leaf Braid |
| Terengganu | Maznah, boatbuilder | Fetch the roller, clear the slipway, launch the rescue hull and signal the dock crew. | Cengal Mallet |
| Kelantan | Aziz, kite maker | Check the floodplain bank, rig the red wau and fly it from Padang Layang Lookout. | Wau Line Spool |

Stay within 290 world units of a travelling companion. If you get ahead, **Regroup** points back to them. Return and they resume walking. At a handoff, use the encounter’s action button. The winch and wau reel have their own controls.

Completing a regional quest offers its named item alongside two ordinary items from the same slot. Choose one or skip. Quest progress and equipment last for the current run. Johor also offers Lantern Ward and Thorn Hunt.

## Browser acceptance

Open the Docker development server at `/tests/regional-quests.html` and select **Run quest checks**. The harness starts a real campaign in every stage, stages player positions, and removes quest enemies through the runtime kill method. Escort movement, regrouping, quest transitions, winch operation, wau flight and reward selection use the live simulation and HTML controls.

[Cross-stage progression report](evidence/regional-quests/progression.json)

The November 20 captures below show the earlier quest itineraries.

| Scene | Browser capture |
| --- | --- |
| The traveller waits while the bridge ambushers close in | [Johor bridge ambush](screenshots/johor-bridge-ambush.webp) |
| The fisher crosses the lowered gangway | [Chew Jetty escort](screenshots/penang-fisher-escort.webp) |
| The illustrated seedling bundle marks the planting site | [Nipah Canopy Walk](screenshots/pahang-planting-destination.webp) |
| The hawker gives directions at Medan Selera | [Hawker Delivery at 390 CSS pixels](screenshots/kl-hawker-mobile.webp) |

At 390 × 844 CSS pixels, Enter starts the encounter from its focused button and a tap completes the delivery handoff. The encounter tracker and the winch or reel share a scrollable column so both controls remain reachable. The browser check also exercised a reduced-motion escort and a tap on the winch.

The 20 November 2026 Chromium run passed all 115 quest checks, 479 stage-world checks, 163 rescue checks, 208 ward checks, 223 hunt checks, 12 combined equipment checks and 834 UI smoke checks. Docker lint, typecheck and production build passed. [UI smoke report](evidence/regional-quests/ui-smoke.json)
