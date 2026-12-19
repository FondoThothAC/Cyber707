import { describe, expect, it } from 'vitest';
import { buildKinoDistricts, KINO_DISTRICTS } from '../../../src/world/districts/kinoDistricts';

describe('kinoDistricts (3D blockout)', () => {
  it('builds a THREE.Group with all 4 Kino/Hillo districts', () => {
    const group = buildKinoDistricts();
    expect(group.children).toHaveLength(KINO_DISTRICTS.length);
    expect(group.children.map((c) => c.name)).toEqual([
      'district_kino_viejo',
      'district_muelle',
      'district_corredor',
      'district_hillo_mina',
    ]);
  }, 20_000);

  it('adds 1958 period props to the waterfront', () => {
    const group = buildKinoDistricts();
    const props = group.getObjectByName('kino_period_props');
    expect(props).toBeDefined();
    expect(props?.getObjectByName('pangas')?.children).toHaveLength(3);
    expect(props?.getObjectByName('crates')?.children).toHaveLength(6);
    expect(props?.getObjectByName('cardones')?.children.length).toBeGreaterThanOrEqual(10);
    expect(props?.getObjectByName('lamps')?.children.length).toBeGreaterThanOrEqual(6);
  }, 20_000);
});
