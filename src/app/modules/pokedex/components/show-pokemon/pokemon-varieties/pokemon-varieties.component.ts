import { ChangeDetectionStrategy, ChangeDetectorRef, Component, Input, OnChanges, OnDestroy, OnInit, SimpleChanges, inject } from '@angular/core';
import { PokemonSpecie } from '../../../../../../../entities/pokemon-specie.entity';
import { HelperService } from 'app/modules/shared/services/helper.service';
import { Pokemon } from '../../../../../../../entities/poochydex-api/pokemon.type';
import { toggleSectionCollapseAnimations } from 'app/modules/shared/animations/toggle-section-collapse.animation';
import { Subject, takeUntil } from 'rxjs';

interface VarietyView {
  name: string;
  pokemon?: Pokemon;
}

@Component({
    selector: 'app-pokemon-varieties',
    templateUrl: './pokemon-varieties.component.html',
    styleUrls: ['./pokemon-varieties.component.scss'],
    animations: toggleSectionCollapseAnimations,
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class PokemonVarietiesComponent implements OnInit, OnChanges, OnDestroy {
  private helperService = inject(HelperService);
  private cdr = inject(ChangeDetectorRef);

  @Input() language: string = 'es';
  @Input() pokemonSpecie: PokemonSpecie;

  backgroundColor: string = '';
  pokemonVarieties: VarietyView[];
  pokemonId: string;
  filtersVisible = true;
  private destroy$ = new Subject<void>();

  ngOnInit() {
    this.getPokemonColor();
    this.getVarietiesInfo();
  }

  ngOnChanges(changes: SimpleChanges): void {
      if (changes['pokemonSpecie']) {
        this.getVarietiesInfo();
      }
      this.getPokemonColor();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  toggleFilters() {
    this.filtersVisible = !this.filtersVisible;
  }

  trackByVariety(_index: number, variety: VarietyView): string {
    return variety.name;
  }

  getVarietiesInfo() {
    this.pokemonVarieties = this.pokemonSpecie.varieties.map(({ pokemon: { name } }) => {
      const variety: VarietyView = { name };
      this.helperService.getPokemonForCard(name, this.pokemonSpecie.id)
        .pipe(takeUntil(this.destroy$))
        .subscribe(pokemon => {
          variety.pokemon = pokemon;
          this.cdr.markForCheck();
        });
      return variety;
    });
  }

  getPokemonColor() {
    if (this.pokemonSpecie && this.pokemonSpecie.color) {
      this.backgroundColor = this.helperService.getPokemonColor(this.pokemonSpecie.color.name);
    } else {
      this.backgroundColor = '';
    }
  }
}
