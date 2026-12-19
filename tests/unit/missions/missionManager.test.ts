import { describe, expect, it } from 'vitest';
import { MissionManager } from '../../../src/missions/missionManager';

const manager = new MissionManager();

describe('MissionManager (Sol de Plomo JSON catalog)', () => {
  it('loads 53 missions: tutorial, 5 chapters of 10, intermediate and finale', () => {
    const stats = manager.getStats();
    expect(stats.total).toBe(53);
    expect(stats.perChapter).toEqual({
      tutorial: 1,
      chapter_1: 10,
      chapter_2: 10,
      intermediate: 1,
      chapter_3: 10,
      chapter_4: 10,
      chapter_5: 10,
      final: 1,
    });
    expect(stats.tutorialId).toBe('M01');
    expect(stats.intermediateId).toBe('M22');
    expect(stats.finalId).toBe('M53');
  });

  it('keeps the numbering contiguous and unique', () => {
    const numbers = manager.getAll().map((mission) => mission.number);
    expect(numbers).toEqual(Array.from({ length: 53 }, (_, i) => i + 1));
    expect(new Set(manager.getAll().map((mission) => mission.id)).size).toBe(53);
  });

  it('finds missions by id and chapter and walks to the next one', () => {
    expect(manager.getById('M01')?.title).toBe('El regreso');
    expect(manager.getByChapter('intermediate')[0]?.title).toBe('El Expreso del Desierto');
    expect(manager.getByChapter('final')[0]?.title).toBe('Sol de Plomo');
    expect(manager.getNext('M21')?.id).toBe('M22');
    expect(manager.getNext('M53')).toBeNull();
    expect(manager.getById('M99')).toBeNull();
  });
});
