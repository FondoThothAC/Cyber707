import { describe, expect, it } from 'vitest';
import { MissionRunner } from '../../../src/missions/runner';
import type { MissionDef } from '../../../src/types/mission';

const SAMPLE_MISSION: MissionDef = {
  id: 's1_m01_muelle',
  season: 1,
  year: 1958,
  title: 'Carga en el Muelle',
  rewardPesos: 250,
  objectives: [
    { id: 'obj_1', type: 'goto', label: 'Ve al muelle', target: { x: 10, z: 0 }, radius: 5 },
    { id: 'obj_2', type: 'interact', label: 'Recoge la caja', target: { x: 10, z: 0 }, radius: 5 },
    { id: 'obj_3', type: 'escape', label: 'Escapa de la policía' },
  ],
};

describe('MissionRunner (pure)', () => {
  it('advances through goto -> interact -> escape and passes', () => {
    const runner = new MissionRunner();
    expect(runner.start(SAMPLE_MISSION).status).toBe('active');

    // Too far
    expect(runner.step({ dtSeconds: 1, playerPos: { x: 50, z: 0 } }).objectiveIndex).toBe(0);
    // Reaches goto
    expect(runner.step({ dtSeconds: 1, playerPos: { x: 11, z: 0 } }).objectiveIndex).toBe(1);
    // Interacts
    expect(runner.step({ dtSeconds: 1, playerPos: { x: 10, z: 0 }, interactPressed: true }).objectiveIndex).toBe(2);
    // Escapes
    const finalState = runner.step({ dtSeconds: 1, playerPos: { x: 0, z: 0 }, escapedPolice: true });
    expect(finalState.status).toBe('passed');
  });
});
