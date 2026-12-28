import { EvolutionDetail } from '../../../../../entities/evolution-chain.entity';
import { describeEvolution } from './evolution.utils';

describe('describeEvolution', () => {
  const named = (name: string) => ({ name, url: '' });
  const way = (trigger: string, conditions: Partial<EvolutionDetail> = {}): EvolutionDetail =>
    ({ is_default: true, trigger: named(trigger), time_of_day: '', ...conditions }) as EvolutionDetail;

  it('says the level and the item that is used', () => {
    expect(describeEvolution([way('level-up', { min_level: 25 })], 'es')).toBe('Nivel 25');
    expect(describeEvolution([way('use-item', { item: named('water-stone') })], 'en')).toBe('Water Stone');
  });

  it('says the item held in a trade', () => {
    const politoed = [way('trade', { held_item: named('kings-rock') })];
    expect(describeEvolution(politoed, 'es')).toBe('Intercambio llevando Roca del Rey');
    expect(describeEvolution(politoed, 'en')).toBe('Trade holding King’s Rock');
  });

  it('prefers the way of the common form over the regional one', () => {
    const persian = [
      way('level-up', { min_level: 28 }),
      way('level-up', { min_happiness: 160, required_pokemon_form: named('meowth-alola') })
    ];
    expect(describeEvolution(persian, 'es')).toBe('Nivel 28');
  });

  it('names the regional form when it is the only one that evolves', () => {
    const perrserker = [way('level-up', { min_level: 28, required_pokemon_form: named('meowth-galar') })];
    expect(describeEvolution(perrserker, 'es')).toBe('Nivel 28, forma de Galar');
  });

  it('ignores the ways of old games', () => {
    const ways = [way('level-up', { is_default: false }), way('use-item', { item: named('leaf-stone') })];
    expect(describeEvolution(ways, 'es')).toBe('Piedra Hoja');
  });

  it('only keeps what all the ways share', () => {
    const ways = [way('level-up', { min_level: 20, gender: 1 }), way('level-up', { min_level: 20, gender: 2 })];
    expect(describeEvolution(ways, 'es')).toBe('Nivel 20');
  });

  it('is empty when there is nothing to say', () => {
    expect(describeEvolution([], 'es')).toBe('');
  });
});
