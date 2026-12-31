export interface PokemonSprites {
  homeUrl: string;
  homeShinyUrl: string;
  iconUrl: string;
  sugimoriArt?: string;
  globalLinkArt?: string;
  /** Another drawing in the style of Global Link: only some Pokémon have more than one. */
  globalLinkArt2?: string;
}

/** The pictures besides the Home model and the icon. It only has the ones that exist. */
export type PokemonArtwork = Partial<Omit<PokemonSprites, 'homeUrl' | 'iconUrl'>>;

export interface Pokemon {
  id?: number;
  number: number;
  name: string;
  type: string;
  type2?: string;
  generationId: number;
  sprites: PokemonSprites;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface PokemonAllResponse {
  success: boolean;
  message: string;
  data: Pokemon[];
}

export interface PokemonResponse {
  success: boolean;
  message: string;
  data: Pokemon;
}

// Formas alternativas: misma estructura que Pokemon
export interface PokemonForm extends Pokemon {}

export interface PokemonFormAllResponse {
  success: boolean;
  message: string;
  data: PokemonForm[];
}

export interface PokemonFormResponse {
  success: boolean;
  message: string;
  data: PokemonForm;
}

export interface CreatePokemonRequest {
  number: number;
  name: string;
  type: string;
  type2?: string;
  generationId: number;
  sprites: PokemonSprites;
}

export interface UpdatePokemonRequest {
  number?: number;
  name?: string;
  type?: string;
  type2?: string;
  generationId?: number;
  sprites?: PokemonSprites;
}


