import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, throwError, BehaviorSubject } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { Pokemon, PokemonFull } from '../../../../../entities/pokemon.entity';
import { PokemonSpecie } from '../../../../../entities/pokemon-specie.entity';
import { MachineMove } from '../../../../../entities/machine-move.entity';
import { DetailMove, Move } from '../../../../../entities/moves.entity';
import { PokemonAbility } from '../../../../../entities/pokemon-ability.entity';
import { NetworkService } from './network.service';
import { EvolutionChain } from '../../../../../entities/evolution-chain.entity';
import { GameVersion } from '../../../../../entities/game-version.entity';
import { GenerationInfo } from '../../../../../entities/generation.entity';
import { Pokedex, PokedexList } from '../../../../../entities/poke-api.entity';
import { getPokeApiPokemonName } from '../../../../../entities/common/enum';
import { createPlaceHolderMove } from '../utils/move.utils';

@Injectable({
  providedIn: 'root'
})
export class PokeApiService {
  private http = inject(HttpClient);
  private networkService = inject(NetworkService);

  private readonly POKEMON_CACHE_KEY = 'pokemon_cache';
  private readonly MAX_CACHE_SIZE = 2000;

  apiUrl = 'https://pokeapi.co/api/v2'

  // 'network' | 'cache'
  private lastDataSourceSubject = new BehaviorSubject<'network' | 'cache'>('network');
  lastDataSource$ = this.lastDataSourceSubject.asObservable();

  private isOnline = true;

  constructor() {
    this.networkService.isOnline$.subscribe(v => this.isOnline = v);
  }

  private convertToLitePokemon(pokemon: PokemonFull): Pokemon {
    return {
      id: pokemon.id,
      name: pokemon.name,
      types: pokemon.types,
      stats: pokemon.stats,
      abilities: pokemon.abilities,
      height: pokemon.height,
      weight: pokemon.weight,
      baseExperience: pokemon.baseExperience,
      forms: pokemon.forms,
      game_indices: pokemon.game_indices,
      species: pokemon.species,
      is_default: pokemon.is_default,
      cries: pokemon.cries,
      moves: pokemon.moves,
      sprites: pokemon.sprites,
    };
  }

  private getPokemonFromCache(name: string): Pokemon | null {
    try {
      const cache = localStorage.getItem(this.POKEMON_CACHE_KEY);
      if (cache) {
        const pokemonCache = JSON.parse(cache) as { [key: string]: Pokemon };
        return Object.values(pokemonCache).find(pokemon =>
          pokemon.name.toLowerCase() === name.toLowerCase()
        ) || null;
      }
      return null;
    } catch (error) {
      return null;
    }
  }

  private setPokemonInCache(name: string, pokemon: PokemonFull): void {
    try {
      const cache = localStorage.getItem(this.POKEMON_CACHE_KEY);
      const pokemonCache = cache ? JSON.parse(cache) : {};

      const cacheKeys = Object.keys(pokemonCache);
      if (cacheKeys.length >= this.MAX_CACHE_SIZE) {
        delete pokemonCache[cacheKeys[0]];
      }

      const litePokemon = this.convertToLitePokemon(pokemon);
      pokemonCache[pokemon.id] = litePokemon;
      localStorage.setItem(this.POKEMON_CACHE_KEY, JSON.stringify(pokemonCache));
    } catch (error) {
      console.error('Error writing Pokémon cache:', error);
      try {
        localStorage.removeItem(this.POKEMON_CACHE_KEY);
        const pokemonCache = { [pokemon.id]: this.convertToLitePokemon(pokemon) };
        localStorage.setItem(this.POKEMON_CACHE_KEY, JSON.stringify(pokemonCache));
      } catch (retryError) {
        console.error('Error clearing and rewriting Pokémon cache:', retryError);
      }
    }
  }

  getPokemonMoves(pokemonId: string): Observable<Move[]> {
    // Do not cache moves (reduces localStorage usage)
    const url = `${this.apiUrl}/pokemon/${pokemonId}/`;
    return this.http.get<PokemonFull>(url).pipe(
      map(pokemon => {
        return pokemon.moves;
      }),
      catchError(error => {
        console.error('Error fetching Pokémon moves:', error);
        return throwError(() => error);
      })
    );
  }

  getAllPokemon(): Observable<any> {
    const url = `${this.apiUrl}/pokemon/?limit=1302`;
    return this.http.get<any>(url).pipe(
      catchError(error => {
        console.error('Error fetching Pokémon list:', error);
        return throwError(() => error);
      })
    );
  }

  getPokemonByName(name: string): Observable<Pokemon> {
    const url = `${this.apiUrl}/pokemon/${getPokeApiPokemonName(name)}/`;
    return this.http.get<PokemonFull>(url).pipe(
      map(response => this.convertToLitePokemon(response)),
      catchError(error => {
        console.error('Error fetching Pokémon by name:', name, error);
        return throwError(() => error);
      })
    );
  }


  getPokemonByUrl(url: string): Observable<Pokemon> {
    return this.http.get<PokemonFull>(url).pipe(
      catchError(error => {
        console.error('Error fetching Pokémon by URL:', error);
        return throwError(() => error);
      }),
      map(response => this.convertToLitePokemon(response))
    );
  }

  getPokemonSpecieById(id: string): Observable<PokemonSpecie> {
    const url = `${this.apiUrl}/pokemon-species/${id}/`;
    return this.http.get<PokemonSpecie>(url).pipe(
      catchError(error => {
        console.error('Error fetching Pokémon species:', id, error);
        return throwError(() => error);
      })
    );
  }
  getPokemonSpecieByUrl(url: string): Observable<PokemonSpecie> {
    return this.http.get<PokemonSpecie>(url).pipe(
      catchError(error => {
        console.error('Error fetching Pokémon species by URL:', error);
        return throwError(() => error);
      })
    );
  }

  getPokemonByGeneration(generationNumber: number): Observable<any> {
    const url = `${this.apiUrl}/generation/${generationNumber}/`;
    return this.http.get<any>(url).pipe(
      catchError(error => {
        console.error('Error fetching Pokémon by generation:', generationNumber, error);
        return throwError(() => error);
      })
    );
  }

  getLanguageById(url: string): Observable<any> {
    return this.http.get<any>(url).pipe(
      catchError(error => {
        console.error('Error fetching language resource:', error);
        return throwError(() => error);
      })
    );
  }

  getMoveByUrl(url: string, name: string, gameName: string): Observable<DetailMove> {
    return this.http.get<DetailMove>(url).pipe(
      catchError(() => {
        const placeHolderMove = createPlaceHolderMove(name, gameName);
        return of(placeHolderMove);
      })
    );
  }

  getMoveByName(name: string, gameName: string): Observable<DetailMove> {
    const url = `${this.apiUrl}/move/${name}/`;
    return this.http.get<DetailMove>(url).pipe(
      catchError(error => {
        console.error('Error fetching move:', error);
        const placeHolderMove = createPlaceHolderMove(name, gameName);
        return of(placeHolderMove);
      })
    );
  }

  getMachineMoveByUrl(url: string): Observable<MachineMove> {
    return this.http.get<MachineMove>(url).pipe(
      catchError(() => {
        return of(null);
      })
    );
  }

  getAbilityById(id: string): Observable<PokemonAbility> {
    const url = `${this.apiUrl}/ability/${id}/`;
    return this.http.get<PokemonAbility>(url).pipe(
      catchError(error => {
        console.error('Error fetching ability:', id, error);
        return throwError(() => error);
      })
    );
  }

  getEvolutionChainByUrl(url: string): Observable<EvolutionChain> {
    return this.http.get<EvolutionChain>(url).pipe(
      catchError(error => {
        console.error('Error fetching evolution chain:', error);
        return throwError(() => error);
      })
    );
  }

  getAbilityByUrl(url: string): Observable<PokemonAbility> {
    return this.http.get<PokemonAbility>(url).pipe(
      catchError(error => {
        console.error('Error fetching ability by URL:', error);
        return throwError(() => error);
      })
    );
  }

  getPokedex(pokedexNumber: number): Observable<Pokedex> {
    const url = `${this.apiUrl}/pokedex/${pokedexNumber}/`;
    return this.http.get<Pokedex>(url).pipe(
      catchError(error => {
        console.error('Error fetching Pokédex:', error);
        return throwError(() => error);
      })
    );
  }

  getAllPokedex(): Observable<PokedexList> {
    const url = `${this.apiUrl}/pokedex?offset=0&limit=50`;
    return this.http.get<PokedexList>(url).pipe(
      catchError(error => {
        console.error('Error fetching Pokédex list:', error);
        return throwError(() => error);
      })
    );
  }

  getPokemonLocalization(pokedexNumber: number): Observable<any> {
    const url = `${this.apiUrl}/pokemon/${pokedexNumber}/encounters/`;
    return this.http.get<any>(url).pipe(
      catchError(error => {
        console.error('Error fetching localization:', error);
        return throwError(() => error);
      })
    );
  }
  getGenerationInfo(generationName: string): Observable<GenerationInfo> {
    const url = `${this.apiUrl}/generation/${generationName}/`;
    return this.http.get<any>(url).pipe(
      catchError(error => {
        console.error('Error fetching generation:', error);
        return throwError(() => error);
      })
    );
  }
  getGameVersionInfo(versionName: string): Observable<GameVersion> {
    const url = `${this.apiUrl}/version/${versionName}/`;
    return this.http.get<GameVersion>(url).pipe(
      catchError(error => {
        console.error('Error fetching game version:', error);
        return throwError(() => error);
      })
    );
  }
  getVersionGroupInfo(versionGroupName: string): Observable<any> {
    const url = `${this.apiUrl}/version-group/${versionGroupName}/`;
    return this.http.get<any>(url).pipe(
      catchError(error => {
        console.error('Error fetching version group:', error);
        return throwError(() => error);
      })
    );
  }

  checkPokemonForm(name: string): boolean {
    return name.includes('-mega') || name.includes('-gmax') || name.includes('-primal');
  }

  getBasePokemonNameFromForm(name: string): string {
    return name.replace(/-mega.*$/, '').replace(/-gmax$/, '').replace(/-primal$/, '');
  }

  /**
   * Future: when loading mega / gmax / primal forms by composite name, fetch the base species
   * from PokéAPI, clone IDs/sprites under the form name, and cache (similar to old private helper).
   * Not used yet — `checkPokemonForm` / `getBasePokemonNameFromForm` already support detection.
   */

  clearCache(): void {
    try {
      localStorage.removeItem(this.POKEMON_CACHE_KEY);
      console.log('Pokémon cache cleared');
    } catch (error) {
      console.error('Error clearing cache:', error);
    }
  }

  getCacheSize(): { pokemon: number } {
    try {
      const pokemonCache = localStorage.getItem(this.POKEMON_CACHE_KEY);
      const pokemonCount = pokemonCache ? Object.keys(JSON.parse(pokemonCache)).length : 0;

      return { pokemon: pokemonCount };
    } catch (error) {
      console.error('Error reading cache size:', error);
      return { pokemon: 0 };
    }
  }
}
