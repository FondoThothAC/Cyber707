/**
 * JSON-backed mission catalog for the Sol de Plomo campaign (53 missions:
 * tutorial, 5 chapters of 10, intermediate M22 and finale M53).
 * Pure TypeScript: no Three.js or DOM.
 */

import catalogJson from './data/solDePlomoMissions.json';

export type MissionChapter =
  | 'tutorial'
  | 'chapter_1'
  | 'chapter_2'
  | 'intermediate'
  | 'chapter_3'
  | 'chapter_4'
  | 'chapter_5'
  | 'final';

export interface MissionEntry {
  readonly id: string;
  readonly number: number;
  readonly title: string;
  readonly titleEn: string;
  readonly chapter: MissionChapter;
}

export interface MissionCatalog {
  readonly campaign: string;
  readonly era: number;
  readonly missions: readonly MissionEntry[];
}

export interface MissionStats {
  readonly total: number;
  readonly perChapter: Readonly<Record<MissionChapter, number>>;
  readonly tutorialId: string;
  readonly intermediateId: string;
  readonly finalId: string;
}

const EMPTY_CHAPTERS: Record<MissionChapter, number> = {
  tutorial: 0,
  chapter_1: 0,
  chapter_2: 0,
  intermediate: 0,
  chapter_3: 0,
  chapter_4: 0,
  chapter_5: 0,
  final: 0,
};

export class MissionManager {
  private readonly catalog: MissionCatalog;

  public constructor(catalog: MissionCatalog = catalogJson as MissionCatalog) {
    this.catalog = catalog;
  }

  public getAll(): readonly MissionEntry[] {
    return this.catalog.missions;
  }

  public getById(id: string): MissionEntry | null {
    return this.catalog.missions.find((mission) => mission.id === id) ?? null;
  }

  public getByChapter(chapter: MissionChapter): readonly MissionEntry[] {
    return this.catalog.missions.filter((mission) => mission.chapter === chapter);
  }

  public getNext(id: string): MissionEntry | null {
    const index = this.catalog.missions.findIndex((mission) => mission.id === id);
    if (index < 0) {
      return null;
    }
    return this.catalog.missions[index + 1] ?? null;
  }

  public getStats(): MissionStats {
    const perChapter = { ...EMPTY_CHAPTERS };
    for (const mission of this.catalog.missions) {
      perChapter[mission.chapter] += 1;
    }
    return {
      total: this.catalog.missions.length,
      perChapter,
      tutorialId: this.getByChapter('tutorial')[0]?.id ?? '',
      intermediateId: this.getByChapter('intermediate')[0]?.id ?? '',
      finalId: this.getByChapter('final')[0]?.id ?? '',
    };
  }
}
