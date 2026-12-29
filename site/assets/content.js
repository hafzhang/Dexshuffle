// 站点共享内容：页面元信息、属性配色、FAQ、Quiz 题库与起名词库。
// 构建脚本和浏览器端模块共用本文件，避免文案与逻辑漂移。

export const SITE_NAME = 'DexShuffle';
export const SITE_ORIGIN = 'https://www.dexshuffle.com';

export const TYPE_ORDER = [
  'normal',
  'fighting',
  'flying',
  'poison',
  'ground',
  'rock',
  'bug',
  'ghost',
  'steel',
  'fire',
  'water',
  'grass',
  'electric',
  'psychic',
  'ice',
  'dragon',
  'dark',
  'fairy',
];

export const TYPE_META = {
  normal: { name: 'Normal', color: '#e5e7eb', ink: '#1f2937' },
  fighting: { name: 'Fighting', color: '#b91c1c', ink: '#ffffff' },
  flying: { name: 'Flying', color: '#4f46e5', ink: '#ffffff' },
  poison: { name: 'Poison', color: '#7e22ce', ink: '#ffffff' },
  ground: { name: 'Ground', color: '#a16207', ink: '#ffffff' },
  rock: { name: 'Rock', color: '#78716c', ink: '#ffffff' },
  bug: { name: 'Bug', color: '#4d7c0f', ink: '#ffffff' },
  ghost: { name: 'Ghost', color: '#4338ca', ink: '#ffffff' },
  steel: { name: 'Steel', color: '#475569', ink: '#ffffff' },
  fire: { name: 'Fire', color: '#c2410c', ink: '#ffffff' },
  water: { name: 'Water', color: '#1d4ed8', ink: '#ffffff' },
  grass: { name: 'Grass', color: '#15803d', ink: '#ffffff' },
  electric: { name: 'Electric', color: '#facc15', ink: '#1f2937' },
  psychic: { name: 'Psychic', color: '#be185d', ink: '#ffffff' },
  ice: { name: 'Ice', color: '#bae6fd', ink: '#0c4a6e' },
  dragon: { name: 'Dragon', color: '#3730a3', ink: '#ffffff' },
  dark: { name: 'Dark', color: '#1f2937', ink: '#ffffff' },
  fairy: { name: 'Fairy', color: '#f9a8d4', ink: '#831843' },
};

export const POKEDEX = {
  key: 'pokedex',
  slug: 'pokedex',
  href: '/pokedex/',
  nav: 'Pokédex',
  name: 'Pokémon Pokédex',
  short: 'Search and filter all 1,025 Pokémon by generation and type.',
};

export const TOOLS = [
  {
    key: 'home',
    slug: '',
    href: '/',
    nav: 'Random',
    name: 'Random Pokémon Generator',
    short: 'Pick one random Pokémon from all 1,025 species in a single click.',
  },
  {
    key: 'generator',
    slug: 'pokemon-generator',
    href: '/pokemon-generator/',
    nav: 'Generator',
    name: 'Pokémon Generator',
    short: 'Filter by generation, type, base stats and ability, then draw 1, 6 or 12.',
  },
  {
    key: 'wheel',
    slug: 'pokemon-wheel-spinner',
    href: '/pokemon-wheel-spinner/',
    nav: 'Wheel',
    name: 'Pokémon Wheel Spinner',
    short: 'Spin an animated 8–24 slot wheel for a random Pokémon.',
  },
  {
    key: 'quiz',
    slug: 'which-pokemon-are-you',
    href: '/which-pokemon-are-you/',
    nav: 'Quiz',
    name: 'Which Pokémon Are You?',
    short: 'Answer 10 questions to match your personality type with a Pokémon.',
  },
  {
    key: 'names',
    slug: 'pokemon-name-generator',
    href: '/pokemon-name-generator/',
    nav: 'Name Generator',
    name: 'Pokémon Name Generator',
    short: 'Create 10 original Pokémon-style names and copy them instantly.',
  },
];

export const COLLECTION = {
  key: 'collection',
  slug: 'collection',
  href: '/collection/',
  nav: 'Collection',
  name: 'My Pokémon Collection',
};

export const CHALLENGE = {
  key: 'challenge',
  slug: 'daily-challenge',
  href: '/daily-challenge/',
  nav: 'Daily Challenge',
  name: 'Daily Pokémon Challenge',
};

export const PAGE_META = {
  home: {
    key: 'home',
    slug: '',
    path: '/',
    title: 'Random Pokémon Generator – Discover Any Pokémon | DexShuffle',
    description:
      'Generate a random Pokémon instantly, reroll with one click, collect your favourites and share results. Filter by generation, type and Legendary status.',
    h1: 'Random Pokémon Generator',
    ogTitle: 'Random Pokémon Generator',
    ogSubtitle: 'Discover a random Pokémon. Collect them all.',
    script: 'home.js',
    faqKey: 'home',
  },
  wheel: {
    key: 'wheel',
    slug: 'pokemon-wheel-spinner',
    path: '/pokemon-wheel-spinner/',
    title: 'Pokémon Wheel Spinner – Spin for a Random Pokémon',
    description:
      'Spin an animated Pokémon wheel with 8, 12, 16 or 24 slots. Filter by generation and type, then spin for a random Pokémon. Free and instant.',
    h1: 'Pokémon Wheel Spinner',
    ogTitle: 'Pokémon Wheel Spinner',
    ogSubtitle: 'Spin an 8, 12, 16 or 24 slot wheel for a random Pokémon.',
    script: 'wheel.js',
    faqKey: 'wheel',
  },
  generator: {
    key: 'generator',
    slug: 'pokemon-generator',
    path: '/pokemon-generator/',
    title: 'Pokémon Generator – Filter by Generation, Type & Stats',
    description:
      'Build a custom Pokémon pool by generation, type, base stats and ability, then generate 1, 6 or 12 random Pokémon. Free, no signup.',
    h1: 'Pokémon Generator',
    ogTitle: 'Pokémon Generator',
    ogSubtitle: 'Filter by generation, type, stats and ability. Draw 1, 6 or 12.',
    script: 'generator.js',
    faqKey: 'generator',
  },
  quiz: {
    key: 'quiz',
    slug: 'which-pokemon-are-you',
    path: '/which-pokemon-are-you/',
    title: 'Which Pokémon Are You? – 10-Question Personality Quiz',
    description:
      'Answer 10 quick questions to discover which Pokémon type matches your personality, then meet a random Pokémon from that type. Share your result.',
    h1: 'Which Pokémon Are You?',
    ogTitle: 'Which Pokémon Are You?',
    ogSubtitle: 'A 10-question personality quiz with a random Pokémon result.',
    script: 'quiz.js',
    faqKey: 'quiz',
  },
  names: {
    key: 'names',
    slug: 'pokemon-name-generator',
    path: '/pokemon-name-generator/',
    title: 'Pokémon Name Generator – Create 10 Random Pokémon Names',
    description:
      'Generate 10 original Pokémon-style names from prefixes and roots. Copy one name or all ten, and share your seed. Free and instant.',
    h1: 'Pokémon Name Generator',
    ogTitle: 'Pokémon Name Generator',
    ogSubtitle: 'Mix prefixes and roots into 10 original Pokémon-style names.',
    script: 'names.js',
    faqKey: 'names',
  },
  collection: {
    key: 'collection',
    slug: 'collection',
    path: '/collection/',
    title: 'My Pokémon Collection – Track Caught & Shiny Pokémon | DexShuffle',
    description:
      'Track the Pokémon you collect while using DexShuffle. See completion, shiny counts, draw history and find the Pokémon you still need.',
    h1: 'My Pokémon Collection',
    ogTitle: 'My Pokémon Collection',
    ogSubtitle: 'Track every Pokémon and shiny you collect.',
    script: 'collection.js',
    faqKey: 'collection',
  },
  challenge: {
    key: 'challenge',
    slug: 'daily-challenge',
    path: '/daily-challenge/',
    title: 'Daily Pokémon Challenge – Who\'s That Pokémon? | DexShuffle',
    description:
      'Play the daily Pokémon challenge: 10 silhouette questions that change every day. Score yourself, share your result and come back tomorrow.',
    h1: 'Daily Pokémon Challenge',
    ogTitle: 'Daily Pokémon Challenge',
    ogSubtitle: "10 questions a day. Who's that Pokémon?",
    script: 'challenge.js',
    faqKey: 'challenge',
  },
};

export const FAQ_BY_PAGE = {
  home: [
    {
      q: 'How do I use the Random Pokémon Generator?',
      a: 'Open the page and a Pokémon is already drawn for you. Press Random again for a fresh uniform draw, Shiny random to force the shiny artwork, or use the previous and next buttons to step through your recent draws. Generation, type and Legendary filters narrow the pool before every draw, and the result card shows base stats plus a Shiny toggle.',
    },
    {
      q: 'What can I filter by on this page?',
      a: 'This page filters by generation (Gen 1–9), one or two types, and Legendary/Mythical status. It does not filter by base stats or abilities.',
    },
    {
      q: 'How do dual-type Pokémon work when I filter by type?',
      a: 'Select up to two types. With Match any, a Pokémon qualifies if it has at least one selected type; with Match both, it must have every selected type. For example, Ghost + Fairy with Match both returns only Mimikyu and Flutter Mane in the current data.',
    },
    {
      q: 'How do I get only Legendary or Mythical Pokémon?',
      a: 'Set the Legendary filter to Legendary & Mythical only. That pool contains 94 species (71 Legendary and 23 Mythical). Choose Exclude Legendary & Mythical for the other 931 species.',
    },
    {
      q: 'Do Mega Evolutions and regional forms count as separate Pokémon?',
      a: 'No. The draw pool contains the 1,025 National Dex species, one entry each. Alternate forms such as Mega Charizard X, Alolan Raichu, and Gigantamax Pikachu are listed on the result card as text, but they do not add extra entries or change the odds.',
    },
    {
      q: 'Is every Pokémon equally likely?',
      a: 'Yes. After filters are applied, every species in the pool has the same chance: 1 divided by the pool size. The generator uses crypto.getRandomValues() with rejection sampling, never Math.random(), so there is no rounding bias toward any generation or species.',
    },
  ],
  wheel: [
    {
      q: 'How does the wheel choose a winner?',
      a: 'Every segment covers an equal angle, and the winner is selected with crypto.getRandomValues() before the animation starts. The wheel then rotates so the pointer lands inside that segment, near its center. Rarity does not change segment size or odds.',
    },
    {
      q: 'How are the Pokémon on the wheel selected?',
      a: 'The wheel builds a pool from the current generation, type, and Legendary filters, then samples unique species for the 8, 12, 16, or 24 segments. A species appears at most once on a wheel, and changing a filter rebuilds the segments.',
    },
    {
      q: "Why can't I spin when fewer Pokémon match than segments?",
      a: 'The wheel never duplicates entries to fill empty slots. If only 9 Pokémon match and you choose 16 segments, Spin is disabled until you lower the segment count or relax the filters.',
    },
    {
      q: 'Does the wheel work with shared links or reduced-motion settings?',
      a: 'Yes. A shared link containing a valid result ID rebuilds a wheel that includes that Pokémon and highlights it without spinning automatically. If your system requests reduced motion, the wheel skips the spin animation and shows the result immediately.',
    },
  ],
  generator: [
    {
      q: 'What do the six base-stat sliders do?',
      a: "Each slider sets a minimum threshold from 0 to that stat's maximum; 0 means Any. A Pokémon must meet every non-zero threshold to stay in the pool. The thresholds apply to the base stats shown on each result card, not to in-game level or nature modifiers.",
    },
    {
      q: 'How do the type and ability filters combine?',
      a: 'Pick up to two types and choose Match any or Match both. The Ability dropdown keeps Pokémon that have the selected ability, including hidden abilities; all active filters combine with AND, so every condition must match.',
    },
    {
      q: 'Can I generate 6 or 12 Pokémon without duplicates?',
      a: 'Yes. When the pool has at least as many species as the requested count, the generator uses a Fisher–Yates shuffle to draw unique species. If fewer species match than the requested count, Generate is disabled instead of repeating entries.',
    },
    {
      q: 'How does "Reroll this slot" work?',
      a: 'Rerolling one card removes every currently displayed Pokémon from the pool and draws one replacement uniformly from what remains. If no other species match the filters, the reroll button is disabled. Each reroll updates the result IDs in the shareable URL.',
    },
  ],
  quiz: [
    {
      q: 'How is my Pokémon type calculated?',
      a: 'Each of the 10 questions has four options; every option awards +2 points to one type and +1 point to another, for 30 points total. The type with the highest total becomes your result.',
    },
    {
      q: 'What happens if two types tie?',
      a: 'Ties are resolved by a fixed, published type order rather than another random draw: normal, fighting, flying, poison, ground, rock, bug, ghost, steel, fire, water, grass, electric, psychic, ice, dragon, dark, fairy. The earlier type in that list wins.',
    },
    {
      q: 'How is the Pokémon chosen after my type is decided?',
      a: 'Once your winning type is known, the quiz draws one Pokémon uniformly from every species that has that type, including dual-type species. The draw uses crypto.getRandomValues() with rejection sampling, so each matching species has the same chance.',
    },
    {
      q: 'Can I retake the quiz or share my result?',
      a: 'Yes. Back lets you change earlier answers, and Retake quiz clears your answers and result. After finishing, the URL stores your answers, result type, and Pokémon ID, so opening the link reproduces the same type and Pokémon.',
    },
  ],
  names: [
    {
      q: 'How are the names generated?',
      a: 'Each name combines one prefix from the prefix bank with one root from the root bank, such as Frost + Stone = FrostStone. Combinations that repeat the same word stem, such as Frost + frost, are skipped; the remaining valid combinations are shuffled and 10 unique names are drawn.',
    },
    {
      q: 'Why do I get the same names when I reopen a link?',
      a: 'Every batch uses a numeric seed. The seed is stored in the URL, and the same seed always shuffles the valid combinations into the same 10 names. Press Generate 10 names to create a new seed and a new batch.',
    },
    {
      q: 'Are these official Pokémon names?',
      a: 'No. They are original word combinations made for fan characters, stories, or games. Any resemblance to an existing name is coincidental, and this tool is not affiliated with The Pokémon Company or Nintendo.',
    },
    {
      q: 'How do I copy names or share a batch?',
      a: 'Use Copy name next to a single result, or Copy all to copy the 10 names separated by line breaks. Copy share link copies a URL containing the seed so someone else can open the exact same list.',
    },
  ],
  collection: [
    {
      q: 'Where is my collection stored?',
      a: 'Your collection lives in this browser using localStorage. It is not uploaded to a server, so clearing site data, using private browsing or switching devices will not carry your collection over. There is no account and no cloud sync yet.',
    },
    {
      q: 'Do shiny Pokémon count separately?',
      a: 'Yes. Normal and shiny versions of the same species are stored as two separate entries, so a shiny Pikachu does not fill the normal Pikachu slot. The collection page reports normal, shiny and total counts and shows completion out of 1,025 species.',
    },
    {
      q: 'How do I find Pokémon I have not collected yet?',
      a: 'Switch the status filter to Not collected. You can combine it with a generation or type filter, then press Random uncollected to draw one Pokémon from the missing pool and add it to your collection.',
    },
    {
      q: 'Can I remove everything and start again?',
      a: 'Yes. Clear collection removes every saved entry from this browser after a confirmation prompt. It does not affect your draw history or daily challenge scores, and it cannot be undone.',
    },
  ],
  challenge: [
    {
      q: 'How does the daily challenge pick its questions?',
      a: 'Each day uses the date as a seed, so every visitor sees the same 10 questions and the same four answer options for that date. A new set is generated automatically the next day.',
    },
    {
      q: 'Can I replay today\'s challenge?',
      a: 'Yes. You can restart the same 10 questions as often as you like, but only your best score for the date is saved locally. Come back the next day for a different set of Pokémon.',
    },
    {
      q: 'Are these answers saved online?',
      a: 'No. Scores are stored in this browser only and are used for personal tracking. They are not ranked, cannot be verified and are not shared with a server.',
    },
    {
      q: 'What is a silhouette question?',
      a: 'You see the Pokémon artwork darkened to a silhouette and pick its name from four options. After answering, the full colour artwork, the correct name and a link to the Pokémon detail page are revealed.',
    },
  ],
};

export const QUIZ_TYPE_ORDER = TYPE_ORDER;

export const QUIZ_QUESTIONS = [
  {
    question: "It's Saturday morning. What's the plan?",
    options: [
      { text: 'Wander a forest trail', primary: 'bug', secondary: 'grass' },
      { text: 'Hit the gym or do a hard workout', primary: 'fighting', secondary: 'rock' },
      { text: 'Curl up with a book or a puzzle', primary: 'psychic', secondary: 'ghost' },
      { text: 'Head to the beach with friends', primary: 'water', secondary: 'electric' },
    ],
  },
  {
    question: 'A friend is having a rough day. What do you do?',
    options: [
      { text: 'Listen quietly and let them talk', primary: 'fairy', secondary: 'normal' },
      { text: 'Crack jokes until they smile', primary: 'electric', secondary: 'normal' },
      { text: 'Help them fix the problem', primary: 'fighting', secondary: 'steel' },
      { text: 'Give them space and check in later', primary: 'ghost', secondary: 'ice' },
    ],
  },
  {
    question: 'Pick a travel companion for a long journey.',
    options: [
      { text: 'A loyal, steady dog', primary: 'rock', secondary: 'normal' },
      { text: 'A clever, independent cat', primary: 'dark', secondary: 'fairy' },
      { text: 'A playful dragon that loves to soar', primary: 'flying', secondary: 'dragon' },
      { text: 'A mysterious fox', primary: 'psychic', secondary: 'ghost' },
    ],
  },
  {
    question: 'Where would you most like to live?',
    options: [
      { text: 'A treehouse in an old forest', primary: 'grass', secondary: 'bug' },
      { text: 'A cabin high in snowy mountains', primary: 'rock', secondary: 'ice' },
      { text: 'A quiet house by the sea', primary: 'water', secondary: 'flying' },
      { text: 'A bright apartment in a big city', primary: 'electric', secondary: 'steel' },
    ],
  },
  {
    question: 'In a group project, which role do you naturally take?',
    options: [
      { text: 'The planner who keeps everyone on schedule', primary: 'steel', secondary: 'psychic' },
      { text: 'The hype person who starts the momentum', primary: 'fire', secondary: 'fighting' },
      { text: 'The wildcard with the strange, creative idea', primary: 'fairy', secondary: 'poison' },
      { text: 'The calm observer who notices what others miss', primary: 'ice', secondary: 'ghost' },
    ],
  },
  {
    question: 'Choose one superpower.',
    options: [
      { text: 'Turn invisible', primary: 'ghost', secondary: 'dark' },
      { text: 'Move at lightning speed', primary: 'electric', secondary: 'flying' },
      { text: 'Heal any wound', primary: 'grass', secondary: 'fairy' },
      { text: 'Lift anything with pure strength', primary: 'ground', secondary: 'fighting' },
    ],
  },
  {
    question: "What's your ideal midnight snack?",
    options: [
      { text: 'Spicy noodles', primary: 'fire', secondary: 'poison' },
      { text: 'Fresh fruit and cold water', primary: 'water', secondary: 'grass' },
      { text: 'A cute bug-shaped candy', primary: 'bug', secondary: 'fairy' },
      { text: 'Strong black coffee', primary: 'dark', secondary: 'steel' },
    ],
  },
  {
    question: 'How do you handle a tough battle?',
    options: [
      { text: 'Go all-in with overwhelming offense', primary: 'dragon', secondary: 'fire' },
      { text: 'Hold your ground and counter at the right moment', primary: 'ground', secondary: 'steel' },
      { text: 'Outthink the opponent', primary: 'psychic', secondary: 'dark' },
      { text: 'Wear them down slowly', primary: 'poison', secondary: 'grass' },
    ],
  },
  {
    question: 'Pick a color palette.',
    options: [
      { text: 'Forest floor: mossy green and beetle brown', primary: 'ground', secondary: 'bug' },
      { text: 'Ocean blue and icy white', primary: 'ice', secondary: 'water' },
      { text: 'Sunset red and blazing orange', primary: 'fire', secondary: 'dragon' },
      { text: 'Midnight purple and black', primary: 'poison', secondary: 'dark' },
    ],
  },
  {
    question: 'What do you value most?',
    options: [
      { text: 'Freedom to go anywhere', primary: 'dragon', secondary: 'flying' },
      { text: 'Loyalty to your people', primary: 'normal', secondary: 'rock' },
      { text: 'Knowledge and mastery', primary: 'steel', secondary: 'psychic' },
      { text: 'Harmony with the world around you', primary: 'fairy', secondary: 'ground' },
    ],
  },
];

export const NAME_PREFIXES = [
  'Pyro',
  'Aqua',
  'Volt',
  'Terra',
  'Aero',
  'Umbra',
  'Lumi',
  'Frost',
  'Veno',
  'Ferro',
  'Sylva',
  'Nyx',
  'Zephyr',
  'Magma',
  'Solar',
  'Lunar',
  'Thala',
  'Ignis',
  'Cinder',
  'Mist',
  'Boulder',
  'Gale',
  'Blossom',
  'Dusk',
  'Ember',
  'Tide',
  'Stone',
  'Storm',
  'Glimmer',
  'Rune',
];

export const NAME_ROOTS = [
  'tail',
  'wing',
  'fang',
  'claw',
  'horn',
  'scale',
  'puff',
  'whisker',
  'shell',
  'mane',
  'fin',
  'beak',
  'paw',
  'spike',
  'plume',
  'shard',
  'bloom',
  'spark',
  'frost',
  'ember',
  'tide',
  'stone',
  'shadow',
  'bolt',
  'crest',
  'drift',
  'glow',
  'howl',
  'reed',
  'thistle',
];
