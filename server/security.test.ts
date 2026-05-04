import { describe, expect, it } from 'vitest';

import { isAdminPin } from './security';

describe('isAdminPin', () => {
  it('Manager/Owner/Admin pin 應通過', () => {
    expect(isAdminPin('8888')).toBe(true);
    expect(isAdminPin('7777')).toBe(true);
    expect(isAdminPin('2222')).toBe(true);
  });

  it('非管理 pin 應不通過', () => {
    expect(isAdminPin('1111')).toBe(false);
    expect(isAdminPin('0000')).toBe(false);
  });
});

