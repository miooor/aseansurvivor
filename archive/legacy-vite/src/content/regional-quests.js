// Site keys resolve against the current world's landmarks. The two stations
// resolve against their existing interactive world features.
const action=(site,verb,item)=>({kind:'action',site,verb,item});
const fight=(site,verb,item,count)=>({kind:'fight',site,verb,item,count});
const escort=site=>({kind:'escort',site,verb:'Escort'});

export const REGIONAL_QUESTS={
  melaka:{id:'quayManifest',name:'The Last Boat',landmark:'square',slot:'relic',
    description:'Keep the circling boat off the dark steps. Recover its lamp at the quay and light the safe landing.',
    steps:[fight('quay','Recover','the missing landing lamp',3),action('stadthuys','Light','the landing lamp')]},
  kl:{id:'hawkerDelivery',name:'Supper on the Night Shift',landmark:'night',slot:'charm',
    description:'Count the supper orders, deliver them in the dark and get a reply from the depot crew.',
    steps:[action('central-market','Count','the night shift’s orders'),action('depot','Deliver','the supper packets'),action('depot','Signal','the depot crew with the empty tiffin')]},
  selangor:{id:'harbourLedger',name:'A Mark Above the Tide',landmark:'shop-houses',slot:'relic',
    description:'Find the ferry’s last dry step. Fetch the tide log, secure the loading court and mark the safe descent.',
    steps:[action('ferry','Collect','the tide log'),fight('old-warehouse','Secure','the loading court',4),action('ferry','Mark','the last dry step')]},
  perak:{id:'tinAssay',name:'When the Tin Cup Rattles',landmark:'camp',slot:'weapon',
    description:'Sound the bank, clear a way off the dredge and signal the crew towards firm ground.',
    steps:[action('pond','Sound','the unstable bank'),fight('tt5','Secure','the crew’s exit',4),action('cart','Signal','the crew to cross')]},
  penang:{id:'jettyEscort',name:'Count to Ten',landmark:'chew-jetty',slot:'charm',companionName:'Fisher',
    description:'A child is counting on the fishing platform. Stay with his mother, lower the gangway and reach him together.',
    steps:[escort('winch'),{kind:'gangway',site:'winch',verb:'Lower'},escort('fishing')]},
  kedah:{id:'paddyWater',name:'The Last Chalk Mark',landmark:'granary',slot:'charm',
    description:'Read the keeper’s mark, turn the inlet and mark the safe road for the workers walking home.',
    steps:[action('sluice','Read','the chalk waterline'),action('wind','Set','the relief inlet'),action('watch','Mark','the road above the water')]},
  pahang:{id:'nipahPlanting',name:'The White Cloth Trail',landmark:'landing',slot:'charm',
    description:'Collect the nursery’s cloth, mark the real channel and count every seedling boat back at the wharf.',
    steps:[action('nursery','Collect','the white cloth strips'),action('nipah-boardwalk','Mark','the safe channel'),action('wharf','Count','the returning boats')]},
  terengganu:{id:'duyongLaunch',name:'One Tide Left',landmark:'yard',slot:'weapon',
    description:'Fetch a roller, clear the haunted slipway and launch the cengal hull before the tide turns. Tell the dock to catch her line.',
    steps:[action('shed','Collect','the launch roller'),fight('duyong-point','Clear','the outer slipway',4),action('duyong-point','Launch','the rescue boat'),action('dock','Signal','the waiting dock crew')]},
  kelantan:{id:'wauFlight',name:'Follow the Red Wau',landmark:'market',slot:'relic',
    description:'Check which bank is dry, rig the red wau at the workshop and fly it from the lookout to guide the boats.',
    steps:[action('bank','Check','the high-water mark'),action('studio','Rig','the red wau bulan'),{kind:'wau',site:'kiteStation',verb:'Raise'}]}
};

export const RESCUE_ROUTE={
  companionName:'Traveller',
  steps:[escort('marketRoad'),fight('marketRoad','Clear','the bridge ambush',3),escort('marketBridge')]
};
