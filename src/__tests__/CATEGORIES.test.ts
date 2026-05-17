import { CATEGORIES, WISHLIST_COLORS, WISHLIST_ICONS } from '@/constants/CATEGORIES';

describe('CATEGORIES', () => {
  it('has an "other" catch-all as the last entry', () => {
    expect(CATEGORIES[CATEGORIES.length - 1].id).toBe('other');
  });

  it('every category has a non-empty id, label, icon, and color', () => {
    for (const cat of CATEGORIES) {
      expect(cat.id).toBeTruthy();
      expect(cat.label).toBeTruthy();
      expect(cat.icon).toBeTruthy();
      expect(cat.color).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });

  it('has no duplicate ids', () => {
    const ids = CATEGORIES.map(c => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('WISHLIST_COLORS', () => {
  it('contains at least one color', () => {
    expect(WISHLIST_COLORS.length).toBeGreaterThan(0);
  });

  it('all values are valid hex colors', () => {
    for (const color of WISHLIST_COLORS) {
      expect(color).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });
});

describe('WISHLIST_ICONS', () => {
  it('contains at least one icon', () => {
    expect(WISHLIST_ICONS.length).toBeGreaterThan(0);
  });
});
