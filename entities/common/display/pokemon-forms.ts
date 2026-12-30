import { POKEMON_FORM_NAMES_ES } from '../i18n/pokemon-form-names';

export enum PokemonBaseName {
  DEOXYS = 'deoxys',
  WORMDAM = 'wormadam',
  GIRATINA = 'giratina',
  SHAYMIN = 'shaymin',
  BASCULIN = 'basculin',
  BASCULEGION = 'basculegion',
  DARMANITAN = 'darmanitan',
  KELDEO = 'keldeo',
  MELOETTA = 'meloetta',
  TORNADUS = 'tornadus',
  THUNDURUS = 'thundurus',
  LANDORUS = 'landorus',
  ENAMORUS = 'enamorus',
  AEGISLASH = 'aegislash',
  MEOWSTIC = 'meowstic',
  PUMPKABOO = 'pumpkaboo',
  GOURGEIST = 'gourgeist',
  ZYGARDE = 'zygarde',
  LYCANROC = 'lycanroc',
  MINIOR = 'minior',
  MORPEKO = 'morpeko',
  ORICORIO = 'oricorio',
  MIMIKYU = 'mimikyu',
  INDEEDEE = 'indeedee',
  WISHIWASHI = 'wishiwashi',
  TOXTRICITY = 'toxtricity',
  EISCUE = 'eiscue',
  SQUAWKABILLY = 'squawkabilly',
  TATSUGIRI = 'tatsugiri',
  URSHIFU = 'urshifu',
  OINKOLOGNE = 'oinkologne',
  MAUSHOLD = 'maushold',
  PALAFIN = 'palafin',
  DUDUNSPARCE = 'dudunsparce'
}

export const POKEMON_BASE_TO_FORM: Record<PokemonBaseName, string> = {
  [PokemonBaseName.DEOXYS]: 'deoxys-normal',
  [PokemonBaseName.WORMDAM]: 'wormadam-plant',
  [PokemonBaseName.GIRATINA]: 'giratina-altered',
  [PokemonBaseName.SHAYMIN]: 'shaymin-land',
  [PokemonBaseName.BASCULIN]: 'basculin-red-striped',
  [PokemonBaseName.BASCULEGION]: 'basculegion-male',
  [PokemonBaseName.DARMANITAN]: 'darmanitan-standard',
  [PokemonBaseName.KELDEO]: 'keldeo-ordinary',
  [PokemonBaseName.MELOETTA]: 'meloetta-aria',
  [PokemonBaseName.TORNADUS]: 'tornadus-incarnate',
  [PokemonBaseName.THUNDURUS]: 'thundurus-incarnate',
  [PokemonBaseName.LANDORUS]: 'landorus-incarnate',
  [PokemonBaseName.ENAMORUS]: 'enamorus-incarnate',
  [PokemonBaseName.AEGISLASH]: 'aegislash-shield',
  [PokemonBaseName.MEOWSTIC]: 'meowstic-male',
  [PokemonBaseName.PUMPKABOO]: 'pumpkaboo-average',
  [PokemonBaseName.GOURGEIST]: 'gourgeist-average',
  [PokemonBaseName.ZYGARDE]: 'zygarde-50',
  [PokemonBaseName.LYCANROC]: 'lycanroc-midday',
  [PokemonBaseName.MINIOR]: 'minior-red-meteor',
  [PokemonBaseName.MORPEKO]: 'morpeko-full-belly',
  [PokemonBaseName.ORICORIO]: 'oricorio-baile',
  [PokemonBaseName.MIMIKYU]: 'mimikyu-disguised',
  [PokemonBaseName.INDEEDEE]: 'indeedee-male',
  [PokemonBaseName.WISHIWASHI]: 'wishiwashi-solo',
  [PokemonBaseName.TOXTRICITY]: 'toxtricity-amped',
  [PokemonBaseName.EISCUE]: 'eiscue-ice',
  [PokemonBaseName.SQUAWKABILLY]: 'squawkabilly-green-plumage',
  [PokemonBaseName.TATSUGIRI]: 'tatsugiri-curly',
  [PokemonBaseName.URSHIFU]: 'urshifu-single-strike',
  [PokemonBaseName.OINKOLOGNE]: 'oinkologne-male',
  [PokemonBaseName.MAUSHOLD]: 'maushold-family-of-four',
  [PokemonBaseName.PALAFIN]: 'palafin-zero',
  [PokemonBaseName.DUDUNSPARCE]: 'dudunsparce-two-segment'
};

/** Pokémon that our own API lists by species, while PokéAPI only has them by gender. */
const CATALOG_TO_POKE_API_NAME: Record<string, string> = {
  frillish: 'frillish-male',
  jellicent: 'jellicent-male',
  pyroar: 'pyroar-male'
};

const POKE_API_TO_CATALOG_NAME: Record<string, string> = Object.fromEntries(
  Object.entries(CATALOG_TO_POKE_API_NAME).map(([catalogName, pokeApiName]) => [pokeApiName, catalogName])
);

/** Forms that our own API does not have because they look the same as another one that it has. */
const SAME_LOOK_FORMS: Record<string, string> = {
  'zygarde-50-power-construct': 'zygarde-50',
  'greninja-battle-bond': 'greninja',
  'rockruff-own-tempo': 'rockruff',
  'pikachu-starter': 'pikachu',
  'eevee-starter': 'eevee',
  'raticate-totem-alola': 'raticate-alola',
  'marowak-totem': 'marowak-alola',
  'mimikyu-totem-disguised': 'mimikyu-disguised',
  'gumshoos-totem': 'gumshoos',
  'vikavolt-totem': 'vikavolt',
  'lurantis-totem': 'lurantis',
  'salazzle-totem': 'salazzle',
  'kommo-o-totem': 'kommo-o',
  'ribombee-totem': 'ribombee',
  'araquanid-totem': 'araquanid',
  'togedemaru-totem': 'togedemaru',
  'minior-orange-meteor': 'minior-red-meteor',
  'minior-yellow-meteor': 'minior-red-meteor',
  'minior-green-meteor': 'minior-red-meteor',
  'minior-blue-meteor': 'minior-red-meteor',
  'minior-indigo-meteor': 'minior-red-meteor',
  'minior-violet-meteor': 'minior-red-meteor'
};

/** Name in our own API of the Pokémon whose pictures are used. */
export function getPictureName(pokemonName: string): string {
  return SAME_LOOK_FORMS[pokemonName.toLowerCase()] || getCorrectPokemonName(pokemonName);
}

/** Name of a Pokémon in our own API, from the one of its species or the one of PokéAPI. */
export function getCorrectPokemonName(pokemonName: string): string {
  const normalizedName = pokemonName.toLowerCase();
  return POKEMON_BASE_TO_FORM[normalizedName as PokemonBaseName]
    || POKE_API_TO_CATALOG_NAME[normalizedName]
    || pokemonName;
}

/** Name for the `/pokemon/{name}` endpoint of PokéAPI, which does not accept every species name. */
export function getPokeApiPokemonName(pokemonName: string): string {
  const catalogName = getCorrectPokemonName(pokemonName);
  return CATALOG_TO_POKE_API_NAME[catalogName.toLowerCase()] || catalogName;
}

export enum PokemonFormName {
  ZYGARDE_50 = 'zygarde-50',
  ZYGARDE_10 = 'zygarde-10',
  ZYGARDE_COMPLETE = 'zygarde-complete',
  ZYGARDE_50_POWER_CONSTRUCT = 'zygarde-50-power-construct',
  ZYGARDE_10_POWER_CONSTRUCT = 'zygarde-10-power-construct',
  NIDORAN_F = 'nidoran-f',
  NIDORAN_M = 'nidoran-m',
  HO_OH = 'ho-oh',
  GIRATINA_ALTERED = 'giratina-altered',
  GIRATINA_ORIGIN = 'giratina-origin',
  TOXTRICITY_AMPED = 'toxtricity-amped',
  FRILLISH_MALE = 'frillish-male',
  JELLICENT_MALE = 'jellicent-male',
  PYROAR_MALE = 'pyroar-male',
  PUMPKABOO_AVERAGE = 'pumpkaboo-average',
  GOURGEIST_AVERAGE = 'gourgeist-average',
  URSHIFU_SINGLE_STRIKE = 'urshifu-single-strike',
  ENAMORUS_INCARNATE = 'enamorus-incarnate',
  BASCULEGION_MALE = 'basculegion-male',
  SQUAWKABILLY_GREEN_PLUMAGE = 'squawkabilly-green-plumage',
  SQUAWKABILLY_BLUE_PLUMAGE = 'squawkabilly-blue-plumage',
  SQUAWKABILLY_YELLOW_PLUMAGE = 'squawkabilly-yellow-plumage',
  SQUAWKABILLY_WHITE_PLUMAGE = 'squawkabilly-white-plumage',
  MAUSHOLD_FAMILY_OF_FOUR = 'maushold-family-of-four',
  PALAFIN_ZERO = 'palafin-zero',
  DUDUNSPARCE_TWO_SEGMENT = 'dudunsparce-two-segment',
  TATSUGIRI_CURLYT = 'tatsugiri-curlyt',
  SLITHER_WING = 'slither-wing',
  SLITHER_WING_SPACE = 'slither wing',
  GOUGING_FIRE = 'gouging-fire',
  RAGING_BOLT = 'raging-bolt',
  IRON_BOULDER = 'iron-boulder',
  IRON_CROWN = 'iron-crown',
  WALKING_WAKE = 'walking-wake',
  IRON_LEAVES = 'iron-leaves',
  GREAT_TUSK = 'great-tusk',
  SCREAM_TAIL = 'scream-tail',
  BRUTE_BONNET = 'brute-bonnet',
  FLUTTER_MANE = 'flutter-mane',
  SANDY_SHOCKS = 'sandy-shocks',
  IRON_TREADS = 'iron-treads',
  IRON_BUNDLE = 'iron-bundle',
  IRON_HANDS = 'iron-hands',
  IRON_JUGULIS = 'iron-jugulis',
  IRON_MOTH = 'iron-moth',
  IRON_THORNS = 'iron-thorns',
  ROARING_MOON = 'roaring-moon',
  IRON_VALIANT = 'iron-valiant',
  OGERPON_HEARTHFLAME_MASK = 'ogerpon-hearthflame-mask',
  OGERPON_WELLSPRING_MASK = 'ogerpon-wellspring-mask',
  OGERPON_CORNERSTONE_MASK = 'ogerpon-cornerstone-mask',
  OGERPON_TEAL_MASK = 'ogerpon-teal-mask',
  TERAPAGOS_TERASTAL = 'terapagos-terastal',
  TERAPAGOS_STELLAR = 'terapagos-stellar'
}

export const POKEMON_FORM_TRANSLATIONS_ES: Record<PokemonFormName, string> & Record<string, string> = {
  [PokemonFormName.ZYGARDE_50]: 'Zygarde 50%',
  [PokemonFormName.ZYGARDE_10]: 'Zygarde 10%',
  [PokemonFormName.ZYGARDE_COMPLETE]: 'Zygarde Completo',
  [PokemonFormName.ZYGARDE_50_POWER_CONSTRUCT]: 'Zygarde 50% Agrupamiento',
  [PokemonFormName.ZYGARDE_10_POWER_CONSTRUCT]: 'Zygarde 10% Agrupamiento',
  [PokemonFormName.NIDORAN_F]: 'Nidoran♀',
  [PokemonFormName.NIDORAN_M]: 'Nidoran♂',
  [PokemonFormName.HO_OH]: 'Ho-Oh',
  [PokemonFormName.GIRATINA_ALTERED]: 'Giratina',
  [PokemonFormName.GIRATINA_ORIGIN]: 'Giratina Origen',
  [PokemonFormName.TOXTRICITY_AMPED]: 'Toxtricity',
  [PokemonFormName.FRILLISH_MALE]: 'Frillish',
  [PokemonFormName.JELLICENT_MALE]: 'Jellicent',
  [PokemonFormName.PYROAR_MALE]: 'Pyroar',
  [PokemonFormName.PUMPKABOO_AVERAGE]: 'Pumpkaboo',
  [PokemonFormName.GOURGEIST_AVERAGE]: 'Gourgeist',
  [PokemonFormName.URSHIFU_SINGLE_STRIKE]: 'Urshifu',
  [PokemonFormName.ENAMORUS_INCARNATE]: 'Enamorus',
  [PokemonFormName.BASCULEGION_MALE]: 'Basculegion',
  [PokemonFormName.SQUAWKABILLY_GREEN_PLUMAGE]: 'Squawkabilly',
  [PokemonFormName.SQUAWKABILLY_BLUE_PLUMAGE]: 'Squawkabilly Plumaje Azul',
  [PokemonFormName.SQUAWKABILLY_YELLOW_PLUMAGE]: 'Squawkabilly Plumaje Amarillo',
  [PokemonFormName.SQUAWKABILLY_WHITE_PLUMAGE]: 'Squawkabilly Plumaje Blanco',
  [PokemonFormName.MAUSHOLD_FAMILY_OF_FOUR]: 'Maushold',
  [PokemonFormName.PALAFIN_ZERO]: 'Palafin',
  [PokemonFormName.DUDUNSPARCE_TWO_SEGMENT]: 'Dudunsparce',
  [PokemonFormName.TATSUGIRI_CURLYT]: 'Tatsugiri',
  [PokemonFormName.SLITHER_WING]: 'Reptalada',
  [PokemonFormName.SLITHER_WING_SPACE]: 'Reptalada',
  [PokemonFormName.GOUGING_FIRE]: 'Flamariete',
  [PokemonFormName.RAGING_BOLT]: 'Electrofuria',
  [PokemonFormName.IRON_BOULDER]: 'Ferromole',
  [PokemonFormName.IRON_CROWN]: 'Ferrotesta',
  [PokemonFormName.WALKING_WAKE]: 'Ondulagua',
  [PokemonFormName.IRON_LEAVES]: 'Ferroverdor',
  [PokemonFormName.GREAT_TUSK]: 'Colmilargo',
  [PokemonFormName.SCREAM_TAIL]: 'Colagrito',
  [PokemonFormName.BRUTE_BONNET]: 'Furioseta',
  [PokemonFormName.FLUTTER_MANE]: 'Melenaleteo',
  [PokemonFormName.SANDY_SHOCKS]: 'Pelarena',
  [PokemonFormName.IRON_TREADS]: 'Ferrodada',
  [PokemonFormName.IRON_BUNDLE]: 'Ferrosaco',
  [PokemonFormName.IRON_HANDS]: 'Ferropalmas',
  [PokemonFormName.IRON_JUGULIS]: 'Ferrocuello',
  [PokemonFormName.IRON_MOTH]: 'Ferropolilla',
  [PokemonFormName.IRON_THORNS]: 'Ferropúas',
  [PokemonFormName.ROARING_MOON]: 'Bramaluna',
  [PokemonFormName.IRON_VALIANT]: 'Ferropaladin',
  [PokemonFormName.OGERPON_HEARTHFLAME_MASK]: 'Ogerpon Máscara Horno',
  [PokemonFormName.OGERPON_WELLSPRING_MASK]: 'Ogerpon Máscara Fuente',
  [PokemonFormName.OGERPON_CORNERSTONE_MASK]: 'Ogerpon Máscara Cimiento',
  [PokemonFormName.OGERPON_TEAL_MASK]: 'Ogerpon Máscara Turquesa',
  [PokemonFormName.TERAPAGOS_TERASTAL]: 'Terapagos Teracristal',
  [PokemonFormName.TERAPAGOS_STELLAR]: 'Terapagos Astral'
};

/** Species whose hyphen is part of the name. */
const HYPHENATED_NAMES: Record<string, string> = {
  'ho-oh': 'Ho-Oh',
  'jangmo-o': 'Jangmo-o',
  'hakamo-o': 'Hakamo-o',
  'kommo-o': 'Kommo-o',
  'porygon-z': 'Porygon-Z'
};

/** Forms that are named the same way in every species: the ending of the slug and its Spanish text. */
const FORM_ENDINGS_ES: [RegExp, string][] = [
  [/-alola$/, 'de Alola'],
  [/-galar$/, 'de Galar'],
  [/-hisui$/, 'de Hisui'],
  [/-paldea$/, 'de Paldea'],
  [/-gmax$/, 'Gigamax'],
  [/-primal$/, 'Primigenio'],
  [/-mega$/, 'Mega'],
  [/-mega-x$/, 'Mega X'],
  [/-mega-y$/, 'Mega Y'],
  [/-mega-z$/, 'Mega Z']
];

function capitalizeSlug(slug: string): string {
  return slug.split(/[- ]/).map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}

/** Name to show on screen, from the slug of PokéAPI: `meowth-alola` -> `Meowth de Alola`. */
export function formatPokemonName(name: string, language: string): string {
  const slug = (name ?? '').toLowerCase();
  if (language === 'es') {
    const translation = POKEMON_FORM_TRANSLATIONS_ES[slug] ?? POKEMON_FORM_NAMES_ES[slug];
    if (translation) {
      return translation;
    }
    const ending = FORM_ENDINGS_ES.find(([pattern]) => pattern.test(slug));
    if (ending) {
      return `${formatPokemonName(slug.replace(ending[0], ''), language)} ${ending[1]}`;
    }
  }
  return HYPHENATED_NAMES[slug] ?? capitalizeSlug(slug);
}
