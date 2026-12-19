import { describe, expect, it } from 'vitest';
import { EconomyRuntime } from '../../../src/economy/runtime';
import type { BusinessDef } from '../../../src/types/economy';

const DEFS: readonly BusinessDef[] = [
  { id: 'abarrotes_kino', kind: 'abarrotes', name: 'Abarrotes Ortega', costPesos: 200, incomePerMinute: 60, minYear: 1958 },
  { id: 'casino_hillo', kind: 'casino', name: 'Casino Hillo', costPesos: 500, incomePerMinute: 300, minYear: 1990 },
];

describe('EconomyRuntime (pure)', () => {
  it('enforces era-gating, cash balance, passive income, and collection', () => {
    const eco = new EconomyRuntime(DEFS, 300);
    expect(eco.buyBusiness('casino_hillo', 1958)).toBe(false);
    expect(eco.buyBusiness('abarrotes_kino', 1958)).toBe(true);
    expect(eco.getSnapshot().cashPesos).toBe(100);

    eco.tick(30); // 30s at 60/min = 30 pesos
    expect(eco.collectIncome('abarrotes_kino')).toBe(30);
    expect(eco.getSnapshot().cashPesos).toBe(130);
  });
});
