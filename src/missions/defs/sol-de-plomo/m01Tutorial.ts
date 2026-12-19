import type { MissionDef } from '../../../types/mission';

const STATION = { x: 3040, z: 600 };
const CLASSIC_CAR = { x: 3010, z: 640 };
const TALLER_DON_CHEMA = { x: 3700, z: 900 };

/** Sol de Plomo playable missions (1954 prequel). */
export const SOL_DE_PLOMO_MISSIONS: readonly MissionDef[] = [
  {
    id: 'sd_m01_tutorial',
    season: 0,
    year: 1954,
    title: 'Bienvenido al Infierno',
    rewardPesos: 150,
    objectives: [
      {
        id: 'm01_station',
        type: 'interact',
        label: 'Habla con el jefe de estación',
        target: STATION,
        radius: 15,
      },
      { id: 'm01_thugs', type: 'escape', label: 'Pierde a los matones de Garza' },
      {
        id: 'm01_steal',
        type: 'interact',
        label: 'Roba el auto clásico',
        target: CLASSIC_CAR,
        radius: 7,
      },
      {
        id: 'm01_taller',
        type: 'deliver',
        label: 'Llega al taller de Don Chema (Cerro de la Campana)',
        target: TALLER_DON_CHEMA,
        radius: 15,
      },
    ],
  },
];
