import { PokemonSpecie } from "./pokemon-specie.entity";
import { Pokemon } from "./pokemon.entity";
import { Pokemon as CatalogPokemon } from "./poochydex-api/pokemon.type";

export type EvolutionChain = {
  baby_trigger_item: null;
  chain:             Chain;
  id:                number;
}

export type Chain = {
  evolution_details: EvolutionDetail[];
  evolves_to:        Chain[];
  is_baby:           boolean;
  species:           NameUrl;
  pokemon?:          CatalogPokemon;
}

export type EvolutionDetail = {
  /** False for the ways that only work in old games. */
  is_default?:             boolean;
  /** 1 is female and 2 is male. */
  gender:                  number | null;
  held_item:               NameUrl | null;
  item:                    NameUrl | null;
  known_move:              NameUrl | null;
  known_move_type:         NameUrl | null;
  location:                NameUrl | null;
  min_affection:           number | null;
  min_beauty:              number | null;
  min_damage_taken:        number | null;
  min_happiness:           number | null;
  min_level:               number | null;
  min_move_count:          number | null;
  min_steps:               number | null;
  needs_multiplayer:       boolean;
  needs_overworld_rain:    boolean;
  party_species:           NameUrl | null;
  party_type:              NameUrl | null;
  region:                  NameUrl | null;
  relative_physical_stats: number | null;
  required_pokemon_form:   NameUrl | null;
  time_of_day:             string;
  trade_species:           NameUrl | null;
  trigger:                 NameUrl;
  turn_upside_down:        boolean;
  used_move:               NameUrl | null;
}

export type NameUrl = {
  name: string;
  url:  string;
}
export interface DetailChain extends EvolutionChain {
  detailPokemon: Pokemon[];
}
