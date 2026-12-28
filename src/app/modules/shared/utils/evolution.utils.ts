import { EvolutionDetail } from '../../../../../entities/evolution-chain.entity';
import { getTypeNameByLanguage, translatePokemonName } from '../../../../../entities/common/enum';
import { EVOLUTION_ITEM_NAMES, EVOLUTION_MOVE_NAMES } from '../../../../../entities/common/i18n/evolution-names';
import { LocalizedText } from '../../../../../entities/common/i18n/lookup';

/** Ways that belong to a regional form, like `meowth-galar`. */
const REGIONAL_FORM_NAMES: Record<string, string> = {
  alola: 'Alola',
  galar: 'Galar',
  hisui: 'Hisui',
  paldea: 'Paldea'
};

const TIME_TEXTS: Record<string, LocalizedText> = {
  day: { en: 'by day', es: 'de día' },
  night: { en: 'by night', es: 'de noche' },
  dusk: { en: 'at dusk', es: 'al atardecer' },
  'full-moon': { en: 'with a full moon', es: 'con luna llena' }
};

const GENDER_TEXTS: Record<number, LocalizedText> = {
  1: { en: 'female', es: 'hembra' },
  2: { en: 'male', es: 'macho' }
};

/** Each one belongs to a single Pokémon. */
const SPECIAL_TRIGGER_TEXTS: Record<string, (way: Partial<EvolutionDetail>) => LocalizedText> = {
  'take-damage': ({ min_damage_taken }) => ({
    en: `Lose ${min_damage_taken} HP and go under the stone arch in the Wild Area`,
    es: `Perder ${min_damage_taken} PS y pasar bajo el arco de piedra del Área Silvestre`
  }),
  'recoil-damage': ({ min_damage_taken }) => ({
    en: `Lose ${min_damage_taken} HP from recoil`,
    es: `Perder ${min_damage_taken} PS por retroceso`
  }),
  spin: () => ({ en: 'Spin while holding a Sweet', es: 'Girar llevando un confite' }),
  shed: () => ({
    en: 'Appears with Ninjask, with room in the party',
    es: 'Aparece con Ninjask, si hay hueco en el equipo'
  }),
  'three-critical-hits': () => ({ en: '3 critical hits in one battle', es: '3 golpes críticos en un combate' }),
  'three-defeated-bisharp': () => ({
    en: 'Defeat 3 Bisharp with a Leader’s Crest',
    es: 'Derrotar a 3 Bisharp con Distintivo de Líder'
  }),
  'gimmighoul-coins': () => ({
    en: 'Level up with 999 Gimmighoul Coins',
    es: 'Subir de nivel con 999 Monedas de Gimmighoul'
  }),
  'meltan-candies': () => ({ en: '400 Meltan Candies in Pokémon GO', es: '400 Caramelos Meltan en Pokémon GO' })
};

/** `mr-mime` -> `Mr Mime` */
function toTitle(slug: string): string {
  return slug.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}

function getRegionalForm(way: Partial<EvolutionDetail>): string | undefined {
  const formWords = way.required_pokemon_form?.name.split('-') ?? [];
  return formWords.map(word => REGIONAL_FORM_NAMES[word]).find(Boolean);
}

/** The ways that work in the most recent games, and for the most common form when it evolves. */
function selectWays(details: EvolutionDetail[]): EvolutionDetail[] {
  const currentWays = details.filter(way => way.is_default !== false);
  const commonWays = currentWays.filter(way => !way.region && !getRegionalForm(way));
  return commonWays.length > 0 ? commonWays : currentWays;
}

/** What is needed in every way: Milcery has 63, one for each cream and sweet. */
function getSharedConditions(ways: EvolutionDetail[]): Partial<EvolutionDetail> {
  const [firstWay, ...otherWays] = ways;
  return Object.fromEntries(Object.entries(firstWay).filter(([key, value]) =>
    otherWays.every(way => JSON.stringify(way[key as keyof EvolutionDetail]) === JSON.stringify(value))
  ));
}

function joinItemNames(ways: EvolutionDetail[], language: 'es' | 'en'): string {
  const items = ways.flatMap(way => [way.item, way.held_item]).flatMap(item => item ? [item.name] : []);
  return [...new Set(items)]
    .map(item => EVOLUTION_ITEM_NAMES[item]?.[language] ?? toTitle(item))
    .join(language === 'es' ? ' o ' : ' or ');
}

/** How a Pokémon evolves, in one sentence. Empty when PokéAPI does not have it. */
export function describeEvolution(details: EvolutionDetail[], currentLanguage: string): string {
  const ways = selectWays(details ?? []);
  if (ways.length === 0) {
    return '';
  }

  const language = currentLanguage === 'es' ? 'es' : 'en';
  const say = (en: string, es: string) => language === 'es' ? es : en;
  const nameSpecies = (species: string) => toTitle(translatePokemonName(species, language));
  const nameMove = (move: string) => EVOLUTION_MOVE_NAMES[move]?.[language] ?? toTitle(move);

  const way = getSharedConditions(ways);
  const trigger = way.trigger?.name ?? '';
  const items = joinItemNames(ways, language);
  const isLevelUp = trigger === 'level-up' || trigger === 'in-battle-level-up';

  const describeTrigger = (): string => {
    if (isLevelUp) {
      if (way.min_level) return say(`Level ${way.min_level}`, `Nivel ${way.min_level}`);
      if (way.min_happiness) return say('Friendship', 'Amistad');
      if (way.min_steps) return say(`Level up after ${way.min_steps} steps`, `Subir de nivel tras ${way.min_steps} pasos`);
      return say('Level up', 'Subir de nivel');
    }
    if (trigger === 'use-item') return items;
    if (trigger === 'trade') {
      if (!way.trade_species) return say('Trade', 'Intercambio');
      const species = nameSpecies(way.trade_species.name);
      return say(`Trade for ${species}`, `Intercambio por ${species}`);
    }
    if (way.used_move && way.min_move_count) {
      const move = nameMove(way.used_move.name);
      return say(`Use ${move} ${way.min_move_count} times`, `Usar ${move} ${way.min_move_count} veces`);
    }
    return SPECIAL_TRIGGER_TEXTS[trigger]?.(way)[language] ?? say('Special method', 'Método especial');
  };

  let method = describeTrigger();
  if (items && (isLevelUp || trigger === 'trade')) {
    method += say(` holding ${items}`, ` llevando ${items}`);
  }
  if (way.known_move) {
    const move = nameMove(way.known_move.name);
    method += say(` knowing ${move}`, ` sabiendo ${move}`);
  }

  const conditions = [method];
  if (way.known_move_type) {
    const type = getTypeNameByLanguage(way.known_move_type.name, language);
    conditions.push(say(`knowing a ${type}-type move`, `sabiendo un movimiento ${type}`));
  }
  if (way.party_species) {
    const species = nameSpecies(way.party_species.name);
    conditions.push(say(`with ${species} in the party`, `con ${species} en el equipo`));
  }
  if (way.party_type) {
    const type = getTypeNameByLanguage(way.party_type.name, language);
    conditions.push(say(`with a ${type} type in the party`, `con un tipo ${type} en el equipo`));
  }
  if (typeof way.relative_physical_stats === 'number') {
    const comparison = Math.sign(way.relative_physical_stats);
    if (comparison > 0) conditions.push(say('Attack above Defense', 'Ataque mayor que Defensa'));
    if (comparison < 0) conditions.push(say('Attack below Defense', 'Ataque menor que Defensa'));
    if (comparison === 0) conditions.push(say('Attack equal to Defense', 'Ataque igual a Defensa'));
  }
  if (way.time_of_day && TIME_TEXTS[way.time_of_day]) conditions.push(TIME_TEXTS[way.time_of_day][language]);
  if (way.gender && GENDER_TEXTS[way.gender]) conditions.push(GENDER_TEXTS[way.gender][language]);
  if (way.needs_overworld_rain) conditions.push(say('while it rains', 'con lluvia'));
  if (way.turn_upside_down) conditions.push(say('with the console upside down', 'con la consola al revés'));
  if (way.needs_multiplayer) conditions.push(say('in multiplayer', 'en multijugador'));
  if (trigger === 'in-battle-level-up') conditions.push(say('in battle', 'en combate'));

  const regionalForm = getRegionalForm(way);
  if (regionalForm) conditions.push(say(`${regionalForm} form`, `forma de ${regionalForm}`));
  return conditions.join(', ');
}
