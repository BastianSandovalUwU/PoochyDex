import { ChangeDetectionStrategy, ChangeDetectorRef, Component, Input, OnChanges, OnDestroy, OnInit, SimpleChanges, inject } from '@angular/core';
import { PokemonSpecie } from '../../../../../../../entities/pokemon-specie.entity';
import { PokeApiService } from 'app/modules/shared/services/poke-api.service';
import { Chain, EvolutionChain } from '../../../../../../../entities/evolution-chain.entity';
import { HelperService } from 'app/modules/shared/services/helper.service';
import { toggleSectionCollapseAnimations } from 'app/modules/shared/animations/toggle-section-collapse.animation';
import { ErrorMessageService } from 'app/services/error-message.service';
import { describeEvolution } from 'app/modules/shared/utils/evolution.utils';
import { Subject, takeUntil } from 'rxjs';

/** The ring is narrower than tall: the cards must fit in the panel without touching each other. */
const RING_HORIZONTAL_RADIUS = 345;
const RING_VERTICAL_RADIUS = 400;
const RING_ARROW_RADIUS = 170;
/** With fewer evolutions the ring is mostly empty: only Eevee has it. */
const RING_MIN_EVOLUTIONS = 4;

@Component({
    selector: 'app-chain-evolution',
    templateUrl: './chain-evolution.component.html',
    styleUrls: ['./chain-evolution.component.scss'],
    animations: toggleSectionCollapseAnimations,
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class ChainEvolutionComponent implements OnInit, OnChanges, OnDestroy {
  private pokeApiService = inject(PokeApiService);
  private helperService = inject(HelperService);
  private errorMessageService = inject(ErrorMessageService);
  private cdr = inject(ChangeDetectorRef);

  @Input() language: string;
  @Input() pokemonSpecie: PokemonSpecie;

  evolutionChain: EvolutionChain;
  backgroundColor: string = '';
  filtersVisible = true;
  private destroy$ = new Subject<void>();

  ngOnInit() {
    this.getPokemonColor();
    this.getEvolutionChain();
  }

  ngOnChanges(changes: SimpleChanges): void {
    this.getPokemonColor();
    if (changes['pokemonSpecie']) {
      this.getEvolutionChain();
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  toggleFilters() {
    this.filtersVisible = !this.filtersVisible;
  }

  trackByStage(_index: number, stage: Chain): string {
    return stage.species.name;
  }

  hasRing(): boolean {
    return this.evolutionChain.chain.evolves_to.length >= RING_MIN_EVOLUTIONS;
  }

  describeEvolution(stage: Chain): string {
    return describeEvolution(stage.evolution_details, this.language);
  }

  getRingPosition(index: number): string {
    const angle = this.getRingAngle(index);
    const horizontalOffset = Math.round(Math.cos(angle) * RING_HORIZONTAL_RADIUS);
    const verticalOffset = Math.round(Math.sin(angle) * RING_VERTICAL_RADIUS);
    return `translate(${horizontalOffset}px, ${verticalOffset}px)`;
  }

  getRingArrowPosition(index: number): string {
    return `rotate(${this.getRingAngle(index)}rad) translate(${RING_ARROW_RADIUS}px)`;
  }

  private getRingAngle(index: number): number {
    return (index * 2 * Math.PI) / this.evolutionChain.chain.evolves_to.length;
  }

  getEvolutionChain() {
    this.pokeApiService.getEvolutionChainByUrl(this.pokemonSpecie.evolution_chain.url)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (evolution) => {
          this.populateEvolutionChainDetails(evolution);
        },
        error: (error) => {
          const errorMessage = this.language === 'es' ? 'Error al cargar la cadena de evolución' : 'Error loading evolution chain';
          this.errorMessageService.showError(errorMessage, error.message);
        }
      });
  }

  populateEvolutionChainDetails(evolution: EvolutionChain) {
    this.loadMemberCards(evolution.chain);
    this.evolutionChain = evolution;
    this.cdr.markForCheck();
  }

  private loadMemberCards(member: Chain): void {
    const { name, url } = member.species;
    this.helperService.getPokemonForCard(name, this.getSpeciesNumber(url))
      .pipe(takeUntil(this.destroy$))
      .subscribe(pokemon => {
        member.pokemon = pokemon;
        this.cdr.markForCheck();
      });
    member.evolves_to?.forEach(evolution => this.loadMemberCards(evolution));
  }

  /** Species URLs end with their number: `.../pokemon-species/52/`. */
  private getSpeciesNumber(speciesUrl: string): number {
    return Number(speciesUrl.split('/').filter(Boolean).pop());
  }

  getPokemonColor() {
    if (this.pokemonSpecie && this.pokemonSpecie.color) {
      this.backgroundColor = this.helperService.getPokemonColor(this.pokemonSpecie.color.name);
    } else {
      this.backgroundColor = '';
    }
  }
}
