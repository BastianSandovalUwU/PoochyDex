import { TestBed } from '@angular/core/testing';
import { Subject, of } from 'rxjs';
import { PoochyDexApiService } from 'app/modules/poochyDexApi/services/poochy-dex-api.service';
import { Pokemon, PokemonAllResponse } from '../../../../../entities/poochydex-api/pokemon.type';
import { PokemonSpriteOption } from '../../../../../entities/poochydex-api/pokemon-sprite-option';
import { CustomPokemonCatalogService } from './custom-pokemon-catalog.service';

describe('CustomPokemonCatalogService.getPokemonSpriteImg', () => {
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

  const readSprite = (name: string, option = PokemonSpriteOption.Home): string | undefined => {
    let sprite: string | undefined;
    TestBed.inject(CustomPokemonCatalogService).getPokemonSpriteImg(name, option).subscribe(url => sprite = url);
    return sprite;
  };

  beforeEach(() => {
    api = jasmine.createSpyObj('PoochyDexApiService', ['getAllPokemon', 'getAllPokemonForms']);
    api.getAllPokemon.and.returnValue(of(respond(createPokemon('raichu', 'raichu.png'))));
    api.getAllPokemonForms.and.returnValue(of(respond(createPokemon('raichu-mega-x', 'mega-x.png'))));
    TestBed.configureTestingModule({ providers: [{ provide: PoochyDexApiService, useValue: api }] });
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
});
