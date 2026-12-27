import { describe, expect, it } from 'vitest';
import { reorder, sortByOrder, type Ordered } from './order';

const ids = (items: Ordered[]) => items.map((i) => i.id).join('');
const apply = (items: Ordered[], visible: string) => {
  const changed = reorder(items, [...visible]);
  return sortByOrder(items.map((i) => (i.id in changed ? { ...i, order: changed[i.id] } : i)));
};
const list = (s: string): Ordered[] => [...s].map((id) => ({ id }));

describe('order', () => {
  it('keeps the original sequence until something is moved', () => {
    expect(ids(sortByOrder(list('abc')))).toBe('abc');
  });
  it('puts new items after the ordered ones', () => {
    expect(ids(sortByOrder([{ id: 'new' }, { id: 'b', order: 1 }, { id: 'a', order: 0 }]))).toBe('abnew');
  });
  it('moves an item', () => {
    expect(ids(apply(list('abcd'), 'dabc'))).toBe('dabc');
  });
  it('leaves hidden items in place', () => {
    expect(ids(apply(list('aXbYc'), 'cab'))).toBe('cXaYb');
  });
  it('returns only positions that changed', () => {
    const items = [{ id: 'a', order: 0 }, { id: 'b', order: 1 }, { id: 'c', order: 2 }];
    expect(reorder(items, ['a', 'c', 'b'])).toEqual({ c: 1, b: 2 });
    expect(reorder(items, ['a', 'b', 'c'])).toEqual({});
  });
});
