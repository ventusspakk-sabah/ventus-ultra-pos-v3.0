import { describe, expect, it } from 'vitest';
import {
  buildDefaultCommercialAdmin,
  buildDefaultCommercialSubscription,
  getStartupView,
  isDefaultCommercialPin
} from './commercialEntry';

describe('commercialEntry', () => {
  it('routes to setup when app is not initialized', () => {
    expect(
      getStartupView({
        setupCompleted: false,
        currentUser: null
      })
    ).toBe('SETUP');
  });

  it('routes to login when setup is complete but user is missing', () => {
    expect(
      getStartupView({
        setupCompleted: true,
        currentUser: null
      })
    ).toBe('LOGIN');
  });

  it('routes to directory when setup is complete and user exists', () => {
    expect(
      getStartupView({
        setupCompleted: true,
        currentUser: { id: 'DEFAULT-ADMIN' }
      })
    ).toBe('DIRECTORY');
  });

  it('recognizes 2166 as the default commercial pin', () => {
    expect(isDefaultCommercialPin('2166')).toBe(true);
    expect(isDefaultCommercialPin('0000')).toBe(false);
  });

  it('builds the default commercial admin as Admin', () => {
    const user = buildDefaultCommercialAdmin('Ventus Admin');
    expect(user.role).toBe('Admin');
    expect(user.isManager).toBe(true);
    expect(user.pin).toBe('2166');
    expect(user.name).toBe('Ventus Admin');
  });

  it('falls back to default admin name when setup name is empty', () => {
    expect(buildDefaultCommercialAdmin('').name).toBe('Ventus Admin');
  });

  it('builds the default commercial subscription as PRO', () => {
    const subscription = buildDefaultCommercialSubscription();
    expect(subscription.plan_code).toBe('PRO');
    expect(subscription.tax_addon_enabled).toBe(0);
  });
});
