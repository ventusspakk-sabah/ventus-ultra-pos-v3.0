import { describe, expect, it } from 'vitest';
import { buildShiftConsole } from './shiftConsole';

describe('shiftConsole', () => {
  it('builds shift control metrics and blockers', () => {
    const result = buildShiftConsole({
      currentShift: {
        initialCash: 200,
        cashSales: 150,
        totalSales: 240,
        actualCash: 330
      },
      orderHistory: [
        { id: 'O1', status: 'completed' },
        { id: 'O2', status: 'in_progress' },
        { id: 'O3', status: 'pending_room' }
      ]
    } as any);

    expect(result.expectedCash).toBe(350);
    expect(result.actualCash).toBe(330);
    expect(result.cashDiff).toBe(-20);
    expect(result.blockers).toHaveLength(3);
  });
});
