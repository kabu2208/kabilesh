export type DisasterId = 'flood' | 'cyclone' | 'fire' | 'earthquake';

export type DisasterGuide = {
  id: DisasterId;
  title: string;
  tagline: string;
  doNow: readonly string[];
  neverDo: readonly string[];
  after: readonly string[];
  sourceName: string;
  sourceUrl: string;
};

export const NDMA_SOURCE_NAME =
  'NDMA India — National Disaster Management Authority (Government of India)';
export const NDMA_SOURCE_URL = 'https://ndma.gov.in';

export const DISASTER_GUIDES: readonly DisasterGuide[] = [
  {
    id: 'flood',
    title: 'Flood',
    tagline: 'Move to higher ground and avoid flood water.',
    doNow: [
      'Move immediately to higher ground or upper floors if water is rising.',
      'Turn off main electricity and gas supply before evacuating.',
      'Listen to official alerts on radio, TV, or SACHET / NDMA updates.',
      'Carry drinking water, dry food, medicines, torch, and essential documents in a waterproof bag.',
    ],
    neverDo: [
      'Never walk, swim, or drive through moving or deep flood water.',
      'Never touch electrical switches, appliances, or fallen wires while wet or standing in water.',
      'Never ignore official evacuation orders or return before clearance.',
      'Never let children play in or near drains, culverts, or flooded areas.',
    ],
    after: [
      'Return only after local authorities declare the area safe.',
      'Check for structural cracks, gas leaks, and electrical damage before entering.',
      'Boil or disinfect drinking water and avoid food that touched flood water.',
      'Document visible damage safely and watch out for snakes, insects, and loose debris.',
    ],
    sourceName: NDMA_SOURCE_NAME,
    sourceUrl: 'https://ndma.gov.in/Natural-Hazards/Floods/Do-Donts',
  },
  {
    id: 'cyclone',
    title: 'Cyclone',
    tagline: 'Stay indoors away from windows until all-clear.',
    doNow: [
      'Board up or tape glass windows and secure loose outdoor objects.',
      'Stay inside the strongest interior room away from doors and windows.',
      'Switch off electrical mains and gas connections if instructed or during severe surge.',
      'Keep emergency supplies, charged phone/power bank, torch, and dry rations ready.',
    ],
    neverDo: [
      'Never step outside during the calm "eye" of the cyclone — violent winds can resume suddenly.',
      'Never shelter under tall trees, hoardings, or weak tin-roof structures.',
      'Never venture into the sea or coastal areas during cyclone warnings.',
      'Never spread unverified rumours; follow IMD and NDMA advisories.',
    ],
    after: [
      'Wait for the official all-clear message before leaving shelter.',
      'Watch carefully for fallen power lines, damaged poles, and broken glass.',
      'Report downed cables and blocked roads to local authorities.',
      'Inspect the building for roof, wall, or water damage before normal use.',
    ],
    sourceName: NDMA_SOURCE_NAME,
    sourceUrl: 'https://ndma.gov.in/Natural-Hazards/Cyclone/Do-Donts',
  },
  {
    id: 'fire',
    title: 'Fire',
    tagline: 'Get out, stay low under smoke, and call for help.',
    doNow: [
      'Raise the alarm immediately and evacuate everyone using stairs.',
      'Stay low or crawl below smoke where the air is cleaner.',
      'Close doors behind you as you exit to slow the spread of fire and smoke.',
      'If clothes catch fire: Stop, Drop, and Roll to smother the flames.',
      'Call Fire & Emergency Services (101 / 112) from a safe location outside.',
    ],
    neverDo: [
      'Never use elevators or lifts during a fire.',
      'Never open a door that feels hot to the touch.',
      'Never throw water on electrical or oil/grease fires.',
      'Never go back inside a burning building for belongings or documents.',
    ],
    after: [
      'Stay at the safe assembly point until firefighters declare the building safe.',
      'Seek immediate medical help for burns or smoke inhalation.',
      'Keep utilities disconnected until inspected by qualified technicians.',
      'Record damage only after authorities clear the site for re-entry.',
    ],
    sourceName: NDMA_SOURCE_NAME,
    sourceUrl: 'https://ndma.gov.in/Man-made-Hazards/Fire/Do-Donts',
  },
  {
    id: 'earthquake',
    title: 'Earthquake',
    tagline: 'Drop, Cover, and Hold On until shaking stops.',
    doNow: [
      'Indoors: Drop to hands and knees, take Cover under a sturdy table, and Hold On.',
      'Stay away from windows, glass partitions, tall shelves, and hanging objects.',
      'Outdoors: Move to an open area clear of buildings, trees, streetlights, and power lines.',
      'If driving: Pull over safely away from bridges, overpasses, and wires; stay inside.',
    ],
    neverDo: [
      'Never rush outside or use staircases while the ground is still shaking.',
      'Never use elevators during or immediately after an earthquake.',
      'Never light matches, candles, or switches if you suspect a gas leak.',
      'Never stand in a doorway hoping it will protect you from falling debris.',
    ],
    after: [
      'Expect aftershocks and be ready to Drop, Cover, and Hold On again.',
      'Check yourself and others for injuries and evacuate damaged buildings calmly.',
      'Turn off gas if you smell a leak, and stay away from cracked walls or downed wires.',
      'Keep phone lines free for emergency calls; use SMS or official alerts when possible.',
    ],
    sourceName: NDMA_SOURCE_NAME,
    sourceUrl: 'https://ndma.gov.in/Natural-Hazards/Earthquakes/Do-Donts',
  },
];
