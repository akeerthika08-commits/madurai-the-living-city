// Bilingual (en / ta) landmark data.
// historyNotes = documented context.
// traditionAndLegendNotes = living tradition / traditional narrative, NOT archaeological proof.
// Positions on the island are schematic; all 3D geometry is stylized, not to scale.
const E = (en, ta) => ({ en, ta });

export const GROUPS = {
  cultural: { color: '#d9654a', hex: 0xd9654a, label: E('Cultural', 'கலாச்சாரம்') },
  commercial: { color: '#d9a21f', hex: 0xe5b45b, label: E('Commercial', 'வணிகம் & சேவை') },
  transport: { color: '#3d8fc7', hex: 0x4aa3df, label: E('Transport', 'போக்குவரத்து') },
  nature: { color: '#4e9a5e', hex: 0x5aa469, label: E('Nature', 'இயற்கை') },
  technology: { color: '#7b6bd0', hex: 0x8b7bd8, label: E('Technology', 'தொழில்நுட்பம்') },
};

export const NOTE_TYPES = {
  documented: E('Documented History', 'ஆவணப்படுத்தப்பட்ட வரலாறு'),
  tradition: E('Living Tradition / Legend', 'வாழும் மரபு / புராணம்'),
  simulated: E('Simulated / Stylized', 'உருவகப்படுத்தியது / கலைநோக்கு'),
};

export const tx = (v, lang) => (v && typeof v === 'object' ? v[lang] || v.en : v);

const SIM = E(
  'Buildings, layout and scale are simplified and stylized. Positions on the island are schematic, not a map, and animation is simulated.',
  'கட்டிடங்கள், அமைப்பு, அளவு எளிமைப்படுத்தப்பட்டு கலைநோக்கில் அமைந்தவை. தீவில் உள்ள இடங்கள் வரைபடம் அல்ல, திட்ட அமைப்பு மட்டுமே; அசைவுகள் உருவகப்படுத்தப்பட்டவை.'
);
// Per-kind templates for the new landmarks: features text + two generic (simulated) hotspots.
const hs = (id, fx, fy, fz, t, s) => ({ id, fx, fy, fz, noteType: 'simulated', title: t, summary: s });
const KINDS = {
  hillTemple: {
    arch: E('A temple at the foot of a rocky hill, with a gateway tower, walls and steps leading up the slope.', 'பாறை மலையடிவாரத்தில் கோபுர வாயில், மதில்கள், மலையேறும் படிகளுடன் அமைந்த கோயில்.'),
    pin: 26,
    hs: [hs('temple', 0, 3, 0.45, E('Temple & gateway', 'கோயிலும் நுழைவாயிலும்'), E('A small gateway tower stands in front of the shrine. It is drawn as a simple tiered tower.', 'கோயிலின் முன் சிறிய கோபுர வாயில் உள்ளது; எளிய அடுக்குக் கோபுரமாக வரையப்பட்டுள்ளது.')), hs('hill', -0.1, 11, -0.1, E('The hill', 'மலை'), E('The hill is shown as a simple rock form. Real contours and paths differ.', 'மலை எளிய பாறை வடிவமாகக் காட்டப்பட்டுள்ளது; உண்மையான வடிவமும் பாதைகளும் வேறுபடும்.'))],
  },
  hospital: {
    arch: E('Large multi-storey medical blocks with wings for wards, outpatient care and teaching.', 'வார்டுகள், புறநோயாளர் சிகிச்சை, கற்பித்தலுக்கான பல மாடிக் கட்டிடங்கள்.'),
    pin: 17,
    hs: [hs('main', 0, 5, 0, E('Main block', 'முதன்மைக் கட்டிடம்'), E('The central block stands for the main hospital building. Real layouts are more complex.', 'நடுவில் உள்ள தொகுதி முதன்மை மருத்துவமனைக் கட்டிடத்தைக் குறிக்கிறது; உண்மை அமைப்பு இன்னும் சிக்கலானது.')), hs('wings', 0.5, 3, 0.3, E('Ward wings', 'வார்டு பிரிவுகள்'), E('Side wings suggest wards and departments. Numbers and sizes are stylized.', 'பக்கப் பிரிவுகள் வார்டுகளையும் துறைகளையும் குறிக்கின்றன; எண்ணிக்கையும் அளவும் கலைநோக்கு.'))],
  },
  library: {
    arch: E('A modern multi-storey public building with large glazed façades and reading floors.', 'பெரிய கண்ணாடி முகப்புகளுடன் வாசிப்புத் தளங்களைக் கொண்ட நவீன பல மாடிக் கட்டிடம்.'),
    pin: 22,
    hs: [hs('facade', 0, 8, 0.4, E('Glass façade', 'கண்ணாடி முகப்பு'), E('Tall glazed walls let in daylight. The model uses a simple glass material.', 'உயர்ந்த கண்ணாடிச் சுவர்கள் பகல் ஒளியை அனுமதிக்கின்றன; மாதிரியில் எளிய கண்ணாடி மேற்பரப்பு.')), hs('top', 0, 15, 0, E('Upper floors', 'மேல் தளங்கள்'), E('Stepped upper floors suggest reading and exhibition levels. Floor counts are stylized.', 'படிப்படியான மேல் தளங்கள் வாசிப்பு, கண்காட்சி நிலைகளைக் குறிக்கின்றன; தள எண்ணிக்கை கலைநோக்கு.'))],
  },
  market: {
    arch: E('Rows of stalls with awnings where traders sell and bundle flowers for wholesale.', 'வியாபாரிகள் பூக்களை மொத்தமாக விற்கும் நிழற்கூரைக் கடை வரிசைகள்.'),
    pin: 10,
    hs: [hs('stalls', -0.3, 1.5, 0, E('Stall rows', 'கடை வரிசைகள்'), E('Awning-covered stalls line the trading yard. Colours and counts are stylized.', 'நிழற்கூரைக் கடைகள் சந்தை முற்றத்தில் வரிசையாக உள்ளன; நிறங்களும் எண்ணிக்கையும் கலைநோக்கு.')), hs('heaps', 0.35, 1, 0.2, E('Flower heaps', 'பூக் குவியல்கள்'), E('Heaps of jasmine and other flowers are drawn as simple coloured mounds.', 'மல்லி மற்றும் பிற பூக்களின் குவியல்கள் எளிய நிறக் குவியல்களாக வரையப்பட்டுள்ளன.'))],
  },
  mandapam: {
    arch: E('A long pillared hall with rows of carved columns, long used for shops and trade.', 'செதுக்கிய தூண் வரிசைகளுடன் நீண்ட மண்டபம்; நெடுங்காலமாகக் கடைகளுக்கும் வணிகத்துக்கும் பயன்பட்டது.'),
    pin: 9,
    hs: [hs('pillars', 0, 1.5, 0, E('Pillar rows', 'தூண் வரிசைகள்'), E('Rows of columns run the length of the hall. The model shows plain cylinders.', 'மண்டபத்தின் நீளத்துக்குத் தூண் வரிசைகள் ஓடுகின்றன; மாதிரியில் எளிய உருளைகள்.')), hs('roof', 0, 3.2, 0, E('Hall roof', 'மண்டபக் கூரை'), E('A flat roof slab caps the hall in this simplified model.', 'இந்த எளிய மாதிரியில் மண்டபம் தட்டையான கூரைப் பலகையால் மூடப்பட்டுள்ளது.'))],
  },
  station: {
    arch: E('Platforms, tracks and long canopies, with a station building and clock tower.', 'நடைமேடைகள், தண்டவாளங்கள், நீண்ட கூரைகள், நிலையக் கட்டிடம், கடிகாரக் கோபுரம்.'),
    pin: 12,
    hs: [hs('platform', 0, 1.5, 0, E('Platforms', 'நடைமேடைகள்'), E('Long platforms sit beside the tracks under a canopy. Numbers are stylized.', 'தண்டவாளங்களின் அருகே நீண்ட நடைமேடைகள் கூரையின் கீழ் உள்ளன; எண்ணிக்கை கலைநோக்கு.')), hs('train', -0.3, 2.2, 0.3, E('Train', 'ரயில்'), E('A simple coloured train stands for rail services. It does not move in this model.', 'எளிய வண்ண ரயில் ரயில் சேவைகளைக் குறிக்கிறது; இந்த மாதிரியில் நகராது.'))],
  },
  bus: {
    arch: E('A bus terminus with canopies, boarding bays and a terminal building.', 'கூரைகள், ஏறும் மேடைகள், முனையக் கட்டிடத்துடன் கூடிய பேருந்து நிலையம்.'),
    pin: 10,
    hs: [hs('bays', 0, 1.5, 0.2, E('Boarding bays', 'பேருந்து மேடைகள்'), E('Buses wait in rows of bays under a canopy. Counts are stylized.', 'பேருந்துகள் கூரையின் கீழ் மேடை வரிசைகளில் நிற்கின்றன; எண்ணிக்கை கலைநோக்கு.')), hs('terminal', 0, 3, -0.5, E('Terminal building', 'முனையக் கட்டிடம்'), E('A low building stands for ticketing and waiting areas.', 'தாழ்வான கட்டிடம் பயணச்சீட்டு, காத்திருப்புப் பகுதிகளைக் குறிக்கிறது.'))],
  },
  airport: {
    arch: E('A terminal building, control tower, apron and runway.', 'முனையக் கட்டிடம், கட்டுப்பாட்டுக் கோபுரம், விமான நிறுத்தும் தளம், ஓடுபாதை.'),
    pin: 14,
    hs: [hs('terminal', -0.3, 3, 0, E('Terminal', 'முனையம்'), E('A glass-fronted terminal stands beside the apron. Size and shape are stylized.', 'கண்ணாடி முகப்புடைய முனையம் தளத்தின் அருகே உள்ளது; அளவும் வடிவமும் கலைநோக்கு.')), hs('runway', 0.4, 0.5, 0.4, E('Runway & aircraft', 'ஓடுபாதையும் விமானமும்'), E('A marked runway with a parked aircraft. Length and layout are not to scale.', 'குறியிடப்பட்ட ஓடுபாதையில் நிறுத்தப்பட்ட விமானம்; நீளமும் அமைப்பும் அளவுக்கேற்ப அல்ல.'))],
  },
  hill: {
    arch: E('A rocky hill rising from the plain, with boulders, rock shelters and carved surfaces.', 'சமவெளியிலிருந்து எழும் பாறை மலை; பாறைகள், பாறை உறைவிடங்கள், செதுக்கிய பரப்புகள்.'),
    pin: 24,
    hs: [hs('summit', 0, 10, 0, E('The summit', 'மலையுச்சி'), E('The hill crest is drawn as a smooth rock dome. Real contours differ.', 'மலையுச்சி மென்மையான பாறைக் குவிமாடமாக வரையப்பட்டுள்ளது; உண்மை வடிவம் வேறுபடும்.')), hs('slope', 0.4, 3, 0.3, E('Rock slopes', 'பாறைச் சரிவுகள்'), E('Boulders on the slope stand for natural rock shelters. Positions are schematic.', 'சரிவில் உள்ள பாறைகள் இயற்கைப் பாறை உறைவிடங்களைக் குறிக்கின்றன; இடங்கள் திட்ட அமைப்பு.'))],
  },
  itpark: {
    arch: E('Glass-fronted office towers around a landscaped campus.', 'நிலஅலங்காரம் செய்யப்பட்ட வளாகத்தைச் சுற்றிய கண்ணாடி முகப்பு அலுவலகக் கோபுரங்கள்.'),
    pin: 22,
    hs: [hs('towers', 0, 10, 0, E('Office towers', 'அலுவலகக் கோபுரங்கள்'), E('Glass towers stand for software and services offices. Heights are stylized.', 'கண்ணாடிக் கோபுரங்கள் மென்பொருள், சேவை அலுவலகங்களைக் குறிக்கின்றன; உயரம் கலைநோக்கு.')), hs('campus', 0.3, 1.5, 0.5, E('Campus', 'வளாகம்'), E('Low podiums and trees suggest a campus setting.', 'தாழ்வான மேடைகளும் மரங்களும் வளாகச் சூழலைக் குறிக்கின்றன.'))],
  },
  excavation: {
    arch: E('Excavation trenches, exposed brick structures and a site museum.', 'அகழாய்வுக் குழிகள், வெளிப்பட்ட செங்கல் கட்டுமானங்கள், தளத்து அருங்காட்சியகம்.'),
    pin: 10,
    hs: [hs('trenches', -0.2, 0.8, 0.1, E('Excavation trenches', 'அகழாய்வுக் குழிகள்'), E('Square trenches with brick wall fragments suggest the dig. Layout is schematic, not the real plan.', 'செங்கல் சுவர்த் துண்டுகளுடன் சதுரக் குழிகள் அகழாய்வைக் குறிக்கின்றன; உண்மையான திட்டம் அல்ல.')), hs('museum', 0.45, 2.5, -0.3, E('Site museum', 'தள அருங்காட்சியகம்'), E('A simple building stands for the on-site museum. Shape is stylized.', 'எளிய கட்டிடம் தளத்து அருங்காட்சியகத்தைக் குறிக்கிறது; வடிவம் கலைநோக்கு.'))],
  },
  museum: {
    arch: E('A heritage palace building with a colonnade, courtyard and domed hall, now used as a museum.', 'தூண் வரிசை, முற்றம், குவிமாட மண்டபத்துடன் கூடிய பாரம்பரிய அரண்மனைக் கட்டிடம்; இன்று அருங்காட்சியகம்.'),
    pin: 13,
    hs: [hs('halls', 0, 3, -0.3, E('Exhibition halls', 'காட்சிக் கூடங்கள்'), E('The rear block stands for exhibition halls. Real interiors are not modelled.', 'பின்புறத் தொகுதி காட்சிக் கூடங்களைக் குறிக்கிறது; உட்புறம் மாதிரியாக்கப்படவில்லை.')), hs('court', 0, 2, 0.3, E('Courtyard', 'முற்றம்'), E('An open courtyard lies between the colonnades. Proportions are stylized.', 'தூண் வரிசைகளுக்கு இடையே திறந்த முற்றம்; விகிதங்கள் கலைநோக்கு.'))],
  },
  shrine: {
    arch: E('A walled compound with a gateway tower, a sanctum and rows of votive figures.', 'நுழைவுக் கோபுரம், கருவறை, நேர்த்திக்கடன் உருவங்களின் வரிசைகளுடன் கூடிய மதில் சூழ்ந்த வளாகம்.'),
    pin: 15,
    hs: [hs('gateway', 0, 4, 0.55, E('Gateway tower', 'நுழைவுக் கோபுரம்'), E('A small tiered tower marks the entrance. It is a simplified form.', 'சிறிய அடுக்குக் கோபுரம் நுழைவாயிலைக் குறிக்கிறது; எளிமைப்படுத்தப்பட்ட வடிவம்.')), hs('sanctum', 0.1, 3, -0.2, E('Sanctum & figures', 'கருவறையும் உருவங்களும்'), E('A small sanctum and rows of offering figures. Counts and shapes are stylized.', 'சிறிய கருவறையும் நேர்த்திக்கடன் உருவ வரிசைகளும்; எண்ணிக்கையும் வடிவமும் கலைநோக்கு.'))],
  },
};

const wiki = (p, l) => [{ label: l, url: 'https://en.wikipedia.org/wiki/' + p }];

// Existing four landmarks (hand-modelled), fully bilingual.
const CORE = [
  {
    id: 'meenakshi-temple', kind: 'temple', group: 'cultural', position: { x: 0, y: 0, z: 0 }, r: 24, hx: 15, hz: 14, pinH: 21,
    name: E('Meenakshi Amman Temple', 'மீனாட்சி அம்மன் கோயில்'), type: E('Temple · Flagship landmark', 'கோயில் · முதன்மை அடையாளம்'),
    tagline: E('The beating heart of the old city', 'பழைய நகரின் இதயம்'),
    overview: E('The religious and civic heart of Madurai, with concentric streets around it and daily worship and festivals that continue today.', 'மதுரையின் சமய, குடிமை மையம்; சுற்றிலும் வட்டவடிவத் தெருக்கள்; தினசரி வழிபாடும் திருவிழாக்களும் இன்றும் தொடர்கின்றன.'),
    locationContext: E('In the old city on the south bank of the Vaigai. In this model the temple sits at the centre and the river to the north (not to scale).', 'பழைய நகரில் வைகையின் தென்கரையில் உள்ளது. இந்த மாதிரியில் கோயில் நடுவிலும் ஆறு வடக்கிலும் (அளவுக்கேற்ப அல்ல) உள்ளன.'),
    architectureNotes: E('A walled rectangular compound with several gateway towers (gopurams), shrines, a sacred tank and pillared mandapams. The towers carry painted stucco figures that are periodically renovated.', 'மதில் சூழ்ந்த செவ்வக வளாகம்; பல கோபுர வாயில்கள், சன்னதிகள், புனிதக் குளம், தூண் மண்டபங்கள். கோபுரங்களில் வண்ணச் சுதைச் சிற்பங்கள் அவ்வப்போது புதுப்பிக்கப்படுகின்றன.'),
    historyNotes: E('Temples at this site are mentioned in Tamil literature over many centuries. Much of the present complex is generally dated to the Nayak period (16th–17th centuries CE), with later additions.. ', 'இத்தலத்தில் கோயில்கள் குறித்துப் பல நூற்றாண்டுகளாகத் தமிழ் இலக்கியங்களில் குறிப்புகள் உள்ளன. தற்போதைய வளாகத்தின் பெரும்பகுதி நாயக்கர் காலத்தைச் (16–17ஆம் நூற்றாண்டு) சேர்ந்ததாகக் கருதப்படுகிறது; பின்னர் சேர்க்கைகளும் உண்டு.'),
    traditionAndLegendNotes: E('Tradition holds that Meenakshi, a warrior princess, married Sundareswarar (Shiva) in Madurai, celebrated in the Chithirai festival. This is a living religious narrative, not archaeological evidence.', 'மீனாட்சி போர்க்குணம் கொண்ட இளவரசியாக மதுரையில் சுந்தரேஸ்வரரை (சிவன்) மணந்தார் என்பது மரபு; சித்திரைத் திருவிழாவில் கொண்டாடப்படுகிறது. இது வாழும் சமய மரபே, தொல்லியல் சான்று அல்ல.'),
    cameraFocus: { position: { x: 34, y: 46, z: 70 }, target: { x: 0, y: 6, z: 0 } },
    references: wiki('Meenakshi_Temple', 'Overview (Wikipedia)'),
    hotspots: [
      { id: 'gopuram', noteType: 'documented', title: E('Gopuram (gateway tower)', 'கோபுரம் (நுழைவாயில் கோபுரம்)'), summary: E('Gopurams are tapering, tiered gateway towers with a barrel-vaulted crown. The temple has many; the southern one is the tallest. The model shows a simplified tiered form.', 'படிப்படியாகச் சிறுக்கும் அடுக்குகளும் மேலே வளைந்த கூரையும் கொண்ட நுழைவாயில் கோபுரங்கள். இக்கோயிலில் பல உள்ளன; தெற்குக் கோபுரமே உயரமானது. மாதிரியில் எளிய அடுக்கு வடிவம்.'), offset: { x: 0, y: 9, z: 13 }, cameraOffset: { x: 11, y: 7, z: 19 } },
      { id: 'sacred-tank', noteType: 'tradition', title: E('Sacred Tank (Potramarai Kulam)', 'புனிதக் குளம் (பொற்றாமரைக் குளம்)'), summary: E('A rectangular tank inside the complex, often called the Golden Lily Tank. Tradition links it to a legend of an ancient Tamil literary assembly, a narrative rather than proven history.', 'வளாகத்தின் உள்ளே உள்ள செவ்வகக் குளம்; பொற்றாமரைக் குளம் எனப்படும். பழந்தமிழ்ச் சங்கம் பற்றிய கதையுடன் மரபு இதை இணைக்கிறது; இது நிரூபிக்கப்பட்ட வரலாறு அல்ல, மரபுக் கதை.'), offset: { x: -4, y: 0.7, z: 2.5 }, cameraOffset: { x: 6, y: 10, z: 11 } },
      { id: 'mandapam', noteType: 'documented', title: E('Mandapam (pillared hall)', 'மண்டபம் (தூண் மண்டபம்)'), summary: E('Mandapams are columned halls for ceremonies and gatherings. The complex includes famous halls with richly carved pillars. The model draws a simplified colonnade.', 'சடங்குகளுக்கும் கூடுகைகளுக்கும் பயன்படும் தூண் மண்டபங்கள்; இவ்வளாகத்தில் செதுக்கல் நிறைந்த புகழ்பெற்ற மண்டபங்கள் உள்ளன. மாதிரியில் எளிய தூண் வரிசை.'), offset: { x: 5.5, y: 1.5, z: 5.5 }, cameraOffset: { x: 9, y: 7, z: 12 } },
    ],
  },
  {
    id: 'thirumalai-nayakkar-mahal', kind: 'palace', group: 'cultural', position: { x: 32, y: 0, z: 28 }, r: 16, hx: 11, hz: 13, pinH: 12,
    name: E('Thirumalai Nayakkar Mahal', 'திருமலை நாயக்கர் மஹால்'), type: E('Palace · Nayak-era architecture', 'அரண்மனை · நாயக்கர் கட்டடக்கலை'),
    tagline: E('A palace of towering columns', 'உயர்ந்த தூண்களின் அரண்மனை'),
    overview: E('Only part of the original palace complex survives. The remaining courtyard and halls blend Dravidian and Islamic-influenced design.', 'அசல் அரண்மனை வளாகத்தின் ஒரு பகுதி மட்டுமே எஞ்சியுள்ளது. எஞ்சிய முற்றமும் மண்டபங்களும் திராவிட, இஸ்லாமியத் தாக்கமுள்ள வடிவமைப்புகளின் கலவை.'),
    locationContext: E('A short distance south-east of the temple in the old city. Placed close to the temple here for clarity (not to scale).', 'பழைய நகரில் கோயிலுக்குத் தென்கிழக்கே சிறிது தொலைவில் உள்ளது. தெளிவுக்காக இங்கே கோயிலுக்கு அருகில் வைக்கப்பட்டுள்ளது (அளவுக்கேற்ப அல்ல).'),
    architectureNotes: E('A large courtyard ringed by tall columns, scalloped arches, stucco ornament and a domed hall.', 'உயர்ந்த தூண்கள் சூழ்ந்த பெரிய முற்றம், பல மடிப்பு வளைவுகள், சுதை அலங்காரம், குவிமாட மண்டபம்.'),
    historyNotes: E('Generally dated to around 1636 CE under Thirumalai Nayak. The surviving portion is a fraction of the original and was restored later.', 'மன்னர் திருமலை நாயக்கரின் ஆட்சியில் சுமார் கி.பி. 1636 இல் கட்டப்பட்டதாகப் பொதுவாகக் கருதப்படுகிறது. எஞ்சிய பகுதி அசலின் சிறு பகுதியே; பிற்காலத்தில் புதுப்பிக்கப்பட்டது.'),
    traditionAndLegendNotes: E('Popular accounts describe a grand lost palace and stories about the king; many are local narrative, not verified record.', 'பிரம்மாண்டமான மறைந்த அரண்மனை, மன்னரைப் பற்றிய கதைகள் எனப் பல வழிக்கதைகள் உண்டு; பலவும் உள்ளூர்க் கதைகளே, சரிபார்க்கப்பட்ட பதிவுகள் அல்ல.'),
    cameraFocus: { position: { x: 60, y: 18, z: 62 }, target: { x: 32, y: 2, z: 28 } },
    references: wiki('Thirumalai_Nayak_Palace', 'Overview (Wikipedia)'),
    hotspots: [
      { id: 'courtyard-columns', noteType: 'documented', title: E('Courtyard & columns', 'முற்றமும் தூண்களும்'), summary: E('Tall columns surround an open courtyard, among the most recognisable surviving parts of the palace.', 'திறந்த முற்றத்தைச் சுற்றி உயர்ந்த தூண்கள்; அரண்மனையில் எஞ்சியுள்ள மிக அறியப்பட்ட பகுதிகளில் ஒன்று.'), offset: { x: 0, y: 3, z: 1 }, cameraOffset: { x: 6, y: 5, z: 9 } },
      { id: 'arches', noteType: 'documented', title: E('Scalloped arches', 'பல மடிப்பு வளைவுகள்'), summary: E('Multi-lobed arches reflect a mix of regional building traditions. In the model they are simple arches.', 'பல மடிப்பு வளைவுகள் வட்டாரக் கட்டடக் கலை மரபுகளின் கலவையைக் காட்டுகின்றன; மாதிரியில் எளிய வளைவுகள்.'), offset: { x: -5, y: 5, z: -2 }, cameraOffset: { x: 4, y: 3, z: 9 } },
      { id: 'dome-hall', noteType: 'simulated', title: E('Domed hall', 'குவிமாட மண்டபம்'), summary: E('A domed hall sits at the rear of the courtyard. The dome here is a simple hemisphere.', 'முற்றத்தின் பின்புறம் குவிமாட மண்டபம் உள்ளது; மாதிரியில் எளிய அரைக்கோளம்.'), offset: { x: 0, y: 6, z: -6 }, cameraOffset: { x: 8, y: 6, z: 8 } },
    ],
  },
  {
    id: 'vaigai-river', kind: 'river', group: 'nature', position: { x: -4, y: 0, z: -30 }, r: 20, hx: 0, hz: 0, pinH: 7,
    name: E('Vaigai River', 'வைகை ஆறு'), type: E('River · Urban context', 'ஆறு · நகரச் சூழல்'),
    tagline: E('The river that shaped a city', 'நகரை வடிவமைத்த ஆறு'),
    overview: E('The Vaigai shaped the settlement of Madurai. Flow varies strongly by season and the riverbed can be dry for long periods.', 'வைகை மதுரையின் உருவாக்கத்தை வடிவமைத்தது. நீரோட்டம் பருவத்துக்கேற்ப மிகவும் மாறுபடும்; நீண்ட காலம் ஆற்றுப்படுகை வறண்டும் இருக்கலாம்.'),
    locationContext: E('Along the northern side of the old city. In the model it is a straight band north of the temple (not to scale).', 'பழைய நகரின் வடக்கு ஓரத்தில் ஓடுகிறது. மாதிரியில் கோயிலுக்கு வடக்கே நேரான பட்டையாக (அளவுக்கேற்ப அல்ல).'),
    architectureNotes: E('The riverfront has bridges and ghats. The model shows one stylized bridge.', 'ஆற்றங்கரையில் பாலங்களும் படித்துறைகளும் உள்ளன; மாதிரியில் ஒரு எளிய பாலம்.'),
    historyNotes: E('The river appears in classical Tamil literature. Several bridges link the north and south banks of the modern city.', 'வைகை பழந்தமிழ் இலக்கியங்களில் குறிப்பிடப்படுகிறது. நவீன நகரின் வடக்கு, தெற்குக் கரைகளை இணைக்கும் பல பாலங்கள் உள்ளன; .'),
    traditionAndLegendNotes: E('In the Chithirai festival, tradition describes Kallazhagar entering the river; devotees gather at the riverbed as living religious practice.', 'சித்திரைத் திருவிழாவில் கள்ளழகர் வைகையில் இறங்குவதாக மரபு கூறுகிறது; பக்தர்கள் ஆற்றுப்படுகையில் கூடுவது வாழும் சமய வழக்கம்.'),
    cameraFocus: { position: { x: 24, y: 22, z: 4 }, target: { x: -4, y: 0, z: -30 } },
    references: wiki('Vaigai_River', 'Overview (Wikipedia)'),
    simulationNote: E('Water flow and the traffic on the bridge are SIMULATED decorative animation. Real flow is seasonal and often much lower.', 'நீரோட்டமும் பாலத்தில் செல்லும் வாகனங்களும் அலங்கார உருவகப்படுத்தல் அசைவுகள்; உண்மை ஓட்டம் பருவகாலத்தைச் சார்ந்தது, பெரும்பாலும் மிகக் குறைவு.'),
    hotspots: [
      { id: 'riverbed', noteType: 'simulated', title: E('Seasonal riverbed', 'பருவகால ஆற்றுப்படுகை'), summary: E('The Vaigai flows mainly in the wet season. The moving ripples are simulated and do not show real flow.', 'வைகை முக்கியமாக மழைக்காலத்தில் பாய்கிறது; நகரும் அலைக்கோடுகள் உருவகப்படுத்தப்பட்டவை.'), offset: { x: 0, y: 0.5, z: 0 }, cameraOffset: { x: 4, y: 9, z: 14 } },
      { id: 'city-bridge', noteType: 'simulated', title: E('River crossing', 'ஆற்றைக் கடக்கும் பாலம்'), summary: E('Bridges link the old city with the north bank. This stylized bridge carries simulated vehicles.', 'பாலங்கள் பழைய நகரை வடகரையுடன் இணைக்கின்றன; இந்த எளிய பாலத்தில் உருவகப்படுத்தப்பட்ட வாகனங்கள்.'), offset: { x: 10, y: 2, z: 0 }, cameraOffset: { x: 8, y: 8, z: 12 } },
      { id: 'festival-ghat', noteType: 'tradition', title: E('Festival gathering place', 'திருவிழாக் கூடும் இடம்'), summary: E('During Chithirai, large crowds gather at the river, a living tradition whose details vary each year.', 'சித்திரைத் திருவிழாவில் பெரும் கூட்டம் ஆற்றங்கரையில் கூடுகிறது; ஆண்டுதோறும் மாறுபடும் வாழும் மரபு.'), offset: { x: -10, y: 1, z: 3 }, cameraOffset: { x: -4, y: 8, z: 13 } },
    ],
  },
  {
    id: 'mariamman-teppakulam', kind: 'tank', group: 'nature', position: { x: 38, y: 0, z: -4 }, r: 16, hx: 13, hz: 13, pinH: 9,
    name: E('Mariamman Teppakulam', 'மாரியம்மன் தெப்பக்குளம்'), type: E('Temple tank · Festival site', 'கோயில் குளம் · திருவிழா இடம்'),
    tagline: E('A vast tank alive with festival lamps', 'திருவிழா விளக்குகளால் ஒளிரும் பெருங்குளம்'),
    overview: E('A very large square temple tank with a central pavilion, linked with the annual float festival. Water levels vary and it may be low or dry outside festival preparations.', 'நடுவில் மண்டபத்துடன் கூடிய மிகப்பெரிய சதுரக் கோயில் குளம்; ஆண்டு தெப்பத் திருவிழாவுடன் தொடர்புடையது. நீர்மட்டம் மாறுபடும்; திருவிழா ஏற்பாடுகளுக்கு வெளியே குறைந்தோ வறண்டோ இருக்கலாம்.'),
    locationContext: E('East of the old city centre. Placed close to the temple here for clarity (not to scale).', 'பழைய நகர மையத்தின் கிழக்கே உள்ளது. தெளிவுக்காக இங்கே கோயிலுக்கு அருகில் வைக்கப்பட்டுள்ளது (அளவுக்கேற்ப அல்ல).'),
    architectureNotes: E('A square tank with stepped sides and a central mandapam with corner towers.', 'படிக்கட்டுப் பக்கங்களுடன் சதுரக் குளம்; நடுவில் மூலைக் கோபுரங்களுடன் மண்டபம்.'),
    historyNotes: E('Generally attributed to Thirumalai Nayak in the 17th century (around 1645 CE). It measures roughly 300 m on each side.', 'பொதுவாக 17ஆம் நூற்றாண்டில் (சுமார் கி.பி. 1645) திருமலை நாயக்கருக்குக் காரணமாகக் கூறப்படுகிறது. ஒவ்வொரு பக்கமும் சுமார் 300 மீ நீளம்.'),
    traditionAndLegendNotes: E('The float festival (Theppam) is a living tradition in which deity images are taken on decorated floats around the tank, usually in the Tamil month of Thai.', 'தெப்பத் திருவிழா வாழும் மரபு; பொதுவாகத் தை மாதத்தில் தெய்வத் திருமேனிகள் அலங்கரிக்கப்பட்ட தெப்பங்களில் குளத்தைச் சுற்றி வலம் வருகின்றன.'),
    cameraFocus: { position: { x: 56, y: 28, z: 32 }, target: { x: 38, y: 0, z: -4 } },
    references: wiki('Mariamman_Teppakulam', 'Overview (Wikipedia)'),
    simulationNote: E('The water surface, lamp glow and tower detail are stylized. The tank is not shown dry or in festival state.', 'நீர்ப்பரப்பு, விளக்கொளி, கோபுர விவரங்கள் கலைநோக்கில் அமைந்தவை; குளம் வறண்ட நிலையிலோ திருவிழா நிலையிலோ காட்டப்படவில்லை.'),
    hotspots: [
      { id: 'tank-steps', noteType: 'documented', title: E('Stepped tank edge', 'படிக்கட்டு ஓரம்'), summary: E('Stone steps descend toward the water on all sides. The model shows a flat rim.', 'எல்லாப் பக்கங்களிலும் கல்படிகள் நீரை நோக்கி இறங்குகின்றன; மாதிரியில் தட்டையான விளிம்பு.'), offset: { x: -8, y: 0.5, z: 0 }, cameraOffset: { x: -6, y: 9, z: 12 } },
      { id: 'central-mandapam', noteType: 'documented', title: E('Central mandapam', 'மைய மண்டபம்'), summary: E('A pavilion with corner towers stands in the middle of the tank, drawn as stacked blocks.', 'குளத்தின் நடுவில் மூலைக் கோபுரங்களுடன் மண்டபம்; அடுக்கப்பட்ட தொகுதிகளாக வரையப்பட்டுள்ளது.'), offset: { x: 0, y: 3, z: 0 }, cameraOffset: { x: 7, y: 7, z: 12 } },
      { id: 'float-festival', noteType: 'tradition', title: E('Float festival (Theppam)', 'தெப்பத் திருவிழா'), summary: E('Decorated floats carry deity images in a lamplit procession, a living tradition that varies by year. No float is animated here.', 'அலங்கரிக்கப்பட்ட தெப்பங்கள் தெய்வத் திருமேனிகளுடன் விளக்கொளியில் வலம் வருவது ஆண்டுதோறும் மாறுபடும் வாழும் மரபு; மாதிரியில் தெப்ப அசைவு இல்லை.'), offset: { x: 0, y: 0.5, z: 6 }, cameraOffset: { x: 0, y: 8, z: 14 } },
    ],
  },
];

// New landmarks: [id, kind, group, x, z, r, hx, hz, name, type, tagline, overview, location, history, tradition|null, wikiPage?]
const N = [
  ['thiruparankundram', 'hillTemple', 'cultural', -60, 62, 16, 15, 15,
    E('Thiruparankundram', 'திருப்பரங்குன்றம்'), E('Hill · Rock-cut temple', 'மலை · குடைவரைக் கோயில்'), E('A hillside abode of Murugan', 'முருகனின் மலையடிவாரக் கோயில்'),
    E('A rock-cut cave temple at the foot of a granite hill, counted among the six sacred abodes of Murugan (Arupadai Veedu).', 'கிரானைட் மலையடிவாரத்தில் உள்ள குடைவரைக் கோயில்; முருகனின் ஆறுபடை வீடுகளில் ஒன்றாகக் கருதப்படுகிறது.'),
    E('South-west of Madurai city, beside the hill.', 'மதுரை நகருக்குத் தென்மேற்கே, மலையை ஒட்டி உள்ளது.'),
    E('The cave temple is generally attributed to the early Pandya period (around the 8th century CE); later rulers added halls and towers.', 'குடைவரைக் கோயில் ஆரம்பகாலப் பாண்டியர் காலத்தைச் (சுமார் 8ஆம் நூற்றாண்டு) சேர்ந்ததாகப் பொதுவாகக் கருதப்படுகிறது; பிற்கால ஆட்சியாளர்கள் மண்டபங்களையும் கோபுரங்களையும் சேர்த்தனர்.'),
    E('Tradition associates the shrine with the wedding of Murugan and Deivanai. This is a religious narrative, not archaeological evidence.', 'முருகன்–தெய்வானை திருமணத்துடன் இத்தலத்தை மரபு இணைக்கிறது. இது சமய மரபுக் கதை, தொல்லியல் சான்று அல்ல.'), 'Thiruparankundram_Murugan_temple'],
  ['alagar-kovil', 'hillTemple', 'cultural', -24, -68, 18, 17, 16,
    E('Alagar Kovil & Pazhamudircholai', 'அழகர்கோவில் & பழமுதிர்சோலை'), E('Hill temples · Forest', 'மலைக் கோயில்கள் · சோலை'), E('Twin hill shrines north of the city', 'நகருக்கு வடக்கே இரட்டை மலைக் கோயில்கள்'),
    E('Alagar Kovil, a Vishnu temple of Kallazhagar, lies at the base of a forested hill; higher on the same hill is Pazhamudircholai, another of Murugan\u2019s six abodes.', 'கள்ளழகர் எழுந்தருளிய அழகர்கோவில் சோலை மலையடிவாரத்தில் உள்ளது; அதே மலையின் மேலே முருகனின் ஆறுபடை வீடுகளில் ஒன்றான பழமுதிர்சோலை உள்ளது.'),
    E('About 20 km north of Madurai.', 'மதுரைக்கு வடக்கே சுமார் 20 கி.மீ.'),
    E('The temple architecture is generally placed across the Pandya and Nayak periods.', 'கோயிலின் கட்டடக்கலை பாண்டியர், நாயக்கர் காலங்களில் பரவியதாகப் பொதுவாகக் கருதப்படுகிறது.'),
    E('In the Chithirai festival, tradition describes Kallazhagar travelling from here to the Vaigai at Madurai, linked with the Meenakshi wedding festivities.', 'சித்திரைத் திருவிழாவில் கள்ளழகர் இங்கிருந்து மதுரை வைகைக்கு எழுந்தருள்வதாக மரபு கூறுகிறது; மீனாட்சி திருக்கல்யாண விழாவுடன் தொடர்புடையது.'), 'Alagar_Koyil'],
  ['gandhi-museum', 'museum', 'cultural', 66, 12, 12, 11, 12,
    E('Gandhi Memorial Museum', 'காந்தி நினைவு அருங்காட்சியகம்'), E('Museum · Palace', 'அருங்காட்சியகம் · அரண்மனை'), E('A palace turned memorial', 'அரண்மனையிலிருந்து நினைவகம்'),
    E('The museum occupies Tamukkam Palace, a Nayak-era building associated with Rani Mangammal, and presents the story of India\u2019s freedom movement.', 'ராணி மங்கம்மாளுடன் தொடர்புடைய நாயக்கர் காலத் தமுக்கம் அரண்மனையில் அமைந்துள்ளது; இந்திய விடுதலை இயக்கத்தின் கதையை விளக்குகிறது.'),
    E('East of the old city, near the Vaigai.', 'பழைய நகருக்குக் கிழக்கே, வைகையை ஒட்டி உள்ளது.'),
    E('The palace dates to the 17th-century Nayak period; the museum was set up in the mid-20th century.', 'அரண்மனை 17ஆம் நூற்றாண்டு நாயக்கர் காலத்தைச் சேர்ந்தது; அருங்காட்சியகம் 20ஆம் நூற்றாண்டின் நடுவில் அமைக்கப்பட்டது.'), null],
  ['pandi-kovil', 'shrine', 'cultural', 64, -12, 11, 10, 10,
    E('Pandi Kovil', 'பாண்டி கோயில்'), E('Folk shrine · Temple', 'நாட்டார் கோயில்'), E('A guardian\u2019s shrine on the ring road', 'ரிங் ரோட்டில் காவல் தெய்வக் கோயில்'),
    E('Pandi Muneeswarar temple is a popular folk shrine on Madurai\u2019s ring road, known for terracotta horse offerings and large festival gatherings.', 'மதுரை ரிங் ரோட்டில் உள்ள பாண்டி முனீஸ்வரர் கோயில் பிரபலமான நாட்டார் கோயில்; களிமண் குதிரை நேர்த்திக்கடன்களுக்கும் பெரிய திருவிழாக் கூட்டங்களுக்கும் பெயர்பெற்றது.'),
    E('On the ring road around the city.', 'நகரைச் சுற்றும் ரிங் ரோட்டில் உள்ளது.'),
    E('A local shrine whose origins are mostly recounted in local tradition; its modern popularity is well noted.', 'உள்ளூர்க் கோயில்; தோற்றம் பெரும்பாலும் உள்ளூர் மரபுக் கதைகளிலேயே சொல்லப்படுகிறது; நவீன காலப் புகழ் நன்கு அறியப்பட்டது.'),
    E('Devotees regard Muneeswarar as a guardian deity, and offerings reflect local custom. These are living traditions, not archaeological claims.', 'பக்தர்கள் முனீஸ்வரரைக் காவல் தெய்வமாகக் கருதுகின்றனர்; நேர்த்திக்கடன்கள் உள்ளூர் வழக்கங்களைப் பிரதிபலிக்கின்றன. இவை வாழும் மரபுகளே, தொல்லியல் கூற்றுகள் அல்ல.'), null],
  ['kalaignar-library', 'library', 'cultural', 24, -52, 10, 9, 9,
    E('Kalaignar Centenary Library', 'கலைஞர் நூற்றாண்டு நூலகம்'), E('Library · Modern', 'நூலகம் · நவீனம்'), E('A modern house of books', 'நவீன நூல் இல்லம்'),
    E('A large public library and learning centre on Nathan Road, opened in 2023.', 'நத்தம் சாலையில் உள்ள பெரிய பொது நூலகமும் கற்றல் மையமும்; 2023 இல் திறக்கப்பட்டது.'),
    E('Puthu Nathan Road, north of the Vaigai.', 'புது நத்தம் சாலை, வைகைக்கு வடக்கே.'),
    E('Opened to the public in July 2023 as a Tamil Nadu government project; it has several floors of reading halls, collections and learning spaces.', '2023 ஜூலையில் தமிழ்நாடு அரசுத் திட்டமாகப் பொதுமக்களுக்குத் திறக்கப்பட்டது; பல தளங்களில் வாசிப்பு அரங்குகள், நூல் தொகுப்புகள், கற்றல் இடங்கள் உள்ளன.'), null],
  ['keezhadi', 'excavation', 'cultural', 74, 52, 14, 13, 13,
    E('Keezhadi (Keeladi)', 'கீழடி'), E('Archaeological site · Museum', 'தொல்லியல் தளம் · அருங்காட்சியகம்'), E('Where an ancient town came to light', 'பண்டைய நகரம் வெளிப்பட்ட இடம்'),
    E('An excavated settlement near Madurai whose brick structures, pottery and inscribed sherds offer evidence of an early urban culture of the Sangam age.', 'மதுரைக்கு அருகே அகழாய்வு செய்யப்பட்ட குடியிருப்புத் தளம்; செங்கல் கட்டுமானங்கள், மட்பாண்டங்கள், எழுத்துப் பொறித்த ஓடுகள் சங்ககால ஆரம்ப நகர்ப்புறப் பண்பாட்டுக்குச் சான்றாகக் கருதப்படுகின்றன.'),
    E('About 12 km south-east of Madurai, in Sivaganga district.', 'மதுரைக்குத் தென்கிழக்கே சுமார் 12 கி.மீ., சிவகங்கை மாவட்டத்தில்.'),
    E('Excavations by the Archaeological Survey of India and later the Tamil Nadu State Department of Archaeology found Tamil-Brahmi inscribed pottery, brick structures and other everyday objects. Radiocarbon dates place the early layers around the 6th century BCE, and scholars continue to study and debate the findings. The site was identified in 2014, a heritage museum opened in March 2023, and an open-air museum showing the excavated brick walls followed in 2026.', 'இந்தியத் தொல்லியல் துறையும் பின்னர் தமிழ்நாடு அரசுத் தொல்லியல் துறையும் நடத்திய அகழாய்வுகளில் தமிழி எழுத்துப் பொறித்த மட்பாண்டங்கள், செங்கல் கட்டுமானங்கள், அன்றாடப் பொருட்கள் கிடைத்தன. கதிரியக்கக் காலக்கணிப்புகள் ஆரம்ப அடுக்குகளைக் கி.மு. 6ஆம் நூற்றாண்டளவில் வைக்கின்றன; கண்டுபிடிப்புகள் குறித்து அறிஞர்கள் தொடர்ந்து ஆய்வு செய்து விவாதிக்கின்றனர். தளம் 2014 இல் அடையாளம் காணப்பட்டது; 2023 மார்ச்சில் பாரம்பரிய அருங்காட்சியகம் திறக்கப்பட்டது; அகழ்ந்த செங்கல் சுவர்களைக் காட்டும் திறந்தவெளி அருங்காட்சியகம் 2026 இல் தொடங்கப்பட்டது.'), null, 'Keezhadi'],
  ['aiims-madurai', 'hospital', 'commercial', -64, 30, 14, 13, 13,
    E('AIIMS Madurai', 'எய்ம்ஸ் மதுரை'), E('Medical institute · Hospital', 'மருத்துவக் கல்வி நிறுவனம்'), E('A new national medical campus', 'புதிய தேசிய மருத்துவ வளாகம்'),
    E('A central-government medical institute planned at Thoppur, developing in phases as a teaching hospital campus.', 'தோப்பூரில் திட்டமிடப்பட்ட மத்திய அரசு மருத்துவக் கல்வி நிறுவனம்; கற்பிக்கும் மருத்துவமனை வளாகமாகக் கட்டம் கட்டமாக உருவாகி வருகிறது.'),
    E('Thoppur, on the outskirts of Madurai.', 'மதுரையின் புறநகர்ப் பகுதியான தோப்பூரில்.'),
    E('A foundation stone was laid in 2019; construction and services have progressed in phases.', '2019 இல் அடிக்கல் நாட்டப்பட்டது; கட்டுமானமும் சேவைகளும் கட்டம் கட்டமாக முன்னேறி வருகின்றன.'), null],
  ['rajaji-hospital', 'hospital', 'commercial', -40, -12, 10, 9, 9,
    E('Government Rajaji Hospital', 'அரசு இராசாசி மருத்துவமனை'), E('Hospital · Government', 'மருத்துவமனை · அரசு'), E('The south\u2019s busy public hospital', 'தெற்கின் பரபரப்பான அரசு மருத்துவமனை'),
    E('A large public teaching hospital serving Madurai and surrounding districts.', 'மதுரைக்கும் சுற்றுவட்டார மாவட்டங்களுக்கும் சேவை செய்யும் பெரிய அரசுக் கற்பிக்கும் மருத்துவமனை.'),
    E('Near the old city.', 'பழைய நகருக்கு அருகில்.'),
    E('Associated with Madurai Medical College, founded in the 1950s.', 'மதுரை மருத்துவக் கல்லூரியுடன் தொடர்புடையது; அது 1950களில் தொடங்கப்பட்டது.'), null],
  ['aravind-eye', 'hospital', 'commercial', -34, 36, 10, 9, 9,
    E('Aravind Eye Hospital', 'அரவிந்த் கண் மருத்துவமனை'), E('Eye care · Hospital', 'கண் மருத்துவம்'), E('From eleven beds to a global model', 'பதினொரு படுக்கைகளிலிருந்து உலக முன்மாதிரி'),
    E('Began in Madurai in 1976 and grew into one of the world\u2019s best-known eye-care systems.', '1976 இல் மதுரையில் தொடங்கி, உலகளவில் அறியப்பட்ட கண் மருத்துவ அமைப்பாக வளர்ந்தது.'),
    E('Anna Nagar, south-west of the old city.', 'பழைய நகருக்குத் தென்மேற்கே அண்ணா நகரில்.'),
    E('Founded in 1976 by Dr G. Venkataswamy with 11 beds; it later grew into a network of hospitals, training and research.', '1976 இல் டாக்டர் ஜி. வெங்கடசாமி 11 படுக்கைகளுடன் தொடங்கினார்; பின்னர் மருத்துவமனைகள், பயிற்சி, ஆராய்ச்சி வலையமைப்பாக விரிவடைந்தது.'), null, 'Aravind_Eye_Hospital'],
  ['mattuthavani-flower-market', 'market', 'commercial', 66, -44, 11, 10, 10,
    E('Mattuthavani Flower Market', 'மாட்டுத்தாவணி பூ மார்க்கெட்'), E('Market · Flowers', 'சந்தை · பூக்கள்'), E('The home of Madurai malli', 'மதுரை மல்லியின் இல்லம்'),
    E('A busy wholesale market where jasmine, known as Madurai malli, and other flowers are traded in large quantities.', 'மதுரை மல்லி உள்ளிட்ட பூக்கள் பெருமளவில் மொத்தமாக விற்கப்படும் பரபரப்பான சந்தை.'),
    E('Mattuthavani, between the central vegetable market and the MGR Bus Stand.', 'மாட்டுத்தாவணியில், மத்திய காய்கறிச் சந்தைக்கும் எம்ஜிஆர் பேருந்து நிலையத்துக்கும் இடையில்.'),
    E('Wholesale trade moved to Mattuthavani from the old city\u2019s markets, and the integrated central market there opened in 2010. Madurai malli carries a Geographical Indication (GI) tag.', 'மொத்த வணிகம் பழைய நகரச் சந்தைகளிலிருந்து மாட்டுத்தாவணிக்கு மாறியது; அங்குள்ள ஒருங்கிணைந்த மத்தியச் சந்தை 2010 இல் திறக்கப்பட்டது. மதுரை மல்லிக்குப் புவிசார் குறியீடு (GI) உண்டு.'), null],
  ['puthu-mandapam', 'mandapam', 'commercial', 25, 6, 5, 4, 4,
    E('Puthu Mandapam & Vilakkuthoon', 'புது மண்டபம் & விளக்குத்தூண்'), E('Old-city market · Heritage hall', 'பழைய நகரச் சந்தை · பாரம்பரிய மண்டபம்'), E('A pillared hall of old-city trade', 'பழைய நகர வணிகத்தின் தூண் மண்டபம்'),
    E('Puthu Mandapam, near the eastern gateway of the Meenakshi temple, is a long pillared hall long used by tailors and booksellers; the nearby Vilakkuthoon area belongs to the old city\u2019s market streets.', 'மீனாட்சி கோயிலின் கிழக்கு வாயில் அருகே உள்ள புது மண்டபம் தையல்காரர்களும் புத்தக வணிகர்களும் நெடுங்காலம் பயன்படுத்திய நீண்ட தூண் மண்டபம்; அருகிலுள்ள விளக்குத்தூண் பகுதி பழைய நகரச் சந்தைத் தெருக்களைச் சேர்ந்தது.'),
    E('East of the Meenakshi temple.', 'மீனாட்சி கோயிலுக்குக் கிழக்கே.'),
    E('Generally attributed to Thirumalai Nayak (17th century); the hall has long served as a market.', 'பொதுவாகத் திருமலை நாயக்கருக்கு (17ஆம் நூற்றாண்டு) உரியதாகக் கூறப்படுகிறது; நெடுங்காலமாகச் சந்தையாகப் பயன்பட்டு வருகிறது.'), null],
  ['madurai-junction', 'station', 'transport', -62, -14, 13, 12, 12,
    E('Madurai Junction', 'மதுரை ஜங்ஷன்'), E('Railway station', 'ரயில் நிலையம்'), E('Where the city meets the rails', 'நகரம் தண்டவாளத்தைச் சந்திக்கும் இடம்'),
    E('The city\u2019s main railway station, linking Madurai with other parts of Tamil Nadu and India.', 'தமிழ்நாட்டின் பிற பகுதிகளுடனும் இந்தியாவுடனும் மதுரையை இணைக்கும் நகரின் முதன்மை ரயில் நிலையம்.'),
    E('Near the Vaigai and the old city.', 'வைகைக்கும் பழைய நகருக்கும் அருகில்.'),
    E('Railways reached Madurai in the 19th century, and the junction has long been the city’s main rail hub.', '19ஆம் நூற்றாண்டில் ரயில் மதுரையை அடைந்தது; இந்த ஜங்ஷன் நெடுங்காலமாக நகரின் முதன்மை ரயில் மையம்.'), null],
  ['mgr-bus-stand', 'bus', 'transport', 46, -46, 10, 9, 9,
    E('MGR Bus Stand', 'எம்ஜிஆர் பேருந்து நிலையம்'), E('Bus terminus', 'பேருந்து நிலையம்'), E('The city\u2019s long-distance gateway', 'நகரின் நெடுந்தூரப் பேருந்து வாசல்'),
    E('Madurai\u2019s large integrated bus terminus, handling many long-distance and intercity buses.', 'மதுரையின் பெரிய ஒருங்கிணைந்த பேருந்து நிலையம்; பல நெடுந்தூர, நகரிடைப் பேருந்துகளைக் கையாள்கிறது.'),
    E('North-east of the old city, on the Mattuthavani side of Madurai.', 'பழைய நகருக்கு வடகிழக்கே, மதுரையின் மாட்டுத்தாவணிப் பகுதியில்.'),
    E('Opened in 1999 as the Mattuthavani Integrated Bus Terminus to ease congestion in the old city, it was renamed M.G.R. Bus Stand in October 2017.', 'பழைய நகரின் நெரிசலைக் குறைக்க 1999 இல் மாட்டுத்தாவணி ஒருங்கிணைந்த பேருந்து முனையமாகத் திறக்கப்பட்டது; 2017 அக்டோபரில் எம்.ஜி.ஆர். பேருந்து நிலையம் எனப் பெயர் மாற்றப்பட்டது.'), null],
  ['periyar-bus-stand', 'bus', 'transport', -34, 14, 9, 8, 8,
    E('Periyar Bus Stand', 'பெரியார் பேருந்து நிலையம்'), E('Bus terminus', 'பேருந்து நிலையம்'), E('A central hub near the old city', 'பழைய நகருக்கு அருகிலுள்ள மைய நிலையம்'),
    E('A central city bus station for local and nearby-town services.', 'உள்ளூர், அருகிலுள்ள ஊர்ப் பேருந்துகளுக்கான நகர மைய நிலையம்.'),
    E('Close to the old city and the Vaigai.', 'பழைய நகருக்கும் வைகைக்கும் அருகில்.'),
    E('Formerly the Madurai Central Bus Stand, it was renamed Periyar Bus Stand and remains the main city-bus hub near the old city.', 'முன்பு மதுரை மத்தியப் பேருந்து நிலையம்; பெரியார் பேருந்து நிலையம் எனப் பெயர் மாற்றப்பட்டது; பழைய நகருக்கு அருகிலுள்ள முதன்மை நகரப் பேருந்து மையமாகத் தொடர்கிறது.'), null],
  ['madurai-airport', 'airport', 'transport', 28, 62, 26, 24, 12,
    E('Madurai Airport', 'மதுரை விமான நிலையம்'), E('Airport', 'விமான நிலையம்'), E('Madurai\u2019s wings', 'மதுரையின் சிறகுகள்'),
    E('Connects the city with several Indian cities and a few international destinations.', 'நகரை பல இந்திய நகரங்களுடனும் சில வெளிநாட்டுப் பயண இடங்களுடனும் இணைக்கிறது.'),
    E('South of the city, near Avaniyapuram.', 'நகருக்குத் தெற்கே அவனியாபுரம் அருகில்.'),
    E('A long-standing airport serving southern Tamil Nadu and the main air gateway for visitors to Madurai.', 'தென் தமிழ்நாட்டுக்குச் சேவை செய்யும் நெடுநாள் விமான நிலையம்; மதுரைக்கு வருவோருக்கான முதன்மை விமான வாசல்.'), null],
  ['yanaimalai', 'hill', 'nature', 50, -72, 17, 16, 14,
    E('Yanaimalai', 'யானைமலை'), E('Hill · Nature & heritage', 'மலை · இயற்கை & பாரம்பரியம்'), E('The elephant-shaped hill', 'யானை வடிவ மலை'),
    E('A long rocky hill whose outline resembles a resting elephant, with Jain heritage and a rock-cut temple.', 'ஓய்வெடுக்கும் யானையை ஒத்த நீண்ட பாறை மலை; சமணப் பாரம்பரியமும் குடைவரைக் கோயிலும் உள்ளன.'),
    E('North-east of Madurai.', 'மதுரைக்கு வடகிழக்கே.'),
    E('Jain beds with Tamil-Brahmi inscriptions are found on the hill, and a rock-cut Narasimha temple lies at its base.', 'மலையில் தமிழி எழுத்துடன் சமணப் படுகைகள் இருப்பதாகவும் அடிவாரத்தில் குடைவரை நரசிம்மர் கோயில் இருப்பதாகவும் தெரிவிக்கப்படுகிறது.'),
    E('Local tradition links the hill\u2019s shape to a legend of a demon-elephant turned to stone. This is a traditional narrative, not history.', 'அசுர யானை கல்லாக மாறிய கதையுடன் மலையின் வடிவத்தை உள்ளூர் மரபு இணைக்கிறது; இது மரபுக் கதை, வரலாறு அல்ல.'), null],
  ['samanar-malai', 'hill', 'nature', -58, -70, 14, 13, 13,
    E('Samanar Malai', 'சமணர் மலை'), E('Hill · Jain heritage', 'மலை · சமணப் பாரம்பரியம்'), E('Rock beds of ancient ascetics', 'பண்டைய துறவிகளின் பாறைப் படுகைகள்'),
    E('Rocky hills near Keelakuyilkudi with natural shelters, Jain relief carvings and ancient inscriptions.', 'கீழக்குயில்குடி அருகே இயற்கைப் பாறை உறைவிடங்கள், சமணப் புடைப்புச் சிற்பங்கள், பண்டைய கல்வெட்டுகளுடன் கூடிய பாறை மலைகள்.'),
    E('West of Madurai, near Keelakuyilkudi.', 'மதுரைக்கு மேற்கே கீழக்குயில்குடி அருகில்.'),
    E('Rock beds and Tamil-Brahmi inscriptions here are generally dated to the early centuries BCE–CE; some sculptures are later.', 'இங்குள்ள பாறைப் படுகைகளும் தமிழி கல்வெட்டுகளும் பொதுவாகக் கி.மு.–கி.பி. ஆரம்ப நூற்றாண்டுகளைச் சேர்ந்தவை எனக் கருதப்படுகின்றன; சில சிற்பங்கள் பிற்காலத்தவை.'), null],
  ['elcot-it-park', 'itpark', 'technology', -60, -46, 12, 11, 11,
    E('ELCOT IT Park', 'எல்காட் ஐடி பார்க்'), E('IT park', 'தகவல் தொழில்நுட்பப் பூங்கா'), E('Madurai\u2019s tech campus', 'மதுரையின் தொழில்நுட்ப வளாகம்'),
    E('A government-promoted information technology park at Ilandaikulam with office space for software and services firms.', 'இளந்தைக்குளத்தில் மென்பொருள், சேவை நிறுவனங்களுக்கு அலுவலக இடம் தரும் அரசு ஊக்குவித்த தகவல் தொழில்நுட்பப் பூங்கா.'),
    E('Ilandaikulam, on the city\u2019s outskirts.', 'நகரின் புறநகரில் இளந்தைக்குளம்.'),
    E('Promoted by ELCOT (Electronics Corporation of Tamil Nadu) to take IT beyond Chennai.', 'ஐடி தொழிலைச் சென்னைக்கு வெளியேயும் கொண்டு செல்ல எல்காட் (தமிழ்நாடு மின்னணுக் கழகம்) ஊக்குவித்தது.'), null],
  ['vadapalanji-it', 'itpark', 'technology', -14, 62, 12, 11, 11,
    E('Vadapalanji IT Park', 'வடபழஞ்சி ஐடி பார்க்'), E('IT park · Industrial area', 'ஐடி பூங்கா · தொழிற்பகுதி'), E('A new tech corridor', 'புதிய தொழில்நுட்ப வளாகம்'),
    E('Vadapalanji is a developing industrial and IT area on the city\u2019s southern side, with campuses at various stages.', 'நகரின் தெற்குப் பக்கம் உருவாகி வரும் தொழில், ஐடி பகுதி; வளாகங்கள் பல்வேறு கட்டங்களில் உள்ளன.'),
    E('Vadapalanji, south of the city.', 'நகருக்குத் தெற்கே வடபழஞ்சி.'),
    E('Announced as a technology and industrial cluster.', 'தொழில்நுட்ப, தொழில் தொகுப்பாக அறிவிக்கப்பட்டது.'), null],
];

const fromTemplate = (n) => {
  const [id, kind, group, x, z, r, hx, hz, name, type, tagline, overview, loc, hist, trad, wp] = n;
  const K = KINDS[kind];
  const t = { x, y: Math.min(K.pin * 0.2, 4), z };
  const d = Math.max(hx, hz);
  return {
    id, kind, group, position: { x, y: 0, z }, r, hx, hz, pinH: K.pin, name, type, tagline, overview,
    locationContext: loc, architectureNotes: K.arch, historyNotes: hist, traditionAndLegendNotes: trad || null,
    simulationNote: SIM,
    cameraFocus: { position: { x: x + d * 1.5 + 10, y: d * 1.7 + 18, z: z + d * 2 + 14 }, target: t },
    references: wp ? wiki(wp, 'Overview (Wikipedia)') : [],
    hotspots: K.hs.map((h) => ({
      id: h.id, noteType: h.noteType, title: h.title, summary: h.summary,
      offset: { x: h.fx * r, y: h.fy, z: h.fz * r }, cameraOffset: { x: r * 0.7 + 4, y: r * 0.5 + 4, z: r + 6 },
    })),
  };
};

const SIM_CORE = E(
  'Towers, walls, tank, columns and arches are simplified blocks. Proportions, counts, colours and layout are stylized, not an exact reconstruction.',
  'கோபுரங்கள், சுவர்கள், குளம், தூண்கள், வளைவுகள் எளிமைப்படுத்தப்பட்ட தொகுதிகள். விகிதங்கள், எண்ணிக்கை, நிறங்கள், அமைப்பு கலைநோக்கில் அமைந்தவை; துல்லியமான மறுகட்டமைப்பு அல்ல.'
);
const all = [...CORE.map((c) => ({ simulationNote: SIM_CORE, ...c })), ...N.map(fromTemplate)];
const order = ['meenakshi-temple', 'thiruparankundram', 'alagar-kovil', 'thirumalai-nayakkar-mahal', 'gandhi-museum', 'pandi-kovil', 'kalaignar-library', 'keezhadi',
  'aiims-madurai', 'rajaji-hospital', 'aravind-eye', 'mattuthavani-flower-market', 'puthu-mandapam', 'madurai-junction', 'mgr-bus-stand', 'periyar-bus-stand', 'madurai-airport',
  'vaigai-river', 'mariamman-teppakulam', 'yanaimalai', 'samanar-malai', 'elcot-it-park', 'vadapalanji-it'];
export const LANDMARKS = order.map((id) => all.find((l) => l.id === id));
export const getLandmark = (id) => LANDMARKS.find((l) => l.id === id) || null;
export const getHotspot = (lm, hid) => (lm ? lm.hotspots.find((h) => h.id === hid) || null : null);
