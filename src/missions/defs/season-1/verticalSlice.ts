import type { MissionDef } from '../../../types/mission';

const PIER = { x: -179, z: 550 };
const PLAZA = { x: -11, z: 130 };
const CORRIDOR = { x: 800, z: -320 };
const MINE = { x: 1200, z: -320 };

export const SEASON_1_VERTICAL_SLICE_MISSIONS: readonly MissionDef[] = [
  {
    id: 's1_m01_muelle',
    season: 1,
    year: 1958,
    title: 'Carga en el Muelle',
    rewardPesos: 250,
    objectives: [
      { id: 'm1_goto_muelle', type: 'goto', label: 'Ve al Muelle de Kino', target: PIER, radius: 14 },
      { id: 'm1_pickup', type: 'interact', label: 'Recoge la carga', target: PIER, radius: 14 },
      { id: 'm1_deliver', type: 'deliver', label: 'Entrega en la Plaza Municipal', target: PLAZA, radius: 16 },
    ],
  },
  {
    id: 's1_m02_corredor',
    season: 1,
    year: 1959,
    title: 'Ruta del Corredor',
    rewardPesos: 400,
    objectives: [
      { id: 'm2_goto_corredor', type: 'goto', label: 'Cruza el Corredor Carretero', target: CORRIDOR, radius: 20 },
      { id: 'm2_escape', type: 'escape', label: 'Pierde a la patrulla' },
    ],
  },
  {
    id: 's1_m03_mina',
    season: 1,
    year: 1960,
    title: 'Oro de Hillo',
    rewardPesos: 600,
    objectives: [
      { id: 'm3_goto_mina', type: 'goto', label: 'Llega al Distrito Minero de Hillo', target: MINE, radius: 20 },
      {
        id: 'm3_minigame',
        type: 'minigame',
        label: 'Entrega la caja en la oficina de La Esperanza',
        target: MINE,
        radius: 18,
        timeLimitSeconds: 240,
      },
    ],
  },
];
