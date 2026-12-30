import { TestBed } from '@angular/core/testing';
import { TranslatePokemonNamePipe } from './translate-pokemon-name.pipe';
import { LanguageService } from '../services/language.service';

describe('TranslatePokemonNamePipe', () => {
  let pipe: TranslatePokemonNamePipe;
  let languageService: LanguageService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [LanguageService]
    });
    languageService = TestBed.inject(LanguageService);
    pipe = TestBed.runInInjectionContext(() => new TranslatePokemonNamePipe());
  });

  it('should translate a known form name to Spanish', () => {
    languageService.setCurrentLanguage('es');
    expect(pipe.transform('flutter-mane')).toBe('Melenaleteo');
  });

  it('should translate the forms of Zygarde to Spanish', () => {
    languageService.setCurrentLanguage('es');
    expect(pipe.transform('zygarde-50')).toBe('Zygarde 50%');
    expect(pipe.transform('zygarde-10-power-construct')).toBe('Zygarde 10% Agrupamiento');
    expect(pipe.transform('zygarde-complete')).toBe('Zygarde Completo');
  });

  it('should translate the forms of any species to Spanish', () => {
    languageService.setCurrentLanguage('es');
    expect(pipe.transform('rotom-wash')).toBe('Rotom Lavado');
    expect(pipe.transform('mr-mime-galar')).toBe('Mr Mime de Galar');
    expect(pipe.transform('charizard-mega-x')).toBe('Charizard Mega X');
    expect(pipe.transform('urshifu-rapid-strike-gmax')).toBe('Urshifu Estilo Fluido Gigamax');
  });

  it('should keep the hyphen that belongs to the name', () => {
    languageService.setCurrentLanguage('en');
    expect(pipe.transform('ho-oh')).toBe('Ho-Oh');
    expect(pipe.transform('mr-mime')).toBe('Mr Mime');
  });

  it('should return the original name in English', () => {
    languageService.setCurrentLanguage('en');
    expect(pipe.transform('flutter-mane')).toBe('Flutter Mane');
  });

  it('should return the original name when there is no Spanish translation', () => {
    languageService.setCurrentLanguage('es');
    expect(pipe.transform('pikachu')).toBe('Pikachu');
  });

  it('should react to language changes', () => {
    languageService.setCurrentLanguage('en');
    expect(pipe.transform('flutter-mane')).toBe('Flutter Mane');

    languageService.setCurrentLanguage('es');
    expect(pipe.transform('flutter-mane')).toBe('Melenaleteo');
  });
});
