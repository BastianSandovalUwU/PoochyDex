import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { PoochyDexApiService } from 'app/modules/poochyDexApi/services/poochy-dex-api.service';
import { Pokemon, PokemonAllResponse, PokemonArtwork } from '../../../../../entities/poochydex-api/pokemon.type';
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

  const readArtwork = (name: string): PokemonArtwork | undefined => {
    let artwork: PokemonArtwork | undefined;
    TestBed.inject(CustomPokemonCatalogService).getPokemonArtwork$(name).subscribe(value => artwork = value);
    return artwork;
  };

  beforeEach(() => {
    pokeApi = jasmine.createSpyObj('PokeApiService', ['getPokemonByName']);
    pokeApi.getPokemonByName.and.returnValue(throwError(() => new Error('not found')));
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
      name: 'rotom-wash',
      species: { name: 'rotom', url: '' },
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

  it('uses the pictures of the form that looks the same', () => {
    api.getAllPokemon.and.returnValue(of(respond(createPokemon('zygarde-50', 'zygarde.png'))));
    expect(readSprite('zygarde-50-power-construct')).toBe('zygarde.png');
    expect(readCard('zygarde-50-power-construct', 718)?.name).toBe('zygarde-50-power-construct');
    expect(pokeApi.getPokemonByName).not.toHaveBeenCalled();
  });

  it('takes the pictures of a missing form from PokéAPI, and asks only once', () => {
    pokeApi.getPokemonByName.and.returnValue(of({
      name: 'zygarde-complete', types: [], species: { name: 'zygarde', url: '' },
      sprites: { front_default: 'icon.png', other: { home: { front_default: 'home.png', front_shiny: 'shiny.png' } } }
    } as unknown as PokeApiPokemon));
    let shiny: string | undefined;
    TestBed.inject(CustomPokemonCatalogService).getPokemonArtwork$('zygarde-complete').subscribe(({ homeShinyUrl }) => shiny = homeShinyUrl);
    expect(shiny).toBe('shiny.png');
    expect(readSprite('zygarde-complete')).toBe('home.png');
    expect(pokeApi.getPokemonByName).toHaveBeenCalledTimes(1);
  });

  describe('when the form only has its Global Link art', () => {
    beforeEach(() => {
      const form = createPokemon('kyurem-black', '');
      form.sprites.globalLinkArt = 'global-link.png';
      api.getAllPokemonForms.and.returnValue(of(respond(form)));
    });

    it('keeps it and takes the other pictures from PokéAPI', () => {
      pokeApi.getPokemonByName.and.returnValue(of({
        name: 'kyurem-black', types: [], species: { name: 'kyurem', url: '' },
        sprites: { front_default: 'icon.png', other: { home: { front_default: 'home.png', front_shiny: 'shiny.png' } } }
      } as unknown as PokeApiPokemon));
      expect(readArtwork('kyurem-black')).toEqual({ homeShinyUrl: 'shiny.png', globalLinkArt: 'global-link.png' });
      expect(readSprite('kyurem-black')).toBe('home.png');
      expect(readCard('kyurem-black', 646)?.type).toBe('Electric');
    });

    it('keeps it when PokéAPI fails', () => {
      expect(readArtwork('kyurem-black')).toEqual({ globalLinkArt: 'global-link.png' });
      expect(readSprite('kyurem-black')).toBe(placeholder);
    });
  });

  it('gives both Global Link drawings, and the second one only when it exists', () => {
    const greninja = createPokemon('greninja', 'greninja.png');
    greninja.sprites.globalLinkArt = 'global-link.png';
    greninja.sprites.globalLinkArt2 = 'global-link-2.png';
    const raichu = createPokemon('raichu', 'raichu.png');
    raichu.sprites.globalLinkArt = 'raichu-global-link.png';
    api.getAllPokemon.and.returnValue(of(respond(greninja, raichu)));

    expect(readArtwork('greninja')).toEqual({ globalLinkArt: 'global-link.png', globalLinkArt2: 'global-link-2.png' });
    expect(readSprite('greninja', PokemonSpriteOption.GlobalLinkArt2)).toBe('global-link-2.png');
    expect(readArtwork('raichu')).toEqual({ globalLinkArt: 'raichu-global-link.png' });
    expect(readSprite('raichu', PokemonSpriteOption.GlobalLinkArt2)).toBe(placeholder);
  });

  it('uses the pictures of the species when the form has none', () => {
    api.getAllPokemon.and.returnValue(of(respond(createPokemon('koraidon', 'koraidon.png'))));
    pokeApi.getPokemonByName.and.returnValue(of({
      name: 'koraidon-limited-build', types: [], species: { name: 'koraidon', url: '' }, sprites: { front_default: null }
    } as unknown as PokeApiPokemon));
    expect(readSprite('koraidon-limited-build')).toBe('koraidon.png');
  });
});
