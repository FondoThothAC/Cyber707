/**
 * Player-facing Spanish copy for KINO VICE (Sonoran Spanish, 1958).
 * English mirror lives in `localeEn.ts`; in-world signage/advertising in `localeCity.ts`.
 * Nothing here imports Three.js or the DOM: pure data.
 */

import { CITY_COPY } from './localeCity';
import type {
  CameraMode,
  CharacterAvatarId,
  DialogueSpeaker,
  LandmarkId,
  MissionId,
  OutfitId,
  PlayerCarKind,
  QualityLevel,
  TimeOfDay,
  VehicleKind,
} from '../types/game';

export interface ControlHintItem {
  readonly keys: string;
  readonly action: string;
}

export interface MissionCopy {
  readonly title: string;
  readonly subtitle: string;
  readonly description: string;
  readonly rewardCop: number;
  readonly badge: string;
}

export interface GaragePaintPreset {
  readonly id: string;
  readonly label: string;
  readonly paintHex: number;
  readonly neonHex: number;
}

export const LOCALE_KINO_ES = {
  brand: {
    title: 'KINO VICE',
    subtitle: 'Bahía de Kino & Hillo, Sonora — 1958',
    tagline: 'Atardecer en el Mar de Cortés, ruta minera y negocios familiares.',
    cityName: 'Bahía de Kino',
  },

  languageToggle: {
    label: 'Idioma',
    es: 'ES',
    en: 'EN',
    esName: 'Español',
    enName: 'English',
    note: 'La ciudad, la radio y las voces siempre en español sonorense',
  },

  titleScreen: {
    loading: 'Cargando Bahía de Kino...',
    noRecord: 'Sin récord',
    emptyTime: '--:--',
    completedBadge: 'Completada',
    bestTimePrefix: 'Mejor tiempo',
    controlsTitle: 'Controles de Kino Vice',
    playCta: 'Arrancar',
  },

  controls: [
    { keys: 'WASD / Flechas', action: 'Conducir o caminar' },
    { keys: 'Espacio', action: 'Derrape / Freno de mano' },
    { keys: 'Shift', action: 'Nitro / Correr' },
    { keys: 'F', action: 'Subir o bajar del carro' },
    { keys: 'H', action: 'Claxon Sonora' },
    { keys: 'G', action: 'Garaje Sonora' },
    { keys: 'B', action: 'Comprar negocio' },
    { keys: 'R', action: 'Cambiar emisora AM' },
    { keys: 'V', action: 'Activar / silenciar voces' },
    { keys: 'C', action: 'Cambiar cámara' },
    { keys: 'T', action: 'Cambiar Día / Noche' },
    { keys: 'Esc', action: 'Pausa' },
  ] as readonly ControlHintItem[],

  missions: {
    sd_m01_tutorial: {
      title: 'Bienvenido al Infierno',
      subtitle: 'M01 · Tutorial · Estación Central de Hermosillo',
      description: 'Llega a Hermosillo, enfréntate a los matones de Garza, roba un auto clásico y escapa de la patrulla hasta el taller de Don Chema en el Cerro de la Campana.',
      rewardCop: 150,
      badge: 'Tutorial',
    },
    s1_m01_muelle: {
      title: 'Carga en el Muelle',
      subtitle: 'Misión 01 · El primer flete de los Ortega',
      description:
        'Ve al Muelle de Kino, recoge la carga de la cooperativa y entrégala en la casa de los Ortega sin perderla por el camino.',
      rewardCop: 250,
      badge: 'Misión 1',
    },
    s1_m02_corredor: {
      title: 'Ruta del Corredor',
      subtitle: 'Misión 02 · Carretera vieja y patrulla',
      description:
        'Cruza el Corredor Carretero rumbo a Hillo y pierde a la patrulla municipal antes de que te alcance.',
      rewardCop: 400,
      badge: 'Misión 2',
    },
    s1_m03_mina: {
      title: 'Oro de Hillo',
      subtitle: 'Misión 03 · Distrito minero',
      description:
        'Llega al Distrito Minero de Hillo y completa la entrega de la caja de mineral en la oficina de La Esperanza.',
      rewardCop: 600,
      badge: 'Misión 3',
    },
    free_roam: {
      title: 'Modo Libre en Bahía de Kino',
      subtitle: 'Exploración · Kino Viejo, Corredor y Hillo',
      description:
        'Recorre Bahía de Kino, maneja hasta el Estero Santa Cruz, visita el muelle y sintoniza Radio Kino.',
      rewardCop: 0,
      badge: 'Modo Libre',
    },
  } as Readonly<Record<MissionId, MissionCopy>>,

  hud: {
    objectiveTag: 'OBJETIVO',
    speedUnit: 'km/h',
    cashCurrency: '$',
    metersUnit: 'm',
    nitroLabel: 'Nitro',
    driftLabel: 'Derrape',
    driftComboLabel: (multiplier: number) => `Combo x${multiplier.toFixed(1)}`,
    wantedLabel: 'Buscado',
    evadingPoliceLabel: 'Evadiendo a la patrulla',
    bustWarning: '¡Te van a atrapar! Acelera',
    racePosLabel: (position: number, total: number) => `${position}° de ${total}`,
    stepProgress: (current: number, total: number) => `Paso ${current} de ${total}`,
    enterVehiclePrompt: '[F] Subir al vehículo',
    exitVehiclePrompt: '[F] Bajar del vehículo',
    exitMotorcyclePrompt: '[F] Bajar de la moto',
    boardTrainPrompt: '[F] Subir al tren',
    exitTrainPrompt: '[F] Bajar del tren',
    enterNamedVehicle: (name: string) => `[F] Subir a ${name}`,
    hijackNamedVehicle: (name: string) => `[F] Quitar ${name}`,
    hornHint: '[H] Claxon',
    radioHint: '[R] Radio',
    cameraHint: '[C] Cámara',
    garageHint: '[G] Garaje',
    pauseHint: '[Esc] Pausa',
    qualityHint: '[Q] Calidad',
    timeToggleHint: '[T] Día / Noche',
    voicesOnLabel: 'Voces: Sí',
    voicesOffLabel: 'Voces: No',
    audioMutedBadge: 'Silenciado',
    landmarksLabel: 'Lugares vistos',
    tickerTag: 'KINO VIRAL',
    weaponLabel: 'Arma',
    directionStraight: 'De frente',
    directionLeft: 'A la izquierda',
    directionRight: 'A la derecha',
    directionBack: 'Media vuelta',
  },

  overlays: {
    missionPassed: {
      title: '¡Misión Cumplida!',
      subtitle: 'Los Ortega siguen haciendo historia en Sonora.',
      newRecordBadge: '¡Nuevo récord!',
      rewardLabel: 'Recompensa',
      timeLabel: 'Tiempo',
      nextMission: 'Siguiente misión',
      freeRoam: 'Modo libre',
      backToTitle: 'Volver al título',
    },
    busted: {
      title: 'Te agarraron',
      subtitle: 'La patrulla municipal te detuvo. Intenta otra vez.',
      retry: 'Reintentar',
      backToTitle: 'Volver al título',
    },
    timeUp: {
      title: 'Se acabó el tiempo',
      subtitle: 'El reloj te ganó esta vez.',
      retry: 'Reintentar',
      backToTitle: 'Volver al título',
    },
    raceLost: {
      title: 'Carrera perdida',
      subtitle: 'Un rival cruzó la meta primero.',
      retry: 'Reintentar',
      backToTitle: 'Volver al título',
    },
    victory: {
      title: '¡Nuevo en Kino!',
      subtitle: 'Completaste el vertical slice 1958–1960.',
      totalCashLabel: 'Caja total',
      bestTimesLabel: 'Mejores tiempos',
      landmarksLabel: 'Lugares descubiertos',
      freeRoamCta: 'Seguir libre',
      replayCta: 'Repetir misión 1',
      backToTitle: 'Volver al título',
    },
    pause: {
      title: 'Pausa',
      resume: 'Continuar',
      restart: 'Reiniciar misión',
      cycleRadio: 'Cambiar emisora',
      toggleMute: 'Silenciar',
      toggleUnmute: 'Quitar silencio',
      backToTitle: 'Volver al título',
      businesses: 'Negocios',
      businessOwned: 'Tuyo',
    },
    webglError: {
      title: 'WebGL no disponible',
      message:
        'Tu navegador no pudo iniciar el motor 3D de Kino Vice. Activa la aceleración de hardware o prueba otro navegador compatible.',
      retry: 'Reintentar',
    },
  },

  qualityLabels: {
    low: 'Baja',
    medium: 'Media',
    high: 'Alta',
    ultra: 'Ultra',
  } as Readonly<Record<QualityLevel, string>>,

  cameraLabels: {
    chase: 'Persecución',
    cinematic: 'Cine',
    hood: 'Capó',
    victory_orbit: 'Órbita',
  } as Readonly<Record<CameraMode, string>>,

  timeOfDayLabels: {
    golden_hour: 'Atardecer',
    night: 'Noche',
  } as Readonly<Record<TimeOfDay, string>>,

  radio: CITY_COPY.radio,

  speakers: {
    tomas: 'Tomás Ortega',
    rosa: 'Rosa Ortega',
    chava: 'Don Chava',
    lupita: 'Lupita',
    marisma: 'Marisma',
    colorado: 'El Colorado',
    fierro: 'Sargento Fierro',
    radio: 'Radio Kino',
    system: 'Sistema',
  } as Readonly<Record<DialogueSpeaker, string>>,

  landmarks: {
    muelle_de_kino: 'Muelle de Kino',
    plaza_municipal: 'Plaza Municipal',
    aroma_y_caffe: 'Aroma y Caffe Kino',
    pizzeria_luigi: "Luigi's Pizza",
    campo_colisio: 'Campo de Colisio',
    playa_kino_nuevo: 'Playa Kino Nuevo',
    estacion_central: 'Estación Central',
    estacion_calle_12: 'Estación Calle 12',
    plaza_zaragoza: 'Plaza Zaragoza',
    cerro_campana: 'Cerro de la Campana',
  } as Readonly<Record<LandmarkId, string>>,

  vehicleNames: {
    renault4_turbo: 'Renault 4',
    spark_gt_turbo: 'Spark GT',
    willys_v8: 'Willys 58',
    banshee: 'Banshee',
    mazda_323_coupe: 'Mazda 323',
    renault_18_gtx: 'Renault 18',
    chevrolet_sprint_turbo: 'Sprint Turbo',
    chevrolet_monza: 'Monza',
    nissan_sentra_b13: 'Sentra B13',
    chevette_turbo: 'Chevette',
    renault_twingo: 'Twingo',
    yamaha_rx115: 'Yamaha RX115',
    yamaha_dt125: 'Yamaha DT125',
    taxi: 'Taxi de Kino',
    mio_bus: 'Camión Flecha Amarilla',
    chiva: 'Chiva Sonorense',
    police: 'Patrulla Municipal',
  } as Readonly<Partial<Record<VehicleKind, string>>>,

  garage: {
    title: 'Garaje Sonora',
    subtitle: 'Pinta, calza y viste a tu gente',
    cars: {
      renault4_turbo: 'Renault 4',
      spark_gt_turbo: 'Spark GT',
      willys_v8: 'Willys 58',
      banshee: 'Banshee',
      mazda_323_coupe: 'Mazda 323',
      renault_18_gtx: 'Renault 18',
      chevrolet_sprint_turbo: 'Sprint Turbo',
      chevrolet_monza: 'Monza',
      nissan_sentra_b13: 'Sentra B13',
      chevette_turbo: 'Chevette',
      renault_twingo: 'Twingo',
      yamaha_rx115: 'Yamaha RX115',
      yamaha_dt125: 'Yamaha DT125',
    } as Readonly<Record<PlayerCarKind, string>>,
    paints: [
      { id: 'mostaza_kino', label: 'Mostaza Kino', paintHex: 0xc9972c, neonHex: 0x2b6cb0 },
      { id: 'azul_mar', label: 'Azul Mar', paintHex: 0x0c6e91, neonHex: 0xf0c75e },
      { id: 'blanco_adobe', label: 'Blanco Adobe', paintHex: 0xf5ecd9, neonHex: 0xb8522e },
      { id: 'verde_cardon', label: 'Verde Cardón', paintHex: 0x4d7c4a, neonHex: 0xe3cca6 },
      { id: 'rojo_semáforo', label: 'Rojo Semáforo', paintHex: 0xb3282b, neonHex: 0xf5ecd9 },
      { id: 'negro_garita', label: 'Negro Garita', paintHex: 0x1b1d20, neonHex: 0xc9972c },
    ] as readonly GaragePaintPreset[],
    avatars: {
      tomas: 'Tomás (Norteño)',
      rosa: 'Rosa (Flor del Mar)',
    } as Readonly<Record<CharacterAvatarId, string>>,
    outfits: {
      norteno: 'Norteño de fiesta',
      marinero: 'Marinero del muelle',
      minero: 'Minero de Hillo',
      vaquero: 'Vaquero del corredor',
      dominguero: 'Dominguero',
      cantinero: 'Cantinero',
      mariachi: 'Mariachi',
      traje_blanco: 'Traje blanco',
    } as Readonly<Record<OutfitId, string>>,
    applyCta: 'Aplicar',
    closeCta: 'Cerrar',
  },

  viralTicker: CITY_COPY.viralTicker,

  voiceLines: {
    pedestrianFlee: CITY_COPY.voiceLines.pedestrianFlee,
    pedestrianHorn: CITY_COPY.voiceLines.pedestrianHorn,
    policeMegaphone: CITY_COPY.voiceLines.policeMegaphone,
    payNSpray: CITY_COPY.voiceLines.payNSpray,
  },
} as const;

/** Widens literal copy types so another language can provide the same shape. */
type Widen<T> = T extends string
  ? string
  : T extends number
    ? number
    : T extends boolean
      ? boolean
      : T extends (...args: infer A) => infer R
        ? (...args: A) => Widen<R>
        : T extends readonly (infer U)[]
          ? readonly Widen<U>[]
          : T extends object
            ? { readonly [K in keyof T]: K extends 'speaker' ? T[K] : Widen<T[K]> }
            : T;

export type LocaleKinoShape = Widen<typeof LOCALE_KINO_ES>;
