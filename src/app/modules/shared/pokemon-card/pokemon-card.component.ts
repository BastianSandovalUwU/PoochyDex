import { Component, Input, inject, ChangeDetectionStrategy } from '@angular/core';
import { HelperService } from '../services/helper.service';
import { formatPokemonName } from '../../../../../entities/common/enum';
import { Pokemon } from '../../../../../entities/poochydex-api/pokemon.type';

/** Longer names use a smaller text, so that two lines fit above the types. */
const LONG_NAME_LENGTH = 12;

@Component({
    selector: 'app-pokemon-card',
    templateUrl: './pokemon-card.component.html',
    styleUrls: ['./pokemon-card.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class PokemonCardComponent {
  private helperService = inject(HelperService);

  @Input() pokemon!: Pokemon;
  @Input() language: string = 'es';
  @Input() routerLinkPath: string[] = ['/pokedex/show-pokemon'];

  getGameIconNameForLanguage(typeName: string, language: string): string {
    return this.helperService.getGameIconNameForLanguage(typeName, language);
  }

  addZerosToNumber(number: number): string {
    return this.helperService.addZerosToNumber(number);
  }

  hasLongName(): boolean {
    return formatPokemonName(this.pokemon.name, this.language).length > LONG_NAME_LENGTH;
  }

  getPokemonRouterLink(): string[] {
    return [...this.routerLinkPath, this.pokemon.name];
  }
}

