import type { BusinessDef, BusinessState, EconomySnapshot } from '../types/economy';

export class EconomyRuntime {
  private cashPesos: number;
  private readonly defs: readonly BusinessDef[];
  private readonly states: Map<string, BusinessState>;

  public constructor(defs: readonly BusinessDef[], initialCashPesos = 0) {
    this.defs = defs;
    this.cashPesos = initialCashPesos;
    this.states = new Map(
      defs.map((d) => [d.id, { id: d.id, owned: false, pendingPesos: 0 }]),
    );
  }

  public buyBusiness(id: string, currentYear: number): boolean {
    const def = this.defs.find((d) => d.id === id);
    const state = this.states.get(id);
    if (!def || !state || state.owned) return false;
    if (currentYear < def.minYear) return false;
    if (this.cashPesos < def.costPesos) return false;

    this.cashPesos -= def.costPesos;
    this.states.set(id, { ...state, owned: true });
    return true;
  }

  public tick(dtSeconds: number): void {
    if (dtSeconds <= 0) return;
    for (const def of this.defs) {
      const state = this.states.get(def.id);
      if (!state || !state.owned) continue;
      const earned = (def.incomePerMinute / 60) * dtSeconds;
      this.states.set(def.id, { ...state, pendingPesos: state.pendingPesos + earned });
    }
  }

  public collectIncome(id: string): number {
    const state = this.states.get(id);
    if (!state || !state.owned) return 0;
    const payout = Math.floor(state.pendingPesos);
    if (payout <= 0) return 0;
    this.cashPesos += payout;
    this.states.set(id, { ...state, pendingPesos: state.pendingPesos - payout });
    return payout;
  }

  public setCash(amountPesos: number): void {
    this.cashPesos = Number.isFinite(amountPesos) ? Math.max(0, Math.floor(amountPesos)) : 0;
  }

  /** Re-marks previously purchased businesses as owned without charging again (save restore). */
  public restoreOwned(ids: readonly string[]): void {
    for (const id of ids) {
      const state = this.states.get(id);
      if (state) this.states.set(id, { ...state, owned: true });
    }
  }

  public getOwnedIds(): string[] {
    return [...this.states.values()].filter((s) => s.owned).map((s) => s.id);
  }

  public getBusinessDefs(): readonly BusinessDef[] {
    return this.defs;
  }

  public getSnapshot(): EconomySnapshot {
    return {
      cashPesos: this.cashPesos,
      businesses: [...this.states.values()],
    };
  }
}
