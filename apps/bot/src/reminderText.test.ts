import { describe, expect, it } from 'vitest';
import { reminderText, treeLabel } from './reminderText';

describe('reminder text', () => {
  it('names a specific tree', () => {
    expect(reminderText([{ species: 'sakura', name: 'Айя' }])).toMatch(/^🌸 Сакура Айя хочет пить!/);
  });
  it('does not repeat species title', () => {
    expect(treeLabel({ species: 'oak', name: 'дуб' })).toBe('🌳 Дуб');
  });
  it('lists several trees in one message', () => {
    const text = reminderText([{ species: 'apple', name: 'Ян' }, { species: 'spruce', name: 'Ёлка' }]);
    expect(text).toContain('🍎 Яблоня Ян\n🌲 Ель Ёлка');
  });
});
