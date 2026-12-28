import { Injectable, inject } from '@angular/core';
import { combineLatest, Observable, catchError, map, of, shareReplay, switchMap } from 'rxjs';
import { PoochyDexApiService } from 'app/modules/poochyDexApi/services/poochy-dex-api.service';
import { Pokemon, PokemonForm } from '../../../../../entities/poochydex-api/pokemon.type';
import { Pokemon as PokeApiPokemon } from '../../../../../entities/pokemon.entity';
import { PokeApiService } from './poke-api.service';
import { PokemonSpriteOption } from '../../../../../entities/poochydex-api/pokemon-sprite-option';
import { getCorrectPokemonName } from '../../../../../entities/common/enum';

const SPRITE_PLACEHOLDER = 'https://i.imgur.com/uKx7iOF.png';

/**
 * Data from the custom Node API: national list, forms, and sprite URLs for the UI.
 */
@Injectable({
  providedIn: 'root'
})
export class CustomPokemonCatalogService {
  private poochyDexApiService = inject(PoochyDexApiService);
  private pokeApiService = inject(PokeApiService);


  allPokemon: Pokemon[] = [];
  allPokemonForms: PokemonForm[] = [];

  /**
   * Emits once both the Pokémon list and the forms list have loaded, so callers loading
   * straight into a detail page (deep link / page refresh) don't read `allPokemon` before
   * the catalog request resolves and silently get no alternate artwork.
   */
  private readonly catalogReady$: Observable<[Pokemon[], PokemonForm[]]>;

  constructor() {
    const allPokemon$ = this.poochyDexApiService.getAllPokemon().pipe(
      map((response) => {
        this.allPokemon = response.data;
        return this.allPokemon;
      }),
      shareReplay(1)
    );
    const allPokemonForms$ = this.poochyDexApiService.getAllPokemonForms().pipe(
      map((response) => {
        this.allPokemonForms = response.data;
        return this.allPokemonForms;
      }),
      shareReplay(1)
    );

    this.catalogReady$ = combineLatest([allPokemon$, allPokemonForms$]).pipe(shareReplay(1));
    this.catalogReady$.subscribe();
  }

  private findByName(pokemonName: string): Pokemon | PokemonForm | undefined {
    const name = getCorrectPokemonName(pokemonName);
    return this.allPokemon.find(pokemon => pokemon.name === name)
      ?? this.allPokemonForms.find(form => form.name === name);
  }

  /**
   * Looks in the loaded lists because `/api/pokemon/name/{name}` does not know the alternate
   * forms: they are in another table.
   */
  getPokemonSpriteImg(pokemonName: string, option: PokemonSpriteOption): Observable<string> {
    const placeholder = SPRITE_PLACEHOLDER;

    return this.catalogReady$.pipe(
      map(() => {
        const pokemon = this.findByName(pokemonName);
        if (!pokemon || !pokemon.sprites) {
          return placeholder;
        }

        switch (option) {
          case PokemonSpriteOption.Icon:
            return pokemon.sprites.iconUrl || placeholder;
          case PokemonSpriteOption.Home:
            return pokemon.sprites.homeUrl || placeholder;
          case PokemonSpriteOption.HomeShiny:
            return pokemon.sprites.homeShinyUrl || placeholder;
          case PokemonSpriteOption.SugimoriArt:
            return pokemon.sprites.sugimoriArt || placeholder;
          case PokemonSpriteOption.GlobalLinkArt:
            return pokemon.sprites.globalLinkArt || placeholder;
          default:
            return placeholder;
        }
      }),
      catchError(() => of(placeholder))
    );
  }

  /**
   * Data for `app-pokemon-card`, under the name it was asked for. The forms that the custom API
   * does not have (Rotom Wash, Pikachu with a cap...) or has without pictures take their types and sprite from PokéAPI.
   */
  getPokemonForCard(pokemonName: string, pokedexNumber: number): Observable<Pokemon> {
    return this.catalogReady$.pipe(
      map(() => this.findByName(pokemonName)),
      catchError(() => of(undefined)),
      switchMap(pokemon => pokemon?.sprites?.iconUrl || pokemon?.sprites?.homeUrl
        ? of(this.withCardIcon(pokemon, pokemonName))
        : this.pokeApiService.getPokemonByName(pokemonName).pipe(
          map(pokeApiPokemon => this.createCardPokemon(pokemonName, pokedexNumber, pokeApiPokemon)),
          catchError(() => of(this.createCardPokemon(pokemonName, pokedexNumber)))
        ))
    );
  }

  private withCardIcon(pokemon: Pokemon, name: string): Pokemon {
    const { iconUrl, homeUrl } = pokemon.sprites;
    return { ...pokemon, name, sprites: { ...pokemon.sprites, iconUrl: iconUrl || homeUrl } };
  }

  private createCardPokemon(name: string, pokedexNumber: number, pokeApiPokemon?: PokeApiPokemon): Pokemon {
    const [type = '', type2] = (pokeApiPokemon?.types ?? [])
      .map(({ type: { name: typeName } }) => typeName.charAt(0).toUpperCase() + typeName.slice(1));
    return {
      number: pokedexNumber,
      name,
      type,
      type2,
      generationId: 0,
      sprites: {
        homeUrl: '',
        homeShinyUrl: '',
        iconUrl: pokeApiPokemon?.sprites?.front_default || SPRITE_PLACEHOLDER
      }
    };
  }

  /**
   * Alternate artwork URLs from the custom API (Sugimori / Global Link), when present.
   * Synchronous: only reliable once `allPokemon`/`allPokemonForms` have already loaded.
   * Prefer `getPokemonArtwork$` when the catalog may still be in flight (e.g. deep link).
   */
  getPokemonArtwork(pokemonName: string): { homeShinyUrl?: string; sugimoriArt?: string; globalLinkArt?: string } {
    const pokemon = this.findByName(pokemonName);

    if (!pokemon || !pokemon.sprites) {
      return {};
    }

    const { homeShinyUrl, sugimoriArt, globalLinkArt } = pokemon.sprites;

    return {
      ...(homeShinyUrl ? { homeShinyUrl } : {}),
      ...(sugimoriArt ? { sugimoriArt } : {}),
      ...(globalLinkArt ? { globalLinkArt } : {})
    };
  }

  /** Same as `getPokemonArtwork`, but waits for the catalog lists to finish loading first. */
  getPokemonArtwork$(pokemonName: string): Observable<{ homeShinyUrl?: string; sugimoriArt?: string; globalLinkArt?: string }> {
    return this.catalogReady$.pipe(map(() => this.getPokemonArtwork(pokemonName)));
  }
}
