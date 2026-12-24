import { ChangeDetectionStrategy, ChangeDetectorRef, Component, Input, OnChanges, OnDestroy, OnInit, SimpleChanges, inject } from '@angular/core';
import { Pokemon } from '../../../../../../../entities/pokemon.entity';
import { PokeApiService } from 'app/modules/shared/services/poke-api.service';
import { HelperService } from 'app/modules/shared/services/helper.service';
import { FilteredByEgg, FilteredByMachine, FilteredByTrain, FilteredByTutor, FilteredMove, Move, TypeDetail } from '../../../../../../../entities/moves.entity';
import { Subject, catchError, forkJoin, of, takeUntil } from 'rxjs';
import { ExtendedMachineDetail } from '../../../../../../../entities/machine-move.entity';
import { PokemonSpecie } from '../../../../../../../entities/pokemon-specie.entity';
import { TabItem } from 'app/modules/shared/custom-tabs/custom-tabs.component';
import { ErrorMessageService } from 'app/services/error-message.service';
import { MatTabChangeEvent } from '@angular/material/tabs';
import { toggleSectionCollapseAnimations } from 'app/modules/shared/animations/toggle-section-collapse.animation';
import { TYPE_ORDER } from '../../../../../../../entities/common/const.interface';

@Component({
    selector: 'app-pokemon-moves',
    templateUrl: './pokemon-moves.component.html',
    styleUrls: ['./pokemon-moves.component.scss'],
    animations: toggleSectionCollapseAnimations,
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class PokemonMovesComponent implements OnInit, OnDestroy, OnChanges {
  private pokeApiService = inject(PokeApiService);
  private helperService = inject(HelperService);
  private errorMessageService = inject(ErrorMessageService);
  private cdr = inject(ChangeDetectorRef);

  @Input() language: string = 'es';
  @Input() pokemon: Pokemon;
  @Input() pokemonSpecie: PokemonSpecie;
  @Input() movesWithTypes: { moveName: string, move: Move, types: TypeDetail[] }[] = [];
  /** While parent fetches move details from PokéAPI */
  @Input() movesLoading = false;
  private unsubscribe$ = new Subject<void>();

  versionGroups: string[] = [];
  /** Version groups that teach moves via the 'train' method (e.g. Champions); shown only in the training section. */
  trainVersionGroups: string[] = [];
  levelUpTabs: TabItem[] = [];
  levelUpSelectedVersionGroup: string = '';
  tutorSelectedVersionGroup: string = '';
  machineSelectedVersionGroup: string = '';
  eggSelectedVersionGroup: string = '';
  trainSelectedVersionGroup: string = '';
  filteredMoves: FilteredMove[] = [];
  filteredMovesByMachine: FilteredByMachine[] = [];
  filteredMovesByTutor: FilteredByTutor[] = [];
  filteredMovesByEgg: FilteredByEgg[] = [];
  filteredMovesByTrain: FilteredByTrain[] = [];
  backgroundColor: string = '';
  selectedTabIndex = 0;
  selectedTabIndexMT = 0;
  selectedTabIndexTutor = 0;
  selectedTabIndexTutorEgg = 0;
  selectedTabIndexTrain = 0;
  filtersVisibleLevel = true;
  filtersVisibleMt = true;
  filtersVisibleTutor = true;
  filtersVisibleEgg = true;
  filtersVisibleTrain = true;
  /** Caches resolved machine moves per version group to avoid refetching (e.g. on language toggle). */
  private machineMovesCache = new Map<string, FilteredByMachine[]>();

  ngOnInit() {
    this.getPokemonColor();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['movesLoading']?.previousValue === true && changes['movesLoading']?.currentValue === false) {
      this.filtersVisibleLevel = true;
    }
    if (changes['pokemon']) {
      // New Pokémon: previously fetched machine moves no longer apply.
      this.machineMovesCache.clear();
    }
    if (changes['movesWithTypes']) {
      this.processMoves();
    }
    if (changes['pokemonSpecie'] && !changes['pokemonSpecie'].firstChange) {
      this.getPokemonColor();
    }
  }

  ngOnDestroy(): void {
    this.unsubscribe$.next();
    this.unsubscribe$.complete();
  }

  toggleFilters(option: string) {
    switch (option) {
      case "lvl":
        this.filtersVisibleLevel = !this.filtersVisibleLevel;
        break;
      case "mt":
        this.filtersVisibleMt = !this.filtersVisibleMt;
        break;
      case "tutor":
        this.filtersVisibleTutor = !this.filtersVisibleTutor;
        break;
      case "egg":
        this.filtersVisibleEgg = !this.filtersVisibleEgg;
        break;
      case "train":
        this.filtersVisibleTrain = !this.filtersVisibleTrain;
        break;
      default:
        break;
    }
  }

  processMoves(): void {
    if (this.movesWithTypes.length > 0) {
      this.extractVersionGroups();
    } else {
      this.versionGroups = [];
      this.trainVersionGroups = [];
      this.filteredMoves = [];
      this.filteredMovesByMachine = [];
      this.filteredMovesByTutor = [];
      this.filteredMovesByEgg = [];
      this.filteredMovesByTrain = [];
    }
  }

  levelUpChangeGame(event: MatTabChangeEvent | { index: number; value: any }): void {
    const index = (event as any).index !== undefined ? (event as any).index : (event as MatTabChangeEvent).index;
    const selectedGroup = this.versionGroups[index];
    this.levelUpSelectedVersionGroup = selectedGroup;
    this.selectedTabIndex = index;
    this.filterMovesByLevel();
  }

  buildLevelUpTabs(): void {
    this.levelUpTabs = this.versionGroups.map(group => ({
      label: this.getGameName(group),
      value: group
    }));
  }

  machineChangeGame(event: MatTabChangeEvent | { index: number; value: any }): void {
    const index = (event as any).index !== undefined ? (event as any).index : (event as MatTabChangeEvent).index;
    const selectedGroup = this.versionGroups[index];
    this.machineSelectedVersionGroup = selectedGroup;
    this.selectedTabIndexMT = index;
    this.filterMovesByMachine();
  }

  tutorChangeGame(event: MatTabChangeEvent | { index: number; value: any }): void {
    const index = (event as any).index !== undefined ? (event as any).index : (event as MatTabChangeEvent).index;
    const selectedGroup = this.versionGroups[index];
    this.tutorSelectedVersionGroup = selectedGroup;
    this.selectedTabIndexTutor = index;
    this.filterMovesByTutor();
  }

  eggChangeGame(event: MatTabChangeEvent | { index: number; value: any }): void {
    const index = (event as any).index !== undefined ? (event as any).index : (event as MatTabChangeEvent).index;
    const selectedGroup = this.versionGroups[index];
    this.eggSelectedVersionGroup = selectedGroup;
    this.selectedTabIndexTutorEgg = index;
    this.filterMovesByEgg();
  }

  trainChangeGame(event: MatTabChangeEvent | { index: number; value: any }): void {
    const index = (event as any).index !== undefined ? (event as any).index : (event as MatTabChangeEvent).index;
    this.trainSelectedVersionGroup = this.trainVersionGroups[index];
    this.selectedTabIndexTrain = index;
    this.filterMovesByTrain();
  }

  extractVersionGroups(): void {
    const desiredOrder = [
      "champions",
      "legends-za",
      "scarlet-violet",
      "legends-arceus",
      "brilliant-diamond-shining-pearl",
      "sword-shield",
      "lets-go-pikachu-lets-go-eevee",
      "ultra-sun-ultra-moon",
      "sun-moon",
      "omega-ruby-alpha-sapphire",
      "x-y",
      "black-2-white-2",
      "black-white",
      "heartgold-soulsilver",
      "platinum",
      "diamond-pearl",
      "emerald",
      "firered-leafgreen",
      "ruby-sapphire",
      "crystal",
      "gold-silver",
      "yellow",
      "red-blue",
    ];

    const versionGroupsSet = new Set<string>();
    const trainVersionGroupsSet = new Set<string>();

    this.movesWithTypes.forEach(moveWithTypes => {
      moveWithTypes.move.version_group_details.forEach(detail => {
        // 'train' moves get their own section, so their games stay out of the other tabs.
        if (detail.move_learn_method.name === 'train') {
          trainVersionGroupsSet.add(detail.version_group.name);
        } else {
          versionGroupsSet.add(detail.version_group.name);
        }
      });
    });

    this.versionGroups = desiredOrder.filter(version => versionGroupsSet.has(version));
    this.trainVersionGroups = desiredOrder.filter(version => trainVersionGroupsSet.has(version));
    this.buildLevelUpTabs();

    this.trainSelectedVersionGroup = this.trainVersionGroups[0] ?? '';
    this.selectedTabIndexTrain = 0;

    // Without Scarlet and Violet, the most recent game goes first. The active tab and the moves
    // below it must belong to the same game.
    const defaultIndex = Math.max(this.versionGroups.indexOf('scarlet-violet'), 0);
    const defaultVersion = this.versionGroups[defaultIndex] ?? '';

    this.selectedTabIndex = defaultIndex;
    this.selectedTabIndexMT = defaultIndex;
    this.selectedTabIndexTutor = defaultIndex;
    this.selectedTabIndexTutorEgg = defaultIndex;
    this.machineSelectedVersionGroup = defaultVersion;
    this.levelUpSelectedVersionGroup = defaultVersion;
    this.tutorSelectedVersionGroup = defaultVersion;
    this.eggSelectedVersionGroup = defaultVersion;

    this.filterMovesByLevel();
    this.filterMovesByMachine();
    this.filterMovesByTutor();
    this.filterMovesByEgg();
    this.filterMovesByTrain();
  }

  filterMovesByLevel(): void {
    const filteredMoves = this.movesWithTypes
      .map(moveWithTypes => ({
        ...moveWithTypes,
        move: {
          ...moveWithTypes.move,
          version_group_details: moveWithTypes.move.version_group_details.filter(detail =>
            detail.move_learn_method.name === 'level-up' &&
            detail.version_group.name === this.levelUpSelectedVersionGroup
          )
        }
      }))
      .filter(moveWithTypes => moveWithTypes.move.version_group_details.length > 0);

    filteredMoves.forEach(moveWithTypes => {
      moveWithTypes.move.version_group_details.sort((a, b) => a.level_learned_at - b.level_learned_at);
    });

    filteredMoves.sort((move1, move2) => {
      const minLevel1 = move1.move.version_group_details[0].level_learned_at;
      const minLevel2 = move2.move.version_group_details[0].level_learned_at;
      return minLevel1 - minLevel2;
    });

    this.filteredMoves = filteredMoves;
  }

  filterMovesByMachine(): void {
    const cacheKey = `${this.language}|${this.machineSelectedVersionGroup}`;
    const cached = this.machineMovesCache.get(cacheKey);
    if (cached) {
      this.filteredMovesByMachine = cached;
      return;
    }

    const machineMoves = this.movesWithTypes
      // A move can have a machine in a game where this Pokémon does not learn it that way.
      .filter(moveWithTypes => moveWithTypes.move.version_group_details.some(detail =>
        detail.move_learn_method.name === 'machine' &&
        detail.version_group.name === this.machineSelectedVersionGroup
      ))
      .map(moveWithTypes => {
        const machineDetails: ExtendedMachineDetail[] = moveWithTypes.move.detailMove.machines.filter((machine) =>
          machine.version_group.name === this.machineSelectedVersionGroup
        ).map((machine): ExtendedMachineDetail => ({
          ...machine,
          move_learn_method: { name: 'machine', url: '' },
          version_group: { name: this.machineSelectedVersionGroup, url: '' },
          machine: { url: machine.machine.url },
          level_learned_at: 0
        }));

        if (machineDetails.length > 0) {
          const matchingMachineDetail = machineDetails[0];
          return {
            ...moveWithTypes,
            machineDetail: matchingMachineDetail
          };
        }

        return null;
      })
      .filter(moveWithDetails => moveWithDetails !== null) as FilteredByMachine[];

    // forkJoin never emits for an empty list: Legends: Arceus has no machines.
    if (machineMoves.length === 0) {
      this.filteredMovesByMachine = [];
      return;
    }

    const machineDetailObservables = machineMoves.map(move =>
      this.pokeApiService.getMachineMoveByUrl(move.machineDetail.machine.url).pipe(
        catchError(() => {
          return of(null);
        })
      )
    );

    forkJoin(machineDetailObservables)
      .pipe(takeUntil(this.unsubscribe$))
      .subscribe({
        next: (machineDetails) => {
          const resolved = machineMoves.map((move, index) => {
            if (machineDetails[index]) {
              move.machineDetail.moveDetails = machineDetails[index];
          }
          return move;
        });
        this.machineMovesCache.set(cacheKey, resolved);
        this.filteredMovesByMachine = resolved;
        this.cdr.markForCheck();
      },
      error: (error) => {
        const errorMessage = this.language === 'es' ? 'Error al cargar los movimientos' : 'Error loading moves';
        this.errorMessageService.showError(errorMessage, error.message);
      }
    });
  }

  filterMovesByTutor(): void {
    const tutorMoves = this.movesWithTypes
      .map(moveWithTypes => {
        const tutorDetails = moveWithTypes.move.version_group_details.filter(detail =>
          detail.move_learn_method.name === 'tutor' &&
          detail.version_group.name === this.tutorSelectedVersionGroup
        );

        if (tutorDetails) {
          return {
            ...moveWithTypes,
            move: {
              ...moveWithTypes.move,
              version_group_details: tutorDetails
            }
          };
        }

        return null;
      })
      .filter(moveWithDetails => moveWithDetails !== null);

    this.filteredMovesByTutor = tutorMoves as FilteredByTutor[];
  }

  filterMovesByEgg(): void {
    const filteredMoves = this.movesWithTypes
      .map(moveWithTypes => {
        const eggDetails = moveWithTypes.move.version_group_details.filter(detail =>
          detail.move_learn_method.name === 'egg' &&
          detail.version_group.name === this.eggSelectedVersionGroup
        );

        if (eggDetails.length > 0) {
          return {
            ...moveWithTypes,
            move: {
              ...moveWithTypes.move,
              version_group_details: eggDetails
            }
          };
        }

        return null;
      })
      .filter(moveWithDetails => moveWithDetails !== null);

    this.filteredMovesByEgg = filteredMoves as FilteredByEgg[];
  }

  filterMovesByTrain(): void {
    const trainMoves = this.movesWithTypes
      .map(moveWithTypes => {
        const trainDetails = moveWithTypes.move.version_group_details.filter(detail =>
          detail.move_learn_method.name === 'train' &&
          detail.version_group.name === this.trainSelectedVersionGroup
        );

        if (trainDetails.length > 0) {
          return {
            ...moveWithTypes,
            move: {
              ...moveWithTypes.move,
              version_group_details: trainDetails
            },
            trainDetail: trainDetails[0]
          };
        }

        return null;
      })
      .filter(moveWithDetails => moveWithDetails !== null);

    // Group moves of the same type together, then sort alphabetically within each type.
    trainMoves.sort((move1, move2) =>
      this.getTypeOrderIndex(move1.move.detailMove?.type?.name) - this.getTypeOrderIndex(move2.move.detailMove?.type?.name) ||
      move1.moveName.localeCompare(move2.moveName)
    );

    this.filteredMovesByTrain = trainMoves as FilteredByTrain[];
  }

  /** Position of a PokéAPI type slug in the in-game type order; unknown types go last. */
  private getTypeOrderIndex(typeSlug: string | undefined): number {
    const index = TYPE_ORDER.findIndex(type => type.toLowerCase() === typeSlug);
    return index === -1 ? TYPE_ORDER.length : index;
  }

  trackByMove(_index: number, pokeMove: FilteredMove): string {
    return pokeMove.move.move.name;
  }

  trackByType(_index: number, type: TypeDetail): string {
    return type.typeName;
  }

  getGameName(gameName: string): string {
    return this.helperService.getGameName(gameName, this.language);
  }

  getGameIconGame(gameName: string): string[] {
    return this.helperService.getGameIconGame(gameName);
  }

  getColorClassByLanguageAndType(typeName: string, language: string): string {
    return this.helperService.getTypeColorClass(typeName, language);
  }

  getGameVersionColor(gameVersion: string): string {
    return this.helperService.getGameVersionColor(gameVersion);
  }

  getPokemonColor() {
    if (this.pokemonSpecie && this.pokemonSpecie.color) {
      this.backgroundColor = this.helperService.getPokemonColor(this.pokemonSpecie.color.name);
    } else {
      this.backgroundColor = '';
    }
  }

  getLevelLearnedAt(pokeMove): number {
    const detail = pokeMove.move.version_group_details.find(
      detail => detail.version_group.name === this.levelUpSelectedVersionGroup
    );
    return detail ? detail.level_learned_at : 0;
  }

  getVersionGroupName(pokeMove): string {
    const detail = pokeMove.move.version_group_details.find(
      detail => detail.version_group.name === this.levelUpSelectedVersionGroup
    );
    return detail ? detail.version_group.name : '';
  }

  getTypeName(pokeMove): string {
    return pokeMove.types[0]?.typeName || '';
  }

  // Wrappers passed to the child table component
  getGameNameWrapper = (gameName: string): string => {
    return this.getGameName(gameName);
  }

  getGameIconGameWrapper = (gameName: string): string[] => {
    return this.getGameIconGame(gameName);
  }

  getGameVersionColorWrapper = (gameVersion: string): string => {
    return this.getGameVersionColor(gameVersion);
  }

  getTypeNameWrapper = (pokeMove: any): string => {
    return this.getTypeName(pokeMove);
  }

  // Child component filter toggles
  toggleFiltersMachine(): void {
    this.toggleFilters('mt');
  }

  toggleFiltersTutor(): void {
    this.toggleFilters('tutor');
  }

  toggleFiltersEgg(): void {
    this.toggleFilters('egg');
  }

  toggleFiltersTrain(): void {
    this.toggleFilters('train');
  }

}
