import type { CodexCard, MissionMetadata } from '../types/game';

export const HERITAGE_CODEX: CodexCard[] = [
  {
    id: 'globigerina_limestone',
    title: 'Globigerina Limestone',
    malteseTerm: 'Ġebla tal-Franka',
    era: '3600 BC – Present',
    summary:
      'Malta’s warm honey-gold stone is soft enough to carve with simple tools yet hardens in the sun. Ancient builders used it to raise temples older than the Egyptian pyramids.',
  },
  {
    id: 'pastizzi',
    title: 'Pastizzi',
    malteseTerm: 'Pastizzerija',
    era: 'Traditional Maltese Kitchen',
    summary:
      'Flaky golden pastries filled with creamy ricotta or spiced peas, baked hot in neighborhood pastizzeriji. A quick bite gives workers and travelers energy for the whole day!',
  },
  {
    id: 'luzzu_eye',
    title: 'Luzzu & Eye of Horus',
    malteseTerm: 'Luzzu & Għajn',
    era: 'Ancient Mediterranean',
    summary:
      'Brightly painted in yellow, red, blue, and green, the traditional Maltese fishing boat carries a painted eye on its bow. Fishermen believe the Għajn watches over them at sea.',
  },
  {
    id: 'hajt_tas_sejjieh',
    title: 'Dry-Stone Rubble Wall',
    malteseTerm: 'Ħajt tas-Sejjieħ',
    era: 'Prehistoric – Present',
    summary:
      'Built by stacking limestone rocks without any mortar, these walls protect terraced fields from wind and rain. They also slow down intruders trying to cross the countryside!',
  },
  {
    id: 'mdina_silent_city',
    title: 'Mdina: The Silent City',
    malteseTerm: 'L-Imdina',
    era: '218 BC – Present',
    summary:
      'Perched on a high rocky plateau in central Malta, ancient Melite could spot approaching ships from miles away. Its thick golden walls made it Malta’s strongest hilltop fortress.',
  },
  {
    id: 'knights_st_john',
    title: 'Knights of St. John',
    malteseTerm: 'Il-Kavallieri',
    era: '1530 – 1798 AD',
    summary:
      'In 1565, the Knights and Maltese militia defended Grand Harbour together against a huge armada during the Great Siege. Their courage kept the harbour forts standing until help arrived.',
  },
  {
    id: 'grand_harbour',
    title: 'Grand Harbour Bastions',
    malteseTerm: 'Il-Port il-Kbir',
    era: '1565 AD',
    summary:
      'Malta’s deep natural harbour is framed by rocky peninsulas like Birgu, Senglea, and Fort St. Elmo. Controlling the water meant controlling the lifeline of the entire island.',
  },
  {
    id: 'torri_watchtowers',
    title: 'Coastal Watchtowers',
    malteseTerm: 'Torri ta’ De Redin',
    era: '17th Century',
    summary:
      'Stone watchtowers lined Malta’s cliffs so lookouts could spot sails on the horizon. By lighting signal fires at the top, a warning could travel across the whole island in minutes.',
  },
  {
    id: 'maltese_battaglioni',
    title: 'Maltese Battaglioni',
    malteseTerm: 'Il-Battaljuni Maltin',
    era: '1798 – 1800',
    summary:
      'Local Maltese villagers formed organized militias called Battaglioni to blockade Valletta. Using countryside camps and coastal towers, they worked together to reclaim their island.',
  },
  {
    id: 'operation_pedestal',
    title: 'Operation Pedestal (SS Ohio)',
    malteseTerm: 'Il-Konvoj ta’ Santa Marija',
    era: 'August 1942',
    summary:
      'On 15 August 1942, the damaged tanker SS Ohio was towed into Grand Harbour carrying vital fuel and food. Malta’s people celebrated as the convoy saved the island.',
  },
];

export const CAMPAIGN_MISSIONS: MissionMetadata[] = [
  {
    id: 1,
    title: '3600 BC: The Megalith Builders',
    era: '3600 BC',
    location: 'Qrendi & Xagħra',
    isFree: true,
    mapPin: { xRatio: 0.62, yRatio: 0.72, island: 'malta' },
    shortHook: 'Quarry honey-gold limestone, bake Pastizzi, and raise a monumental temple.',
    starLabels: [
      'Raise the Megalithic Temple Complex',
      'Bake 8 batches of Pastizzi',
      'Finish in under 10 minutes (Luzzu unharmed)',
    ],
    codexIds: ['globigerina_limestone', 'pastizzi', 'luzzu_eye'],
  },
  {
    id: 2,
    title: '218 BC: The Siege of Melite',
    era: '218 BC',
    location: 'Mdina / Rabat Plateau',
    isFree: true,
    mapPin: { xRatio: 0.56, yRatio: 0.58, island: 'malta' },
    shortHook: 'Build dry-stone rubble walls on the high plateau to hold back Roman landings.',
    starLabels: [
      'Hold Melite Citadel until truce',
      'Build 6 Ħajt tas-Sejjieħ walls',
      'Keep all quarries & bakeries intact',
    ],
    codexIds: ['hajt_tas_sejjieh', 'mdina_silent_city'],
  },
  {
    id: 3,
    title: '1565 AD: The Great Siege of Malta',
    era: '1565 AD',
    location: 'Grand Harbour Peninsulas',
    isFree: false,
    mapPin: { xRatio: 0.72, yRatio: 0.60, island: 'malta' },
    shortHook: 'Supply Birgu and Fort St. Elmo by Luzzu until the Gran Soccorso arrives.',
    starLabels: [
      'Survive until the Gran Soccorso',
      'Keep Fort St. Elmo above 50% HP',
      'Operate 3 Luzzu supply boats',
    ],
    codexIds: ['knights_st_john', 'grand_harbour'],
  },
  {
    id: 4,
    title: '1798–1800: The Maltese Insurrection',
    era: '1798 AD',
    location: 'Valletta Perimeter & Coast',
    isFree: false,
    mapPin: { xRatio: 0.25, yRatio: 0.26, island: 'gozo' },
    shortHook: 'Coordinate Maltese Battaglioni and light Torri signal towers across the islands.',
    starLabels: [
      'Complete the Valletta blockade',
      'Light 3 Torri beacons under 8 mins',
      'Train 6 Battaglioni without losing a camp',
    ],
    codexIds: ['torri_watchtowers', 'maltese_battaglioni'],
  },
  {
    id: 5,
    title: 'August 1942: Operation Pedestal',
    era: '1942 AD',
    location: 'Grand Harbour Approaches',
    isFree: false,
    mapPin: { xRatio: 0.44, yRatio: 0.41, island: 'comino' },
    shortHook: 'Escort the damaged tanker SS Ohio safely into Grand Harbour.',
    starLabels: [
      'Dock SS Ohio in Grand Harbour',
      'Keep SS Ohio hull above 60%',
      'Rescue all convoy crews with Luzzu',
    ],
    codexIds: ['operation_pedestal'],
  },
];
