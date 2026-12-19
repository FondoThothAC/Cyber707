import type { MissionDef } from '../../../types/mission';

const STATION = { x: 3040, z: 600 };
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
      { id: 'm01_thugs', type: 'defeat', count: 2, label: 'Enfréntate a los matones de Garza' },
      {
        id: 'm01_steal',
        type: 'hijack',
        vehicleId: 'parked_station_classic',
        label: 'Roba el auto clásico',
      },
      { id: 'm01_escape', type: 'escape', label: 'Escapa de la patrulla (2★)' },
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
