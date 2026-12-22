import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PokeApiService } from './poke-api.service';
import { getCorrectPokemonName } from '../../../../../entities/common/enum';

describe('Pokémon names', () => {
  describe('PokeApiService.getPokemonByName', () => {
    const requestedNames: [string, string][] = [
      ['frillish', 'frillish-male'],
      ['jellicent', 'jellicent-male'],
      ['pyroar', 'pyroar-male'],
      ['basculegion', 'basculegion-male'],
      ['dudunsparce', 'dudunsparce-two-segment'],
      ['frillish-female', 'frillish-female'],
      ['vulpix-alola', 'vulpix-alola'],
      ['pikachu', 'pikachu'],
      ['592', '592']
    ];

    requestedNames.forEach(([name, pokeApiName]) => {
      it(`should request ${pokeApiName} for ${name}`, () => {
        TestBed.configureTestingModule({
          providers: [provideHttpClient(), provideHttpClientTesting()]
        });
        const http = TestBed.inject(HttpTestingController);

        TestBed.inject(PokeApiService).getPokemonByName(name).subscribe();

        http.expectOne(`https://pokeapi.co/api/v2/pokemon/${pokeApiName}/`).flush({ name: pokeApiName });
        http.verify();
      });
    });
  });

  describe('getCorrectPokemonName', () => {
    it('should turn the names of PokéAPI into the ones of our own API', () => {
      expect(getCorrectPokemonName('frillish-male')).toBe('frillish');
      expect(getCorrectPokemonName('jellicent-male')).toBe('jellicent');
      expect(getCorrectPokemonName('pyroar-male')).toBe('pyroar');
    });

    it('should turn a species into its default form', () => {
      expect(getCorrectPokemonName('maushold')).toBe('maushold-family-of-four');
      expect(getCorrectPokemonName('Urshifu')).toBe('urshifu-single-strike');
    });

    it('should keep the names that are the same in both', () => {
      expect(getCorrectPokemonName('frillish')).toBe('frillish');
      expect(getCorrectPokemonName('pikachu')).toBe('pikachu');
    });
  });
});
