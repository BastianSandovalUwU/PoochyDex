import { Injectable, inject } from '@angular/core';
import { combineLatest, Observable, catchError, map, of, shareReplay, switchMap } from 'rxjs';
import { PoochyDexApiService } from 'app/modules/poochyDexApi/services/poochy-dex-api.service';
import { Pokemon, PokemonArtwork, PokemonForm } from '../../../../../entities/poochydex-api/pokemon.type';
import { Pokemon as PokeApiPokemon } from '../../../../../entities/pokemon.entity';
import { PokeApiService } from './poke-api.service';
import { PokemonSpriteOption } from '../../../../../entities/poochydex-api/pokemon-sprite-option';
import { getPictureName } from '../../../../../entities/common/enum';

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

  /** Forms that had to be asked to PokéAPI, so that each one is only asked once. */
  private readonly pokeApiForms = new Map<string, Observable<Pokemon | undefined>>();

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
    const name = getPictureName(pokemonName);
    return this.allPokemon.find(pokemon => pokemon.name === name)
      ?? this.allPokemonForms.find(form => form.name === name);
  }

  /**
   * The Pokémon of the custom API. When it does not have it (Zygarde Complete...), or has it
   * without Home model and icon, PokéAPI gives what is missing.
   */
  private findWithPictures$(pokemonName: string): Observable<Pokemon | undefined> {
    return this.catalogReady$.pipe(
      map(() => this.findByName(pokemonName)),
      catchError(() => of(undefined)),
      switchMap(pokemon => pokemon?.sprites?.iconUrl || pokemon?.sprites?.homeUrl
        ? of(pokemon)
        : this.getPokeApiForm$(pokemonName).pipe(map(form => this.addMissingData(pokemon, form))))
    );
  }

  private addMissingData(pokemon?: Pokemon, pokeApiForm?: Pokemon): Pokemon | undefined {
    if (!pokemon || !pokeApiForm) {
      return pokemon ?? pokeApiForm;
    }
    const ownSprites = Object.fromEntries(Object.entries(pokemon.sprites ?? {}).filter(([, url]) => url));
    return { ...pokemon, sprites: { ...pokeApiForm.sprites, ...ownSprites } };
  }

  private getPokeApiForm$(pokemonName: string): Observable<Pokemon | undefined> {
    let form$ = this.pokeApiForms.get(pokemonName);
    if (!form$) {
      form$ = this.pokeApiService.getPokemonByName(pokemonName).pipe(
        map(pokemon => this.convertPokeApiForm(pokemon)),
        catchError(() => {
          this.pokeApiForms.delete(pokemonName);
          return of(undefined);
        }),
        shareReplay(1)
      );
      this.pokeApiForms.set(pokemonName, form$);
    }
    return form$;
  }

  /** The few forms without any picture, like the builds of Koraidon, use the ones of their species. */
  private convertPokeApiForm({ name, types, species, sprites }: PokeApiPokemon): Pokemon {
    const base = this.findByName(species.name);
    const home = sprites?.other?.home;
    const artwork = sprites?.other?.['official-artwork'];
    const ownPicture = home?.front_default || artwork?.front_default;
    const ownShiny = home?.front_default ? home.front_shiny : artwork?.front_shiny;
    const [type = '', type2] = types
      .map(({ type: { name: typeName } }) => typeName.charAt(0).toUpperCase() + typeName.slice(1));

    return {
      number: base?.number ?? 0,
      name,
      type,
      type2,
      generationId: base?.generationId ?? 0,
      sprites: {
        homeUrl: ownPicture || base?.sprites.homeUrl || '',
        homeShinyUrl: (ownPicture ? ownShiny : base?.sprites.homeShinyUrl) || '',
        iconUrl: sprites?.front_default || ownPicture || base?.sprites.iconUrl || ''
      }
    };
  }

  /**
   * Looks in the loaded lists because `/api/pokemon/name/{name}` does not know the alternate
   * forms: they are in another table.
   */
  getPokemonSpriteImg(pokemonName: string, option: PokemonSpriteOption): Observable<string> {
    const placeholder = SPRITE_PLACEHOLDER;

    return this.findWithPictures$(pokemonName).pipe(
      map(pokemon => {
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
          case PokemonSpriteOption.GlobalLinkArt2:
            return pokemon.sprites.globalLinkArt2 || placeholder;
          default:
            return placeholder;
        }
      })
    );
  }

  /** Data for `app-pokemon-card`, under the name it was asked for. */
  getPokemonForCard(pokemonName: string, pokedexNumber: number): Observable<Pokemon> {
    return this.findWithPictures$(pokemonName).pipe(
      map(pokemon => ({
        type: '',
        generationId: 0,
        ...pokemon,
        name: pokemonName,
        number: pokedexNumber,
        sprites: {
          homeUrl: '',
          homeShinyUrl: '',
          ...pokemon?.sprites,
          iconUrl: pokemon?.sprites.iconUrl || pokemon?.sprites.homeUrl || SPRITE_PLACEHOLDER
        }
      }))
    );
  }

  /**
   * Alternate artwork URLs from the custom API (Sugimori / Global Link), when present.
   * Synchronous: only reliable once `allPokemon`/`allPokemonForms` have already loaded.
   * Prefer `getPokemonArtwork$` when the catalog may still be in flight (e.g. deep link).
   */
  getPokemonArtwork(pokemonName: string): PokemonArtwork {
    return this.selectArtwork(this.findByName(pokemonName));
  }

  private selectArtwork(pokemon?: Pokemon): PokemonArtwork {
    if (!pokemon || !pokemon.sprites) {
      return {};
    }

    const { homeShinyUrl, sugimoriArt, globalLinkArt, globalLinkArt2 } = pokemon.sprites;

    return {
      ...(homeShinyUrl ? { homeShinyUrl } : {}),
      ...(sugimoriArt ? { sugimoriArt } : {}),
      ...(globalLinkArt ? { globalLinkArt } : {}),
      ...(globalLinkArt2 ? { globalLinkArt2 } : {})
    };
  }

  /** Same as `getPokemonArtwork`, but waits for the lists, and for PokéAPI when they lack the form. */
  getPokemonArtwork$(pokemonName: string): Observable<PokemonArtwork> {
    return this.findWithPictures$(pokemonName).pipe(map(pokemon => this.selectArtwork(pokemon)));
  }
}
