import { Component, OnInit, DestroyRef, inject, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { LanguageService } from '../services/language.service';
import { ALL_POKEMON_ALOLA } from '../../../../../entities/common/alola-pokemon-data';
import { ALL_POKEMON_GALAR } from '../../../../../entities/common/galar-pokemon-data';
import { ALL_POKEMON_HOENN } from '../../../../../entities/common/hoenn-pokemon-data';
import { ALL_POKEMON_JOTHO } from '../../../../../entities/common/jotho-pokemon-data';
import { ALL_POKEMON_KALOS } from '../../../../../entities/common/kalos-pokemon-data';
import { ALL_POKEMON_KANTO } from '../../../../../entities/common/kanto-pokemon-data';
import { ALL_POKEMON_PALDEA } from '../../../../../entities/common/paldea-pokemon-data';
import { ALL_POKEMON_SINNOH } from '../../../../../entities/common/sinnoh-pokemon-data';
import { ALL_POKEMON_UNOVA } from '../../../../../entities/common/unova-pokemon-data';
import { formatPokemonName } from '../../../../../entities/common/enum';
import { PokemonList } from '../../../../../entities/pokemon-list.entity';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
    selector: 'app-search-button',
    templateUrl: './search-button.component.html',
    styleUrls: ['./search-button.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class SearchButtonComponent implements OnInit {
  private router = inject(Router);
  private languageService = inject(LanguageService);

  private destroyRef = inject(DestroyRef);

  showSearch = false;
  searchQuery = '';
  data: PokemonList[] = [...ALL_POKEMON_KANTO, ...ALL_POKEMON_JOTHO,
    ...ALL_POKEMON_HOENN, ...ALL_POKEMON_SINNOH, ...ALL_POKEMON_UNOVA,
    ...ALL_POKEMON_KALOS, ...ALL_POKEMON_ALOLA, ...ALL_POKEMON_GALAR, ...ALL_POKEMON_PALDEA];
  filteredData: PokemonList[] = [];
  limitedFilteredData: PokemonList[] = [];
  language: string;

  ngOnInit() {
    this.getLanguage();
    setTimeout(() => {
      const searchButton = document.querySelector("#searchButton") as HTMLElement;
      if (searchButton) {
        searchButton.style.transform = "scale(1)";
        searchButton.setAttribute("class", "scale-in-center");
      }
    }, 200);
  }

  getLanguage() {
    this.languageService.currentLanguage$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(language => {
      this.language = language;
    });
  }

  toggleSearch() {
    this.showSearch = !this.showSearch;

    if (!this.showSearch) {
      this.searchQuery = '';
      this.limitedFilteredData = [];
    }
  }

  filterData() {
    const query = this.searchQuery.toLowerCase();
    this.filteredData = this.data.filter(({ name }) => name.toLowerCase().includes(query)
      || formatPokemonName(name, this.language).toLowerCase().includes(query));
    this.limitedFilteredData = this.filteredData.slice(0, 10);
  }

  navigateToPokemon(pokemonName: string) {
    this.router.navigate(['/pokedex/show-pokemon/', pokemonName]);
    this.toggleSearch();
  }

  trackByPokemonName(index: number, item: PokemonList): string {
    return item.name;
  }

}
