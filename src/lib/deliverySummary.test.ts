import { describe, expect, it } from 'vitest';
import { getDeliveryMaturityLabel, getDeliveryReadinessLabel } from './deliverySummary';

describe('deliverySummary', () => {
  it('returns stable delivery labels', () => {
    expect(getDeliveryReadinessLabel('ready')).toBe('可交付');
    expect(getDeliveryReadinessLabel('polish')).toBe('收尾中');
    expect(getDeliveryMaturityLabel(99)).toBe('接近正式交付');
  });

  it('keeps final delivery labels stable for handoff copy', () => {
    expect(getDeliveryReadinessLabel('ready')).toContain('交付');
    expect(getDeliveryMaturityLabel(98)).toBe('持續完善中');
  });
});
