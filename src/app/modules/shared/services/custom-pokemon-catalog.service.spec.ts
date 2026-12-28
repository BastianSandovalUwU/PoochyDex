import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { PoochyDexApiService } from 'app/modules/poochyDexApi/services/poochy-dex-api.service';
import { Pokemon, PokemonAllResponse } from '../../../../../entities/poochydex-api/pokemon.type';
import { PokemonSpriteOption } from '../../../../../entities/poochydex-api/pokemon-sprite-option';
import { Pokemon as PokeApiPokemon } from '../../../../../entities/pokemon.entity';
import { CustomPokemonCatalogService } from './custom-pokemon-catalog.service';
import { PokeApiService } from './poke-api.service';

describe('CustomPokemonCatalogService', () => {
  const placeholder = 'https://i.imgur.com/uKx7iOF.png';

  const createPokemon = (name: string, homeUrl: string): Pokemon => ({
    number: 26,
    name,
    type: 'Electric',
    generationId: 1,
    sprites: { homeUrl, homeShinyUrl: '', iconUrl: '' }
  });
  const respond = (...data: Pokemon[]): PokemonAllResponse => ({ success: true, message: '', data });

  let api: jasmine.SpyObj<PoochyDexApiService>;
  let pokeApi: jasmine.SpyObj<PokeApiService>;

  const readSprite = (name: string, option = PokemonSpriteOption.Home): string | undefined => {
    let sprite: string | undefined;
    TestBed.inject(CustomPokemonCatalogService).getPokemonSpriteImg(name, option).subscribe(url => sprite = url);
    return sprite;
  };

  const readCard = (name: string, pokedexNumber: number): Pokemon | undefined => {
    let card: Pokemon | undefined;
    TestBed.inject(CustomPokemonCatalogService).getPokemonForCard(name, pokedexNumber).subscribe(pokemon => card = pokemon);
    return card;
  };

  beforeEach(() => {
    pokeApi = jasmine.createSpyObj('PokeApiService', ['getPokemonByName']);
    api = jasmine.createSpyObj('PoochyDexApiService', ['getAllPokemon', 'getAllPokemonForms']);
    api.getAllPokemon.and.returnValue(of(respond(createPokemon('raichu', 'raichu.png'))));
    api.getAllPokemonForms.and.returnValue(of(respond(createPokemon('raichu-mega-x', 'mega-x.png'))));
    TestBed.configureTestingModule({ providers: [
      { provide: PoochyDexApiService, useValue: api },
      { provide: PokeApiService, useValue: pokeApi }
    ] });
  });

  it('finds the sprite of a regular Pokémon', () => {
    expect(readSprite('raichu')).toBe('raichu.png');
  });

  it('finds the sprite of an alternate form', () => {
    expect(readSprite('raichu-mega-x')).toBe('mega-x.png');
  });

  it('waits for the lists when they are still loading', () => {
    const forms$ = new Subject<PokemonAllResponse>();
    api.getAllPokemonForms.and.returnValue(forms$);
    let sprite: string | undefined;
    TestBed.inject(CustomPokemonCatalogService)
      .getPokemonSpriteImg('raichu-mega-x', PokemonSpriteOption.Home)
      .subscribe(url => sprite = url);

    expect(sprite).toBeUndefined();
    forms$.next(respond(createPokemon('raichu-mega-x', 'mega-x.png')));
    expect(sprite).toBe('mega-x.png');
  });

  it('shows the placeholder for unknown names and for empty sprites', () => {
    expect(readSprite('raichu-unknown')).toBe(placeholder);
    expect(readSprite('raichu-mega-x', PokemonSpriteOption.HomeShiny)).toBe(placeholder);
  });

  it('uses the Home sprite on the card when there is no icon', () => {
    const card = readCard('raichu-mega-x', 26);
    expect(card?.sprites.iconUrl).toBe('mega-x.png');
    expect(card?.type).toBe('Electric');
    expect(pokeApi.getPokemonByName).not.toHaveBeenCalled();
  });

  it('takes the card of a form that is not in the catalog from PokéAPI', () => {
    pokeApi.getPokemonByName.and.returnValue(of({
      types: [{ slot: 1, type: { name: 'electric', url: '' } }, { slot: 2, type: { name: 'water', url: '' } }],
      sprites: { front_default: 'wash.png' }
    } as unknown as PokeApiPokemon));
    const card = readCard('rotom-wash', 479);
    expect(card).toEqual(jasmine.objectContaining({ number: 479, name: 'rotom-wash', type: 'Electric', type2: 'Water' }));
    expect(card?.sprites.iconUrl).toBe('wash.png');
  });

  it('still answers a card when PokéAPI fails', () => {
    pokeApi.getPokemonByName.and.returnValue(throwError(() => new Error('offline')));
    const card = readCard('rotom-wash', 479);
    expect(card?.number).toBe(479);
    expect(card?.sprites.iconUrl).toBe(placeholder);
  });
});
