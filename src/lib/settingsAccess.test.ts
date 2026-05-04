import { describe, expect, it } from 'vitest';
import { canManageHeadOfficeSettings, getVisibleSettingsTabs } from './settingsAccess';

describe('settingsAccess', () => {
  it('Manager 不應看到總部級設定分頁', () => {
    const tabs = getVisibleSettingsTabs('Manager');
    expect(tabs).not.toContain('billing');
    expect(tabs).not.toContain('tax');
    expect(canManageHeadOfficeSettings('Manager')).toBe(false);
  });

  it('Admin 應可看到全部設定分頁', () => {
    const tabs = getVisibleSettingsTabs('Admin');
    expect(tabs).toContain('billing');
    expect(tabs).toContain('tax');
    expect(tabs).toContain('shop');
    expect(canManageHeadOfficeSettings('Admin')).toBe(true);
  });

  it('Owner 應可看到 billing，但 Manager 不可看到', () => {
    expect(getVisibleSettingsTabs('Owner')).toContain('billing');
    expect(getVisibleSettingsTabs('Manager')).not.toContain('billing');
  });
});
