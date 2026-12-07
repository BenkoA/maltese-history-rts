export type IngredientId =
  | 'tomato'
  | 'hobz'
  | 'olive'
  | 'lampuki'
  | 'gbejniet'
  | 'fenek'
  | 'patata'
  | 'honey';

export interface MalteseFoodItem {
  id: string;
  rank: number;
  name: string;
  malteseName: string;
  icon: string;
  spriteFrame: string;
  ingredients: string[];
  origin: string;
  funFact: string;
  mechanicSummary: string;
}

export interface KitchenRecipe {
  id: string;
  foodId: string;
  title: string;
  icon: string;
  ingredients: Array<{ id: IngredientId; label: string; qty: number }>;
  effectLabel: string;
}

export const INGREDIENT_LABELS: Record<IngredientId, { icon: string; name: string }> = {
  tomato: { icon: '🍅', name: 'Tomato & Kunserva' },
  hobz: { icon: '🍞', name: 'Ħobż / Dough' },
  olive: { icon: '🫒', name: 'Olive Oil' },
  lampuki: { icon: '🐟', name: 'Lampuki' },
  gbejniet: { icon: '🧀', name: 'Ġbejniet' },
  fenek: { icon: '🐇', name: 'Fenek' },
  patata: { icon: '🥔', name: 'Patata' },
  honey: { icon: '🍯', name: 'Honey & Dates' },
};

export const MALTESE_FOODS: MalteseFoodItem[] = [
  {
    id: 'pastizzi',
    rank: 1,
    name: 'Pastizzi (Ricotta or Mushy Peas)',
    malteseName: 'Pastizzi tal-Irkotta / tal-Piżelli',
    icon: '🥐',
    spriteFrame: 'pastizzerija_01',
    ingredients: ['Flaky Pastry', 'Ricotta (Irkotta) or Peas (Piżelli)'],
    origin: 'Malta’s beloved street food baked hot in village pastizzeriji like Rabat’s Crystal Palace.',
    funFact: 'Pastizzi are folded into their signature diamond shape so workers could hold them warm in paper!',
    mechanicSummary: 'Speed & Morale Boost: +40% movement & work speed aura for 15s.',
  },
  {
    id: 'ftira',
    rank: 2,
    name: 'Il-Ftira Maltija',
    malteseName: 'Il-Ftira Maltija',
    icon: '🫓',
    spriteFrame: 'foods/ftira',
    ingredients: ['Sourdough Ring', 'Tomatoes', 'Tuna, Capers & Olives'],
    origin: 'Inscribed on UNESCO’s Intangible Cultural Heritage list in 2020!',
    funFact: 'The hole in the middle helps the sourdough bake evenly with a super-crispy crust.',
    mechanicSummary: 'Expedition Ration: Keeps distant scouts & builders energized.',
  },
  {
    id: 'hobz_biz_zejt',
    rank: 3,
    name: 'Ħobż tal-Malti & Ħobż biż-Żejt',
    malteseName: 'Ħobż biż-Żejt',
    icon: '🥖',
    spriteFrame: 'foods/hobz_biz_zejt',
    ingredients: ['Tomato & Kunserva', 'Ħobż tal-Malti', 'Olive Oil'],
    origin: 'Crusty hearth-baked Maltese sourdough rubbed with ripe tomatoes & olive oil—the daily island staple.',
    funFact: 'Maltese villagers traditionally rubbed half a fresh tomato straight onto the warm bread!',
    mechanicSummary: 'Craft in Il-Kċina (Tomato + Ħobż + Olive) for +35 Provisions!',
  },
  {
    id: 'stuffat_tal_fenek',
    rank: 4,
    name: 'Stuffat tal-Fenek (Rabbit Stew)',
    malteseName: 'Stuffat tal-Fenek',
    icon: '🍲',
    spriteFrame: 'foods/stuffat_tal_fenek',
    ingredients: ['Fenek', 'Tomato & Kunserva', 'Patata & Garlic'],
    origin: 'Malta’s national dish—Phoenicians introduced rabbits and Knights-era hunting traditions made fenkata famous.',
    funFact: 'A big family rabbit dinner in Malta is called a "Fenkata" and is shared around one giant platter!',
    mechanicSummary: 'Warrior Feast Buff: Heals Militia & grants +20% Attack/Defense for 45s.',
  },
  {
    id: 'lampuki',
    rank: 5,
    name: 'Lampuki & Torta tal-Lampuki',
    malteseName: 'Lampuki (Kannizzati)',
    icon: '🐟',
    spriteFrame: 'foods/lampuki',
    ingredients: ['Fresh Lampuki', 'Dough', 'Olives & Capers'],
    origin: 'Caught from August to December by Luzzu boats using floating palm-frond rafts (kannizzati).',
    funFact: 'Lampuki fish love resting in the cool shade beneath floating palm leaves!',
    mechanicSummary: 'Luzzu boats catch Lampuki; craft Torta tal-Lampuki for +45 Provisions & +20% Luzzu speed.',
  },
  {
    id: 'gbejniet',
    rank: 6,
    name: 'Ġbejniet (Gozitan Cheeselets)',
    malteseName: 'Ġbejniet ta’ Għawdex',
    icon: '🧀',
    spriteFrame: 'foods/gbejniet',
    ingredients: ['Sheep or Goat Milk', 'Sea Salt', 'Crushed Black Pepper'],
    origin: 'Handmade in Gozo and Maltese farmhouses—served fresh, sun-dried, or peppered.',
    funFact: 'Traditional cheesemakers drain each ġbejna inside small woven reed baskets (qwieleb)!',
    mechanicSummary: 'Trade Currency: Exchange Ġbejniet in Il-Kċina for +35 scarce Timber (🪵)!',
  },
  {
    id: 'patata_maltija',
    rank: 7,
    name: 'Maltese Potatoes (Patata Maltija)',
    malteseName: 'Patata l-Forn',
    icon: '🥔',
    spriteFrame: 'foods/patata',
    ingredients: ['Terra Rossa Soil', 'Rainwater (Bir)', 'Fennel & Herbs'],
    origin: 'Grown in Malta’s rich red terra rossa soil—prized across Europe and central to Sunday Patata l-Forn.',
    funFact: 'Malta’s iron-rich red soil gives spring potatoes a distinct earthy, sweet flavour.',
    mechanicSummary: 'High-Yield Crop: Refills provisions reliably during dry siege waves.',
  },
  {
    id: 'kunserva',
    rank: 8,
    name: 'Sun-Ripened Tomatoes & Kunserva',
    malteseName: 'Tadam u Kunserva',
    icon: '🍅',
    spriteFrame: 'foods/kunserva',
    ingredients: ['Summer Tomatoes', 'Sea Salt (Salini)', 'Olive Oil'],
    origin: 'Slowly reduced in the hot Mediterranean sun into thick kunserva paste to last through winter & sieges.',
    funFact: 'A thin layer of olive oil on top of the jar kept kunserva fresh without any fridge!',
    mechanicSummary: 'Siege Pantry Reserve: Key ingredient for Ħobż biż-Żejt & Stuffat tal-Fenek.',
  },
  {
    id: 'frawli',
    rank: 9,
    name: 'Mġarr Strawberries (Frawli)',
    malteseName: 'Frawli tal-Imġarr',
    icon: '🍓',
    spriteFrame: 'foods/frawli',
    ingredients: ['Spring Sun', 'Fertile Valley Soil'],
    origin: 'Celebrated every spring at Mġarr’s beloved Festa Frawli in rural Malta.',
    funFact: 'Thousands of families visit Mġarr square every April for strawberry tarts, milkshakes, and jam!',
    mechanicSummary: 'Healing Treat: Tap valley Frawli patches to heal injured units +25 HP & gain +10 Provisions.',
  },
  {
    id: 'imqaret_qaghq',
    rank: 10,
    name: 'Imqaret & Qagħaq tal-Għasel',
    malteseName: 'Imqaret u Qagħaq tal-Għasel',
    icon: '🍯',
    spriteFrame: 'foods/imqaret',
    ingredients: ['Dates & Treacle', 'Melite Honey', 'Citrus Zest & Cloves'],
    origin: 'Spiced diamond date pastries (imqaret) sold at village festas and ancient honey rings symbolizing endless goodness.',
    funFact: 'Qagħaq tal-Għasel are shaped in a circle with no beginning and no end—wishing sweet friendship all year!',
    mechanicSummary: 'Festa Celebration: Craft in Il-Kċina for +30 Provisions & +20 HP to all units!',
  },
];

export const KITCHEN_RECIPES: KitchenRecipe[] = [
  {
    id: 'craft_hobz_biz_zejt',
    foodId: 'hobz_biz_zejt',
    title: 'Ħobż biż-Żejt',
    icon: '🥖',
    ingredients: [
      { id: 'tomato', label: '🍅 Tomato', qty: 1 },
      { id: 'hobz', label: '🍞 Ħobż', qty: 1 },
      { id: 'olive', label: '🫒 Olive', qty: 1 },
    ],
    effectLabel: '+35 🥐 Provisions',
  },
  {
    id: 'craft_torta_lampuki',
    foodId: 'lampuki',
    title: 'Torta tal-Lampuki',
    icon: '🥧',
    ingredients: [
      { id: 'lampuki', label: '🐟 Lampuki', qty: 1 },
      { id: 'hobz', label: '🍞 Dough', qty: 1 },
      { id: 'olive', label: '🫒 Olive', qty: 1 },
    ],
    effectLabel: '+45 🥐 Provisions & +20% Luzzu Speed',
  },
  {
    id: 'craft_stuffat_fenek',
    foodId: 'stuffat_tal_fenek',
    title: 'Stuffat tal-Fenek',
    icon: '🍲',
    ingredients: [
      { id: 'fenek', label: '🐇 Fenek', qty: 1 },
      { id: 'tomato', label: '🍅 Kunserva', qty: 1 },
      { id: 'patata', label: '🥔 Patata', qty: 1 },
    ],
    effectLabel: 'Warrior Feast: +20% Militia Attack & +25 HP',
  },
  {
    id: 'trade_gbejniet',
    foodId: 'gbejniet',
    title: 'Ġbejniet Timber Trade',
    icon: '🧀',
    ingredients: [{ id: 'gbejniet', label: '🧀 Ġbejniet', qty: 2 }],
    effectLabel: 'Trade for +35 🪵 Timber',
  },
  {
    id: 'craft_festa_sweets',
    foodId: 'imqaret_qaghq',
    title: 'Imqaret & Qagħaq tal-Għasel',
    icon: '🍯',
    ingredients: [
      { id: 'honey', label: '🍯 Honey/Dates', qty: 1 },
      { id: 'hobz', label: '🍞 Dough', qty: 1 },
    ],
    effectLabel: 'Mini Festa! +30 🥐 & +20 HP to All Units',
  },
];
