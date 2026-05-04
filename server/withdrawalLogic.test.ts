import { describe, expect, it } from 'vitest';

import { isOverdraw } from './withdrawalLogic';

describe('isOverdraw', () => {
  it('當提款金額大於餘額時應視為超額', () => {
    expect(isOverdraw(100, 101)).toBe(true);
  });

  it('當提款金額小於等於餘額時不算超額', () => {
    expect(isOverdraw(100, 100)).toBe(false);
    expect(isOverdraw(100, 99)).toBe(false);
  });
});

