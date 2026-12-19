import { describe, expect, it } from 'vitest';
import { buildCostaZone, buildHermosilloZone } from '../../../src/world/districts/hermosilloZone';

describe('Hermosillo and Costa zones', () => {
  it('builds the Hermosillo urban grid, plaza, station and trees', () => {
    const zone = buildHermosilloZone();
    expect(zone.name).toBe('hermosillo_zone');
    expect(zone.getObjectByName('hermosillo_blocks')?.children.length).toBeGreaterThan(50);
    expect(zone.getObjectByName('plaza_zaragoza')).toBeDefined();
    expect(zone.getObjectByName('estacion_central_hermosillo')).toBeDefined();
    expect(zone.getObjectByName('hermosillo_trees')?.children.length).toBeGreaterThan(20);
  });

  it('builds the Costa cotton fields, barns, Calle 12 station and trees', () => {
    const zone = buildCostaZone();
    expect(zone.name).toBe('costa_agricola_zone');
    expect(zone.getObjectByName('cotton_fields')?.children.length).toBeGreaterThan(50);
    expect(zone.getObjectByName('costa_barns')).toBeDefined();
    expect(zone.getObjectByName('costa_worker_houses')?.children.length).toBeGreaterThan(8);
    expect(zone.getObjectByName('estacion_calle_12')).toBeDefined();
    expect(zone.getObjectByName('costa_trees')?.children.length).toBeGreaterThan(3);
  });

  it('is deterministic', () => {
    const a = buildHermosilloZone();
    const b = buildHermosilloZone();
    expect(a.getObjectByName('hermosillo_blocks')?.children.length).toBe(
      b.getObjectByName('hermosillo_blocks')?.children.length,
    );
    expect(a.getObjectByName('hermosillo_trees')?.children.length).toBe(
      b.getObjectByName('hermosillo_trees')?.children.length,
    );
  });
});
