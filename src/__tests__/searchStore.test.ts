import { searchStore } from '@/services/searchStore';

describe('searchStore', () => {
  // Reset state between tests by consuming any leftover value
  afterEach(() => { searchStore.consume(); });

  it('returns null when nothing has been set', () => {
    expect(searchStore.consume()).toBeNull();
  });

  it('consume returns the set value', () => {
    searchStore.set('vinyl record');
    expect(searchStore.consume()).toBe('vinyl record');
  });

  it('consume clears the value after reading (one-shot)', () => {
    searchStore.set('retro game');
    searchStore.consume();
    expect(searchStore.consume()).toBeNull();
  });

  it('set overwrites a previous pending value', () => {
    searchStore.set('first');
    searchStore.set('second');
    expect(searchStore.consume()).toBe('second');
  });
});
