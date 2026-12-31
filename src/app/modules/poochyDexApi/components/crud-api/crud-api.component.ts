import { Component, OnInit, DestroyRef, inject, ChangeDetectionStrategy } from '@angular/core';
import { PoochyDexApiService } from '../../services/poochy-dex-api.service';
import { PokemonType } from '../../../../../../entities/common/display/pokemon-type';
import { LanguageService } from 'app/modules/shared/services/language.service';
import { HelperService } from 'app/modules/shared/services/helper.service';
import { CreatePokemonRequest, Pokemon } from '../../../../../../entities/poochydex-api/pokemon.type';
import { Router } from '@angular/router';
import { AuthService } from 'app/modules/auth/services/auth.service';
import { detailFadeInAnimations } from 'app/modules/shared/animations/detail-fade-in.animation';
import { RoleName } from '../../../../../../entities/common/enum';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
    selector: 'app-crud-api',
    templateUrl: './crud-api.component.html',
    styleUrls: ['./crud-api.component.scss'],
    animations: detailFadeInAnimations,
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class CrudApiComponent implements OnInit {
  private poochyDexApiService = inject(PoochyDexApiService);
  private languageService = inject(LanguageService);
  helperService = inject(HelperService);
  private router = inject(Router);
  private authService = inject(AuthService);

  private destroyRef = inject(DestroyRef);

  pokemonList: Pokemon[] = [];
  loading = false;
  errorMessage = '';

  pokemonTypes: string[] = Object.values(PokemonType);
  language: string = 'es';

  // Simple create/edit form state
  isEditMode = false;
  editingPokemonId: number | null = null;
  showModal = false;

  // false = base species, true = alternate forms
  isFormMode = false;

  formData: CreatePokemonRequest = {
    number: 0,
    name: '',
    type: '',
    type2: '',
    generationId: 1,
    sprites: {
      homeUrl: '',
      homeShinyUrl: '',
      iconUrl: '',
      sugimoriArt: '',
      globalLinkArt: '',
      globalLinkArt2: ''
    }
  };

  constructor() {
    const userData = this.authService.getSessionData();
    if(!userData || userData.role !== RoleName.ADMIN) {
      this.router.navigate(['/']);
    }
  }

  ngOnInit(): void {
    this.languageService.currentLanguage$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(lang => {
      this.language = lang || 'es';
    });
    this.loadPokemon();
  }

  getTypeLabel(typeName: string): string {
    return this.helperService.getGameIconNameForLanguage(typeName, this.language);
  }

  loadPokemon(): void {
    this.loading = true;
    this.errorMessage = '';

    const obs = this.isFormMode
      ? this.poochyDexApiService.getAllPokemonForms()
      : this.poochyDexApiService.getAllPokemon();

    obs.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (resp) => {
        const data = Array.isArray(resp.data) ? resp.data : [];
        this.pokemonList = data.sort((a, b) => a.number - b.number);
        this.loading = false;
      },
      error: (err) => {
        console.error(err);
        this.errorMessage = this.isFormMode
          ? (this.language === 'es' ? 'Error cargando las formas de Pokémon' : 'Error loading Pokémon forms')
          : (this.language === 'es' ? 'Error cargando los Pokémon' : 'Error loading Pokémon');
        this.loading = false;
      }
    });
  }

  resetForm(): void {
    this.isEditMode = false;
    this.editingPokemonId = null;
    this.formData = {
      number: 0,
      name: '',
      type: '',
      type2: '',
      generationId: 1,
      sprites: {
        homeUrl: '',
        homeShinyUrl: '',
        iconUrl: '',
        sugimoriArt: '',
        globalLinkArt: '',
        globalLinkArt2: ''
      }
    };
  }

  startCreate(): void {
    this.resetForm();
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
    this.resetForm();
  }

  startEdit(pokemon: Pokemon): void {
    this.isEditMode = true;
    this.editingPokemonId = pokemon.id ?? null;
    this.formData = {
      number: pokemon.number,
      name: pokemon.name,
      type: pokemon.type,
      type2: pokemon.type2,
      generationId: pokemon.generationId,
      sprites: {
        homeUrl: pokemon.sprites.homeUrl,
        homeShinyUrl: pokemon.sprites.homeShinyUrl,
        iconUrl: pokemon.sprites.iconUrl,
        sugimoriArt: pokemon.sprites.sugimoriArt,
        globalLinkArt: pokemon.sprites.globalLinkArt,
        globalLinkArt2: pokemon.sprites.globalLinkArt2
      }
    };
    this.showModal = true;
  }

  savePokemon(): void {
    if (!this.formData.number || !this.formData.name || !this.formData.type || !this.formData.generationId || !this.formData.sprites.homeUrl || !this.formData.sprites.iconUrl) {
      this.errorMessage = this.language === 'es'
        ? 'Número, nombre, tipo, generación, homeUrl e iconUrl son obligatorios'
        : 'Number, name, type, generation, homeUrl and iconUrl are required';
      return;
    }

    this.errorMessage = '';
    this.loading = true;

    const isEdit = this.isEditMode && this.editingPokemonId != null;

    const request$ = (() => {
      if (isEdit) {
        return this.isFormMode
          ? this.poochyDexApiService.updatePokemonForm(this.editingPokemonId!, this.formData)
          : this.poochyDexApiService.updatePokemon(this.editingPokemonId!, this.formData);
      } else {
        return this.isFormMode
          ? this.poochyDexApiService.createPokemonForm(this.formData)
          : this.poochyDexApiService.createPokemon(this.formData);
      }
    })();

    request$.subscribe({
      next: () => {
        this.loading = false;
        this.showModal = false;
        this.resetForm();
        this.loadPokemon();
      },
      error: (err) => {
        console.error(err);
        this.errorMessage = isEdit
          ? (this.isFormMode
              ? (this.language === 'es' ? 'Error actualizando la forma de Pokémon' : 'Error updating Pokémon form')
              : (this.language === 'es' ? 'Error actualizando el Pokémon' : 'Error updating Pokémon'))
          : (this.isFormMode
              ? (this.language === 'es' ? 'Error creando la forma de Pokémon' : 'Error creating Pokémon form')
              : (this.language === 'es' ? 'Error creando el Pokémon' : 'Error creating Pokémon'));
        this.loading = false;
      }
    });
  }

  deletePokemon(pokemon: Pokemon): void {
    if (!pokemon.id) {
      return;
    }
    const confirmed = window.confirm(
      this.language === 'es' ? `¿Eliminar a ${pokemon.name}?` : `Delete ${pokemon.name}?`
    );
    if (!confirmed) {
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    const request$ = this.isFormMode
      ? this.poochyDexApiService.deletePokemonForm(pokemon.id)
      : this.poochyDexApiService.deletePokemon(pokemon.id);

    request$.subscribe({
      next: () => {
        this.loading = false;
        this.loadPokemon();
      },
      error: (err) => {
        console.error(err);
        this.errorMessage = this.isFormMode
          ? (this.language === 'es' ? 'Error eliminando la forma de Pokémon' : 'Error deleting Pokémon form')
          : (this.language === 'es' ? 'Error eliminando el Pokémon' : 'Error deleting Pokémon');
        this.loading = false;
      }
    });
  }
}

