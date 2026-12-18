import { describe, expect, it } from 'vitest';
import {
  applyVehicleCollisionDamage,
  createInitialSurvival,
  createInitialWeapons,
  eatFood,
  fireWeapon,
  stepSurvival,
} from '../../../src/simulation/sandboxSystems';

describe('Sandbox Systems (Survival, Vehicle Damage, Weapons)', () => {
  it('drains oxygen while swimming, causes drowning at 0 oxygen, and restores on eatFood', () => {
    let s = createInitialSurvival();
    for (let i = 0; i < 10; i += 1) {
      s = stepSurvival(s, 1.0, { isSwimming: true, isSprinting: true });
    }
    expect(s.oxygen).toBe(0);
    expect(s.health).toBeLessThan(100);

    const fed = eatFood(s, 40, 25);
    expect(fed.health).toBeGreaterThan(s.health);
  });

  it('damages and explodes vehicles on heavy impacts', () => {
    let v = { health: 100, exploded: false };
    for (let i = 0; i < 5; i += 1) {
      v = applyVehicleCollisionDamage(v, 0.9);
    }
    expect(v.health).toBe(0);
    expect(v.exploded).toBe(true);
  });

  it('fires weapons, consumes ammo, and enforces cooldown', () => {
    const w = createInitialWeapons();
    const shot1 = fireWeapon(w);
    expect(shot1.fired).toBe(true);
    expect(shot1.damage).toBe(35);
    expect(shot1.next.ammo.revolver_38).toBe(23);

    const shot2 = fireWeapon(shot1.next);
    expect(shot2.fired).toBe(false);
  });
});
