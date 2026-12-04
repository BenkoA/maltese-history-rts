import type { CodexCard, MissionMetadata } from '../types/game';

export const HERITAGE_CODEX: CodexCard[] = [
  {
    id: 'globigerina_limestone',
    title: 'Globigerina Limestone',
    malteseTerm: 'Ġebla tal-Franka',
    era: '3600 BC – Present',
    siteTag: 'Ħaġar Qim, Mnajdra & Ġgantija',
    summary:
      'Malta’s warm honey-gold stone is soft enough to carve with simple tools yet hardens in the sun. Ancient builders used stone sphere rollers (rombli) and aligned Mnajdra’s doorway with the Equinox sunrise!',
    didYouKnow: 'Ġgantija in Gozo uses single limestone blocks weighing over 50 tons!',
    visitPrompt: 'Visit Mnajdra & Ħaġar Qim in Qrendi and spot how the lower temple doorway lines up with the rising sun!',
  },
  {
    id: 'ghar_dalam_cart_ruts',
    title: 'Għar Dalam, First Farmers & Cart Ruts',
    malteseTerm: 'Għar Dalam u Misraħ Għar il-Kbir',
    era: 'Ice Age – c. 2000 BC',
    siteTag: 'Birżebbuġa & Siġġiewi',
    summary:
      'Long before the temples, Ice Age dwarf elephants and hippos roamed Malta! Around 5200 BC the first farmers sailed from Sicily bringing barley (xgħir), wheat, goats, and stone hearths (kenur).',
    didYouKnow: 'At Misraħ Għar il-Kbir ("Clapham Junction"), mysterious parallel grooves called cart ruts crisscross the bare limestone rock!',
    visitPrompt: 'Visit Għar Dalam Cave & Museum in Birżebbuġa to see real Maltese dwarf-elephant fossils up close!',
  },
  {
    id: 'melite_honey',
    title: 'Melite: Island of Golden Honey & Oil',
    malteseTerm: 'Żejt taż-Żebbuġa u Għasel ta’ Malta',
    era: 'Punic & Roman Era (c. 500 BC – 500 AD)',
    siteTag: 'Xemxija Apiary & Rabat',
    summary:
      'Ancient Greeks and Romans called Malta "Melite" from meli (honey)! Islanders kept bees in stone apiaries (migbħa) feeding on wild thyme (sagħtar) and pressed golden olive oil.',
    didYouKnow: 'Even Roman statesman Cicero wrote about the fame of Melite’s honey, fine linen, and peaceful harbours!',
    visitPrompt: 'Hike the Xemxija Heritage Trail to see ancient rock-cut Punic-Roman bee-keeping chambers (apiaries)!',
  },
  {
    id: 'ftira_unesco',
    title: 'UNESCO Maltese Ftira',
    malteseTerm: 'Il-Ftira Maltija (UNESCO 2020)',
    era: 'Medieval – Present',
    siteTag: 'Traditional Stone Bakeries Across Malta & Gozo',
    summary:
      'Ring-shaped, wood-fired sourdough bread crusty on the outside and airy inside, traditionally filled with olive oil, tomatoes, tuna, capers, and olives.',
    didYouKnow: 'In 2020, Il-Ftira became Malta’s very first element inscribed on UNESCO’s Intangible Cultural Heritage of Humanity list!',
    visitPrompt: 'Visit a traditional village stone bakery (forn) in Qormi, Żabbar, or Nadur (Gozo) to smell fresh wood-fired ftira!',
  },
  {
    id: 'ghana_festa_unesco',
    title: 'UNESCO Għana Song & Village Festa',
    malteseTerm: 'L-Għana (2021) u l-Festa (2023)',
    era: '16th Century – Present',
    siteTag: 'Every Parish Square in Malta & Għawdex',
    summary:
      'Alongside Il-Ftira, UNESCO inscribed Maltese rhyming folk song (L-Għana, 2021), the joyful summer Village Festa with band marches and fireworks (2023), and Infjorata flower carpets!',
    didYouKnow: 'In Għana spirtu pront, two singers improvise witty rhyming verses on the spot to acoustic guitar melodies!',
    visitPrompt: 'Listen to a local band club march during your town’s summer Festa and admire the street decorations (armar)!',
  },
  {
    id: 'pastizzi',
    title: 'Pastizzi & Victory Kitchens',
    malteseTerm: 'Pastizzerija u Victory Kitchens',
    era: '19th Century – Present',
    siteTag: 'Rabat & Village Squares',
    summary:
      'Flaky golden pastries filled with creamy ricotta (irkotta) or spiced mushy peas (piżelli). During the 1942 siege, communal Victory Kitchens also cooked hot rations so every family could eat.',
    didYouKnow: 'Is-Serkin (Crystal Palace) near Mdina Gate in Rabat is famous across Malta for hot pastizzi!',
    visitPrompt: 'Ask your family whether they prefer pastizzi tal-irkotta (ricotta) or tal-piżelli (peas) next time you pass Rabat!',
  },
  {
    id: 'luzzu_eye',
    title: 'Luzzu & Eye of Osiris/Horus',
    malteseTerm: 'Luzzu u l-Għajn',
    era: 'Ancient Mediterranean – Present',
    siteTag: 'Marsaxlokk & San Pawl il-Baħar',
    summary:
      'Brightly painted in yellow, red, blue, and green, the traditional Maltese boat carries carved eyes on its bow to watch over fishermen at sea.',
    didYouKnow: 'The painted eye (l-Għajn) links modern Maltese luzzu boats back to ancient Phoenician seafarers!',
    visitPrompt: 'Walk along the Marsaxlokk harbour promenade on Sunday morning and count how many Luzzu eyes you can spot!',
  },
  {
    id: 'hajt_tas_sejjieh',
    title: 'Dry-Stone Rubble Wall',
    malteseTerm: 'Ħajt tas-Sejjieħ',
    era: 'Prehistoric – Present',
    siteTag: 'Maltese & Gozitan Countryside',
    summary:
      'Built by fitting irregular limestone rocks together with zero cement, these walls hold precious soil on terraced hills while letting heavy winter rain drain safely.',
    didYouKnow: 'Traditional ħitan tas-sejjieħ are protected under Maltese national heritage law and shelter lizards, hedgehogs, and wild thyme!',
    visitPrompt: 'On your next countryside walk in Dingli or Gozo, look closely at how small pebbles (laqx) wedge big stones without mortar!',
  },
  {
    id: 'bir_sienja_water',
    title: 'Cisterns & Waterwheels',
    malteseTerm: 'Il-Bir u s-Sienja',
    era: 'Prehistoric – Present',
    siteTag: 'Għawdex, Rabat & Valletta',
    summary:
      'Because Malta has no rivers or permanent lakes, islanders carved deep underground rock cisterns (bjar) and animal-turned waterwheels (sienja) to save every drop of winter rain.',
    didYouKnow: 'Beneath Valletta’s houses and squares, building rules required every new home to carve its own rainwater bir!',
    visitPrompt: 'Look for carved stone well-heads (ħorża tal-bir) in old village courtyards and outside historic farmhouses!',
  },
  {
    id: 'salini_salt_pans',
    title: 'Rock-Cut Salt Pans',
    malteseTerm: 'Is-Salini tal-Melħ',
    era: 'Roman – Present',
    siteTag: 'Xwejni (Għawdex) & Marsaskala',
    summary:
      'Shallow checkerboard pools carved into flat coastal limestone fill with seawater. Under Malta’s hot summer sun, the water evaporates and leaves sparkling white sea salt!',
    didYouKnow: 'Families in Xwejni, Gozo still harvest natural sea salt by hand every summer just like their ancestors!',
    visitPrompt: 'Visit Xwejni Salt Pans on Gozo’s northern coast to see hundreds of geometric salt pools sparkling by the sea!',
  },
  {
    id: 'mdina_silent_city',
    title: 'Mdina: The Silent City',
    malteseTerm: 'L-Imdina (Il-Belt is-Siekta)',
    era: '218 BC – Present',
    siteTag: 'L-Imdina & Rabat Plateau',
    summary:
      'Perched on Malta’s central rocky ridge, ancient Melite negotiated peacefully with Rome in 218 BC and was later reshaped into fortified medieval Madina.',
    didYouKnow: 'Cars are restricted inside Mdina today, earning it the beloved nickname "Il-Belt is-Siekta" (The Silent City).',
    visitPrompt: 'Stand on Mdina’s viewing bastions behind the Cathedral and see how much of Malta you can spot from one hilltop!',
  },
  {
    id: 'norman_universita_1091',
    title: '1091 Normans & Town Università',
    malteseTerm: 'Il-Konti Ruġġieru u l-Università',
    era: '1091 – 1530 AD',
    siteTag: 'L-Imdina & Il-Ċittadella (Għawdex)',
    summary:
      'After Count Roger the Norman sailed to Malta in 1091, medieval Malta & Gozo developed local town councils called L-Università in Mdina and Gozo’s Ċittadella to manage grain and island defenses.',
    didYouKnow: 'Popular legend links Malta’s white-and-red national colours to Count Roger’s banner in 1091!',
    visitPrompt: 'Walk past Banca Giuratale in Mdina or in Gozo’s Ċittadella where the medieval Università council once met!',
  },
  {
    id: 'st_pauls_shipwreck',
    title: 'St. Paul’s Shipwreck',
    malteseTerm: 'Il-Gżejjer ta’ San Pawl',
    era: 'c. 60 AD',
    siteTag: 'San Pawl il-Baħar & Selmunett',
    summary:
      'When a fierce northeast Grigal storm wrecked a Roman grain ship on Selmunett reef, Maltese islanders lit warm bonfires on the beach and welcomed all 276 survivors.',
    didYouKnow: '10 February is a national public holiday in Malta celebrating St. Paul’s shipwreck and Maltese hospitality!',
    visitPrompt: 'From Buġibba or Xemxija, look across the bay at St. Paul’s Islands (Selmunett) and spot the tall stone statue!',
  },
  {
    id: 'knights_st_john',
    title: 'The Great Siege Heroes',
    malteseTerm: 'L-Assedju l-Kbir (1565)',
    era: '1530 – 1798 AD',
    siteTag: 'Il-Birgu, L-Isla & Forti Sant’Iermu',
    summary:
      'Arriving in Birgu in 1530, the Knights and brave Maltese swimmers, masons, women, and children defended Grand Harbour together in 1565 behind Dockyard Creek’s giant floating iron chain.',
    didYouKnow: 'Malta celebrates Il-Vitorja every 8 September with traditional rowing regattas inside Grand Harbour!',
    visitPrompt: 'Explore Fort St. Elmo or Fort St. Angelo in Birgu and watch the harbour water where Luzzu boats cross today!',
  },
  {
    id: 'grand_harbour',
    title: 'Grand Harbour & Valletta',
    malteseTerm: 'Il-Port il-Kbir u l-Belt Valletta',
    era: '1565 – 1566 AD',
    siteTag: 'Valletta & Three Cities',
    summary:
      'Founded in March 1566 on Mount Sciberras (Għolja Xebb ir-Ras) and designed by Francesco Laparelli and Maltese architect Ġlormu Cassar with straight sea-breeze streets.',
    didYouKnow: 'Ġlormu Cassar designed St. John’s Co-Cathedral, the Grand Master’s Palace, and the Auberges of Valletta!',
    visitPrompt: 'Stand at Upper Barrakka Gardens at noon to hear the Saluting Battery echo across Il-Port il-Kbir!',
  },
  {
    id: 'torri_watchtowers',
    title: 'De Redin Coastal Towers',
    malteseTerm: 'It-Torrijiet ta’ De Redin',
    era: '17th Century',
    siteTag: 'Malta, Comino & Gozo Coastline',
    summary:
      'Stone watchtowers stood in clear sight of one another along Malta’s cliffs. Lighting one rooftop fire relayed a warning across the entire archipelago in minutes!',
    didYouKnow: 'Grand Master Martin de Redin funded 13 coastal towers so every bay had eyes on the horizon!',
    visitPrompt: 'Spot Għajn Tuffieħa Tower, Qawra Tower, or St. Mary’s Tower on Comino and look for the next tower on the horizon!',
  },
  {
    id: 'maltese_battaglioni',
    title: '1798 Blockade & Gozo’s Ċittadella',
    malteseTerm: 'Il-Battaljuni u Saverio Cassar (1798)',
    era: '1798 – 1800',
    siteTag: 'L-Imdina, Tas-Samra & Ir-Rabat (Għawdex)',
    summary:
      'Starting in Mdina on 2 September 1798 under Emmanuel Vitale, Canon Caruana, and Dun Mikiel Xerri, Maltese villagers built countryside stone batteries to pen French troops inside Valletta.',
    didYouKnow: 'In Gozo, Archpriest Saverio Cassar freed the Ċittadella in October 1798 and led Gozitan self-government for nearly two years!',
    visitPrompt: 'Visit the 2 September 1798 plaque in Mdina or the Ċittadella in Rabat, Gozo!',
  },
  {
    id: 'operation_pedestal',
    title: 'Santa Marija Convoy (SS Ohio)',
    malteseTerm: 'Il-Konvoj ta’ Santa Marija',
    era: '15 August 1942',
    siteTag: 'Il-Port il-Kbir & Lascaris',
    summary:
      'Lashed between two destroyers and guided by Maltese harbour tugs while families sheltered in rock-cut xelters, the heroic tanker SS Ohio limped into Grand Harbour on Santa Marija Day.',
    didYouKnow: 'King George VI awarded the George Cross to the people of Malta in April 1942—still worn proudly on Malta’s flag!',
    visitPrompt: 'Visit the Malta at War rock-cut shelters in Birgu or the Siege Bell Memorial overlooking Grand Harbour breakwater!',
  },
  {
    id: 'modern_malta',
    title: 'Official Malti (1934) & Modern Malta',
    malteseTerm: 'L-Ilsien Malti (1934), Indipendenza u UE',
    era: '1934, 1964, 1974, 2004, 2008',
    siteTag: 'Floriana & Il-Belt Valletta',
    summary:
      'Maltese became an official language in 1934, followed by Independence (1964), becoming a Republic (1974), joining the European Union (2004), and adopting the Euro (2008).',
    didYouKnow: 'Maltese (Il-Malti) is the only Semitic official language of the European Union!',
    visitPrompt: 'Spot the Independence Monument at The Mall in Floriana on your way into Valletta’s Triton Fountain!',
  },
  {
    id: 'tarxien_temples',
    title: 'Tarxien Spirals & Carvings',
    malteseTerm: 'It-Tempji ta’ Ħal Tarxien',
    era: 'c. 3600–2500 BC',
    siteTag: 'Ħal Tarxien, Malta',
    summary:
      'Flowing spiral reliefs and carved goats and rams decorated Tarxien’s honey-colored blocks, celebrating life, harvest, and community.',
    didYouKnow: 'Original carved blocks from Tarxien are preserved indoors at the National Museum of Archaeology in Valletta!',
    visitPrompt: 'Visit Tarxien Temples along the elevated walkway and count the carved spiral curls!',
  },
  {
    id: 'phoenician_writing',
    title: 'Phoenician Sailors & Cippi',
    malteseTerm: 'L-Alfabet Feniċju',
    era: 'c. 8th–3rd Century BC',
    siteTag: 'Marsaxlokk (Tas-Silġ)',
    summary:
      'Phoenician traders named Malta "Maleth" (Safe Haven) and left twin marble Cippi inscribed in both Phoenician and Ancient Greek.',
    didYouKnow: 'Those twin Maltese Cippi from Marsaxlokk helped scholars decode the entire Phoenician alphabet in 1758!',
    visitPrompt: 'See one of the famous Marsaxlokk Cippi up close at the National Museum of Archaeology on Republic Street!',
  },
  {
    id: 'roman_roads_baths',
    title: 'Domus Romana Mosaics',
    malteseTerm: 'Id-Domus Romana',
    era: '218 BC–535 AD',
    siteTag: 'Rabat, Malta',
    summary:
      'Roman Melite thrived on olive oil, honey, and fine textiles, building columned town houses with intricate pebble-mosaic floors.',
    didYouKnow: 'The famous mosaic of doves drinking from a golden bowl in Rabat used tiny tiles smaller than a grain of rice!',
    visitPrompt: 'Step inside the Domus Romana just outside Mdina Gate in Rabat to see the ancient mosaic of the doves!',
  },
  {
    id: 'maltese_catacombs',
    title: 'Rabat Underground Catacombs',
    malteseTerm: 'Il-Katakombi ta’ San Pawl',
    era: '3rd–6th Century AD',
    siteTag: 'Rabat, Malta',
    summary:
      'Early communities carved peaceful underground galleries and circular stone agape tables in soft limestone beneath Rabat.',
    didYouKnow: 'Punic, Roman, Christian, and Jewish catacombs sit side-by-side in Rabat, showing centuries of shared island life!',
    visitPrompt: 'Explore St. Paul’s or St. Agatha’s Catacombs in Rabat with a flashlight and spot the round carved stone tables!',
  },
  {
    id: 'maltese_language',
    title: 'Resettlement & The Maltese Language',
    malteseTerm: 'Il-Lingwa Maltija (c. 1048 AD)',
    era: 'c. 1048 AD – Present',
    siteTag: 'Across Malta & Għawdex',
    summary:
      'After Malta was largely depopulated following 870 AD, Siculo-Arabic farming families resettled the islands around 1048–1049, planting the living roots of Il-Malti alongside later Romance & English words.',
    didYouKnow: 'Il-Kantilena by Pietru Caxaro (c. 1470) is the oldest known poem in Maltese—and its metaphor is building a house on firm limestone!',
    visitPrompt: 'Look at village names across Malta: Bir- means Well, Marsa- means Harbour, and Ħal- comes from Raħal (Village)!',
  },
  {
    id: 'orders_hospitals',
    title: 'Sacra Infermeria Hospital',
    malteseTerm: 'Is-Sacra Infermeria',
    era: '1574–1798 AD',
    siteTag: 'Valletta Waterfront',
    summary:
      'Built overlooking Grand Harbour, the Knights’ Great Ward was one of the longest and cleanest hospital halls in Europe, welcoming patients of every background.',
    didYouKnow: 'Patients ate from silver plates because silver was easier to keep clean and hygienic!',
    visitPrompt: 'Walk down Triq l-Isptar (Hospital Street) in Valletta to see the giant hall of the Sacra Infermeria!',
  },
  {
    id: 'maltese_crafts_guilds',
    title: 'Windmills, Lace & Filigree',
    malteseTerm: 'Il-Mitħna, Bizzilla u Filigrana',
    era: '16th–19th Century',
    siteTag: 'Xagħra (Gozo) & Maltese Villages',
    summary:
      'Stone windmills (imtieħen tar-riħ) caught sea breezes to grind wheat into flour while artisans wove Gozo bobbin lace (bizzilla) and silver filigree.',
    didYouKnow: 'When the wind blew strong, the miller blew a triton sea-shell horn (bronja) to tell villagers the windmill was grinding!',
    visitPrompt: 'Visit Ta’ Kola Windmill in Xagħra, Gozo to see the giant wooden gears and the miller’s workshop!',
  },
  {
    id: 'suez_canal_malta',
    title: 'Grand Harbour Dockyards',
    malteseTerm: 'It-Tarzna u l-Kanal ta’ Suez',
    era: '1869 Onward',
    siteTag: 'Bormla, L-Isla & Il-Birgu',
    summary:
      'After the Suez Canal opened in 1869, Grand Harbour’s deep limestone creeks became the busiest maritime crossroads in the central Mediterranean.',
    didYouKnow: 'Skilled Maltese boatbuilders and engineers maintained ships sailing all the way between London, Alexandria, and Mumbai!',
    visitPrompt: 'Take the harbour ferry from Valletta to Bormla (Cospicua) and see the historic stone drydocks from the water!',
  },
  {
    id: 'sette_giugno',
    title: 'Sette Giugno & Self-Government',
    malteseTerm: 'Is-Sette Giugno (1919)',
    era: '7 June 1919',
    siteTag: 'Misraħ San Ġorġ, Valletta',
    summary:
      'In June 1919, Maltese citizens stood together during bread shortages and high prices, paving the way for Malta’s first self-governing Parliament in 1921.',
    didYouKnow: '7 June is honoured every year as one of Malta’s five official National Days!',
    visitPrompt: 'Find the Sette Giugno monument in St. George’s Square right outside the Grand Master’s Palace in Valletta!',
  },
];

export const CAMPAIGN_MISSIONS: MissionMetadata[] = [
  {
    id: 1,
    chapterNumber: 1,
    title: 'Ch. 1 — 3600 BC: The Megalith Builders',
    titleMt: 'Kap. 1 — 3600 QK: Il-Bennejja tat-Tempji',
    era: '3600 BC',
    location: 'Qrendi (Mnajdra & Ħaġar Qim) & Xagħra',
    isFree: true,
    mapPin: { xRatio: 0.62, yRatio: 0.72, island: 'malta' },
    shortHook:
      'Quarry honey-gold limestone, align Mnajdra’s Equinox sunrise doorway, and bake barley flatbread on a stone Kenur.',
    shortHookMt:
      'Aqta’ l-Ġebla tal-Franka, allinja d-dawl tax-xemx f’Mnajdra, u aħmi ħobż tax-xgħir fuq il-Kenur.',
    guideName: 'Master Mason Ġanni (with Ġaħan!)',
    guideGreeting:
      'Merħba! Roll golden Ġebla tal-Franka on stone spheres, bake Ħobż tax-Xgħir on our Kenur, and tap the Temple to align the Equinox sunrise!',
    guideGreetingMt:
      'Merħba! Gerbeb il-Ġebla tal-Franka fuq ir-rombli, aħmi ħobż tax-xgħir fuq il-Kenur, u allinja x-xemx fit-Tempju!',
    guidePortrait: 'maltese_builder_01',
    vocab: [
      { mt: 'Ġebla tal-Franka', en: 'Honey Limestone' },
      { mt: 'Kenur u Xgħir', en: 'Stone Hearth & Barley' },
      { mt: 'Rombli', en: 'Stone Sphere Rollers' },
    ],
    riddle: {
      question: 'What happens at Mnajdra’s lower temple doorway on the Spring and Autumn Equinoxes?',
      options: [
        'The rising sun shines straight down the central stone corridor',
        'Snow covers the limestone blocks',
      ],
      correctIndex: 0,
      explanation: 'Prehistoric Maltese builders angled Mnajdra so the Equinox sunrise lights up the main altar like a giant solar calendar!',
    },
    starLabels: [
      'Raise the Megalithic Temple & align Equinox sun',
      'Bake 8 batches of Ħobż tax-Xgħir on a Kenur',
      'Finish in under 10 minutes (Luzzu unharmed)',
    ],
    codexIds: ['globigerina_limestone', 'ghar_dalam_cart_ruts', 'tarxien_temples'],
  },
  {
    id: 2,
    chapterNumber: 2,
    title: 'Ch. 2 — 218 BC: The Siege of Melite',
    titleMt: 'Kap. 2 — 218 QK: Melite u l-Flotta Rumana',
    era: '218 BC',
    location: 'L-Imdina / Melite Ridge',
    isFree: true,
    mapPin: { xRatio: 0.56, yRatio: 0.58, island: 'malta' },
    shortHook:
      'Fortify Melite’s high ridge with Ħajt tas-Sejjieħ and press Żejt u Għasel before negotiating peace with Rome.',
    shortHookMt:
      'Saħħaħ l-għolja ta’ Melite b’Ħajt tas-Sejjieħ u pprepara Żejt u Għasel qabel it-trattat ta’ paċi ma’ Ruma.',
    guideName: 'Councilor Hannu',
    guideGreeting:
      'Kuraġġ! Strengthen Melite’s ridge (+35% defense) with Ħajt tas-Sejjieħ and Forn Antiku stores so our town negotiates safely with Consul Sempronius!',
    guideGreetingMt:
      'Kuraġġ! Ibni Ħajt tas-Sejjieħ fuq l-għolja ta’ Melite biex nipproteġu l-belt u ninnegozjaw fil-paċi!',
    guidePortrait: 'carthaginian_defender_01',
    vocab: [
      { mt: 'Melite (Għasel)', en: 'Isle of Honey' },
      { mt: 'Ħajt tas-Sejjieħ', en: 'Dry-Stone Wall' },
      { mt: 'Forn Antiku', en: 'Oil & Honey Hearth' },
    ],
    riddle: {
      question: 'What really happened when Roman Consul Ti. Sempronius Longus sailed to Melite in 218 BC?',
      options: [
        'The garrison surrendered peacefully, sparing Melite from destruction',
        'A volcano erupted in Mdina',
      ],
      correctIndex: 0,
      explanation: 'Roman historian Livy records that Melite entered the Roman world with minimal bloodshed and prospered through olive oil, honey, and textiles!',
    },
    starLabels: [
      'Protect Melite until the peaceful Roman treaty',
      'Build 6 Ħajt tas-Sejjieħ',
      'Keep all quarries & Forn Antiku hearths intact',
    ],
    codexIds: ['hajt_tas_sejjieh', 'mdina_silent_city', 'melite_honey'],
  },
  {
    id: 6,
    chapterNumber: 3,
    title: 'Ch. 3 — 60 AD: St. Paul’s Shipwreck',
    titleMt: 'Kap. 3 — 60 WK: In-Nawfraġju ta’ San Pawl',
    era: '60 AD',
    location: 'San Pawl il-Baħar & Selmunett',
    isFree: true,
    mapPin: { xRatio: 0.52, yRatio: 0.49, island: 'malta' },
    shortHook:
      'Sail your Luzzu around Selmunett reef to rescue 3 shipwrecked rafts and warm them at a Forn Antiku shelter.',
    shortHookMt:
      'Salpa bil-Luzzu madwar Selmunett biex issalva 3 ċattri u tibni kenn sħun bil-Forn Antiku.',
    guideName: 'Skipper Pawlu',
    guideGreeting:
      'Ejja malajr! A fierce Grigal storm hit Selmunett reef—steer our Luzzu out and build a warm Forn Antiku on shore!',
    guideGreetingMt:
      'Ejja malajr! Il-maltempata tal-Grigal laqtet Selmunett—salpa bil-Luzzu u agħti kenn sħun lil kulħadd!',
    guidePortrait: 'luzzu_boat_01',
    vocab: [
      { mt: 'Grigal', en: 'Northeast Storm Wind' },
      { mt: 'Luzzu u l-Għajn', en: 'Painted Boat & Eye' },
      { mt: 'Merħba', en: 'Warm Welcome' },
    ],
    riddle: {
      question: 'How did Maltese islanders greet the 276 shipwrecked travelers in 60 AD?',
      options: [
        'They lit warm bonfires in the rain & shared food and shelter',
        'They turned the boats away',
      ],
      correctIndex: 0,
      explanation: 'Ancient accounts praise the Maltese islanders for showing "unusual kindness" (ħlewwa kbira) to every survivor!',
    },
    starLabels: [
      'Rescue all 3 shipwrecked rafts by Luzzu',
      'Build a Forn Antiku hospitality shelter',
      'Finish rescue in under 6 minutes',
    ],
    codexIds: ['st_pauls_shipwreck', 'luzzu_eye', 'roman_roads_baths'],
  },
  {
    id: 7,
    chapterNumber: 4,
    title: 'Ch. 4 — c. 1050 AD: The Resettlement of Malta',
    titleMt: 'Kap. 4 — c. 1050 WK: Biedja, Bir u Tisqija',
    era: 'c. 1050 AD',
    location: 'Għawdex Valleys, Xwejni & Madina',
    isFree: true,
    mapPin: { xRatio: 0.29, yRatio: 0.24, island: 'gozo' },
    shortHook:
      'Resettle terraced valleys with Ħajt tas-Sejjieħ, dig a Bir cistern, bake Ftira, and harvest 120 Provisions.',
    shortHookMt:
      'Ibni Ħajt tas-Sejjieħ, ħaffer Bir għall-ilma, aħmi Ftira, u iġbor 120 Provvista f’Għawdex.',
    guideName: 'Farmer Marija',
    guideGreeting:
      'Merħba f’Għawdex! After decades of quiet islands, our families are resettling the valleys—tap Camp to dig a Bir cistern and terrace the hills with Ħajt tas-Sejjieħ!',
    guideGreetingMt:
      'Merħba f’Għawdex! Taptap fuq il-Kamp biex tħaffer Bir għall-ilma u ibni Ħajt tas-Sejjieħ madwar l-għelieqi!',
    guidePortrait: 'maltese_builder_01',
    vocab: [
      { mt: 'Il-Bir u s-Sienja', en: 'Cistern & Waterwheel' },
      { mt: 'Is-Salini', en: 'Coastal Salt Pans' },
      { mt: 'Il-Ftira', en: 'Sourdough Flatbread' },
    ],
    riddle: {
      question: 'When did Siculo-Arabic farming families permanently resettle Malta and plant the roots of Il-Malti?',
      options: [
        'Around 1048–1049 AD, bringing bir/sienja irrigation, citrus & cotton',
        'During the Ice Age with dwarf elephants',
      ],
      correctIndex: 0,
      explanation: 'After 870 AD left Malta sparsely inhabited, the c. 1048–1049 resettlement from Sicily established Madina, terraced irrigation, and the Maltese language!',
    },
    starLabels: [
      'Harvest & store 120 Provisions',
      'Build 4 Ħajt tas-Sejjieħ',
      'Build a Forn tal-Ftira & keep villages safe',
    ],
    codexIds: ['maltese_language', 'bir_sienja_water', 'norman_universita_1091'],
  },
  {
    id: 3,
    chapterNumber: 5,
    title: 'Ch. 5 — 1565 AD: The Great Siege of Malta',
    titleMt: 'Kap. 5 — 1565 WK: L-Assedju l-Kbir ta’ Malta',
    era: '1565 AD',
    location: 'Il-Birgu, L-Isla & Forti Sant’Iermu',
    isFree: false,
    mapPin: { xRatio: 0.72, yRatio: 0.6, island: 'malta' },
    shortHook:
      'Guard the Grand Harbour iron chain, bake Ftira for defenders, and sail Luzzu supplies to Forti Sant’Iermu.',
    shortHookMt:
      'Ħares il-katina tal-Port il-Kbir u ibgħat il-Luzzu bi provvisti lejn Forti Sant’Iermu.',
    guideName: 'Captain Toni tal-Birgu',
    guideGreeting:
      'Żommu sħiħ! Senglea’s swimmers guard our harbour chain—sail Luzzu boats across Il-Port il-Kbir to repair Forti Sant’Iermu!',
    guideGreetingMt:
      'Żommu sħiħ! Ibgħat il-Luzzu tul il-Port il-Kbir biex insewwu Forti Sant’Iermu sakemm tasal l-għajnuna!',
    guidePortrait: 'maltese_militia_1565_01',
    vocab: [
      { mt: 'Il-Port il-Kbir', en: 'Grand Harbour' },
      { mt: 'Il-Birgu u l-Isla', en: 'Vittoriosa & Senglea' },
      { mt: 'Forti Sant’Iermu', en: 'Fort St. Elmo' },
    ],
    riddle: {
      question: 'How did Senglea’s famous Maltese swimmers help save Dockyard Creek during the 1565 Siege?',
      options: [
        'They swam out to stop axes from cutting the harbour’s wooden stakes & chain',
        'They built an airport on Filfla',
      ],
      correctIndex: 0,
      explanation: 'Brave Maltese swimmers dove into Grand Harbour to protect the underwater palisade stakes and floating iron chain guarding Birgu and Senglea!',
    },
    starLabels: [
      'Survive until the Gran Soccorso',
      'Keep Fort St. Elmo above 50% HP',
      'Operate 3 Luzzu supply boats',
    ],
    codexIds: ['knights_st_john', 'ftira_unesco'],
  },
  {
    id: 8,
    chapterNumber: 6,
    title: 'Ch. 6 — 1566 AD: Founding Valletta',
    titleMt: 'Kap. 6 — 1566 WK: Il-Bini tal-Belt Valletta',
    era: '1566 AD',
    location: 'Għolja Xebb ir-Ras (Mt. Sciberras)',
    isFree: true,
    mapPin: { xRatio: 0.67, yRatio: 0.56, island: 'malta' },
    shortHook:
      'Plan Malta’s new capital with Ħajt tas-Sejjieħ, linked coastal Torri, and a Forn tal-Ftira.',
    shortHookMt:
      'Ippjana l-Belt Valletta b’Ħajt tas-Sejjieħ, Torri mal-kosta, u Forn tal-Ftira.',
    guideName: 'Architect Ġlormu Cassar',
    guideGreeting:
      'Prosit! Let’s lay out Il-Belt Valletta with straight sea-breeze streets, rainwater bjar, linked Torri lookouts, and a Forn tal-Ftira!',
    guideGreetingMt:
      'Prosit! Ejjew nibnu l-Belt Valletta bi toroq dritti għaż-żiffa tal-baħar, Torri, u Forn tal-Ftira!',
    guidePortrait: 'knight_hospitaller_01',
    vocab: [
      { mt: 'Il-Belt Valletta', en: 'The City of Valletta' },
      { mt: 'Torri', en: 'Coastal Watchtower' },
      { mt: 'Sacra Infermeria', en: 'Great Hospital' },
    ],
    riddle: {
      question: 'Which Maltese architect designed St. John’s Co-Cathedral and Valletta’s great palaces after 1566?',
      options: ['Ġlormu Cassar', 'Julius Caesar'],
      correctIndex: 0,
      explanation: 'Born in Birgu, Maltese architect Ġlormu Cassar shaped the iconic limestone skyline of Valletta!',
    },
    starLabels: [
      'Build 4 Ħajt tas-Sejjieħ, 2 Torri & 1 Forn tal-Ftira',
      'Quarry 100 Globigerina Limestone',
      'Finish planning in under 8 minutes',
    ],
    codexIds: ['grand_harbour', 'orders_hospitals', 'ghana_festa_unesco'],
  },
  {
    id: 4,
    chapterNumber: 7,
    title: 'Ch. 7 — 1798–1800: The Maltese Insurrection',
    titleMt: 'Kap. 7 — 1798–1800: L-Imblokk u l-Kungress Malti',
    era: '1798–1800',
    location: 'L-Imdina, Tas-Samra & Gozo’s Ċittadella',
    isFree: false,
    mapPin: { xRatio: 0.5, yRatio: 0.68, island: 'malta' },
    shortHook:
      'Hold the countryside blockade against French sorties out of Valletta’s gate and link 3 coastal Torri.',
    shortHookMt:
      'Żomm l-imblokk kontra s-suldati ħerġin mill-Belt u aqbad 3 Torri tas-sinjali.',
    guideName: 'Leader Emmanuel Vitale',
    guideGreeting:
      'Għal Malta! French troops are trapped inside Valletta and launching sorties from the gate—hold Tas-Samra ridge and link 3 Torri beacons!',
    guideGreetingMt:
      'Għal Malta! Żommu l-imblokk madwar il-Belt u xegħlu 3 Torri tas-sinjali mal-kosta!',
    guidePortrait: 'maltese_insurgent_1798_01',
    vocab: [
      { mt: 'L-Imblokk', en: 'The Valletta Blockade' },
      { mt: 'Il-Battaljuni', en: 'Village Militias' },
      { mt: 'Saverio Cassar', en: 'Gozo’s 1798 Leader' },
    ],
    riddle: {
      question: 'Where were the French troops trapped during the 1798–1800 Maltese uprising?',
      options: [
        'Behind Valletta’s walls, besieged by Maltese countryside Battaglioni',
        'On top of Filfla rock',
      ],
      correctIndex: 0,
      explanation: 'Maltese villagers built dry-stone batteries like Tas-Samra around Valletta while Saverio Cassar freed Gozo’s Ċittadella!',
    },
    starLabels: [
      'Hold the Valletta blockade & light 3 Torri',
      'Light 3 Torri beacons under 8 mins',
      'Train 6 Battaglioni without losing Pastizzerija',
    ],
    codexIds: ['torri_watchtowers', 'maltese_battaglioni'],
  },
  {
    id: 5,
    chapterNumber: 8,
    title: 'Ch. 8 — August 1942: Operation Pedestal',
    titleMt: 'Kap. 8 — Awwissu 1942: Il-Konvoj ta’ Santa Marija',
    era: '15 Aug 1942',
    location: 'Il-Port il-Kbir & Rock-Cut Xelters',
    isFree: false,
    mapPin: { xRatio: 0.79, yRatio: 0.52, island: 'malta' },
    shortHook:
      'Sound the shelter bell during air raids and escort the tanker SS Ohio safely into Grand Harbour.',
    shortHookMt:
      'Kenn lin-nies fix-Xelters waqt l-attakki u wassal lit-tanker SS Ohio ġol-Port il-Kbir.',
    guideName: 'Lookout Ċensu',
    guideGreeting:
      'Il-Konvoj ta’ Santa Marija wasal! Tap our rock-cut Xelter when air-raid sirens sound, and sail Luzzu escorts beside SS Ohio!',
    guideGreetingMt:
      'Il-Konvoj ta’ Santa Marija wasal! Taptap fuq ix-Xelter waqt is-sirena u skorta lil SS Ohio bil-Luzzu!',
    guidePortrait: 'ss_ohio_tanker_01',
    vocab: [
      { mt: 'Ix-Xelter', en: 'Rock-Cut Air Shelter' },
      { mt: 'Victory Kitchen', en: 'Shared Ration Kitchen' },
      { mt: 'Santa Marija', en: '15 August Convoy Day' },
    ],
    riddle: {
      question: 'How did Maltese families stay safe during heavy 1942 air raids around Grand Harbour?',
      options: [
        'Miners & masons hand-carved deep underground shelters (xelters) in Globigerina rock',
        'They sailed submarines to Sicily every night',
      ],
      correctIndex: 0,
      explanation: 'Malta’s soft-yet-strong limestone saved thousands of lives in underground xelters while Victory Kitchens shared hot meals!',
    },
    starLabels: [
      'Dock SS Ohio in Grand Harbour',
      'Keep SS Ohio hull above 60%',
      'Rescue all convoy crews with Luzzu',
    ],
    codexIds: ['operation_pedestal', 'modern_malta', 'pastizzi'],
  },
];
