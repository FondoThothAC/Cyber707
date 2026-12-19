/**
 * Player-facing English copy for KINO VICE. Mirrors `localeEs.ts` exactly in shape.
 * In-world signage/advertising stays Spanish in `localeCity.ts`.
 */

import { CITY_COPY } from './localeCity';
import type { LocaleKinoShape } from './localeEs';

export const LOCALE_KINO_EN: LocaleKinoShape = {
  brand: {
    title: 'KINO VICE',
    subtitle: 'Bahía de Kino & Hillo, Sonora — 1958',
    tagline: 'Sunset on the Sea of Cortez, a mining road and family businesses.',
    cityName: 'Bahía de Kino',
  },

  languageToggle: {
    label: 'Language',
    es: 'ES',
    en: 'EN',
    esName: 'Español',
    enName: 'English',
    note: 'The city, radio and voices always stay in Sonoran Spanish',
  },

  titleScreen: {
    loading: 'Loading Bahía de Kino...',
    noRecord: 'No record',
    emptyTime: '--:--',
    completedBadge: 'Completed',
    bestTimePrefix: 'Best time',
    controlsTitle: 'Kino Vice controls',
    playCta: 'Start engine',
  },

  controls: [
    { keys: 'WASD / Arrows', action: 'Drive or walk' },
    { keys: 'Space', action: 'Drift / Handbrake' },
    { keys: 'Shift', action: 'Nitro / Sprint' },
    { keys: 'F', action: 'Enter or exit vehicle' },
    { keys: 'H', action: 'Sonora horn' },
    { keys: 'G', action: 'Sonora garage' },
    { keys: 'B', action: 'Buy business' },
    { keys: 'R', action: 'Cycle AM station' },
    { keys: 'V', action: 'Toggle voices' },
    { keys: 'C', action: 'Change camera' },
    { keys: 'T', action: 'Toggle Day / Night' },
    { keys: 'Esc', action: 'Pause' },
  ],

  missions: {
    sd_m01_tutorial: {
      title: 'Welcome to Hell',
      subtitle: 'M01 · Tutorial · Hermosillo Central Station',
      description:
        "Arrive in Hermosillo, face Garza's thugs, steal a classic car and escape the patrol to Don Chema's workshop at the Cerro de la Campana.",
      rewardCop: 150,
      badge: 'Tutorial',
    },
    s1_m01_muelle: {
      title: 'Cargo at the Pier',
      subtitle: 'Mission 01 · The Ortegas’ first haul',
      description:
        'Drive to the Kino pier, pick up the cooperative’s cargo and deliver it to the Ortega house without losing it on the way.',
      rewardCop: 250,
      badge: 'Mission 1',
    },
    s1_m02_corredor: {
      title: 'Corridor Route',
      subtitle: 'Mission 02 · Old highway and a patrol',
      description:
        'Cross the highway corridor toward Hillo and lose the municipal patrol before it catches you.',
      rewardCop: 400,
      badge: 'Mission 2',
    },
    s1_m03_mina: {
      title: 'Hillo Gold',
      subtitle: 'Mission 03 · Mining district',
      description:
        'Reach Hillo’s mining district and finish the ore-box delivery at the La Esperanza office.',
      rewardCop: 600,
      badge: 'Mission 3',
    },
    free_roam: {
      title: 'Free Roam in Bahía de Kino',
      subtitle: 'Exploration · Kino Viejo, corridor and Hillo',
      description:
        'Drive around Bahía de Kino, head to the Santa Cruz estuary, visit the pier and tune into Radio Kino.',
      rewardCop: 0,
      badge: 'Free Roam',
    },
  },

  hud: {
    objectiveTag: 'OBJECTIVE',
    speedUnit: 'km/h',
    cashCurrency: '$',
    metersUnit: 'm',
    nitroLabel: 'Nitro',
    driftLabel: 'Drift',
    driftComboLabel: (multiplier: number) => `Combo x${multiplier.toFixed(1)}`,
    wantedLabel: 'Wanted',
    evadingPoliceLabel: 'Evading the patrol',
    bustWarning: 'They are closing in! Speed up',
    racePosLabel: (position: number, total: number) => `${position} of ${total}`,
    stepProgress: (current: number, total: number) => `Step ${current} of ${total}`,
    enterVehiclePrompt: '[F] Enter vehicle',
    exitVehiclePrompt: '[F] Exit vehicle',
    exitMotorcyclePrompt: '[F] Get off the bike',
    boardTrainPrompt: '[F] Board the train',
    exitTrainPrompt: '[F] Get off the train',
    enterNamedVehicle: (name: string) => `[F] Get into ${name}`,
    hijackNamedVehicle: (name: string) => `[F] Take ${name}`,
    hornHint: '[H] Horn',
    radioHint: '[R] Radio',
    cameraHint: '[C] Camera',
    garageHint: '[G] Garage',
    pauseHint: '[Esc] Pause',
    qualityHint: '[Q] Quality',
    timeToggleHint: '[T] Day / Night',
    voicesOnLabel: 'Voices: On',
    voicesOffLabel: 'Voices: Off',
    audioMutedBadge: 'Muted',
    landmarksLabel: 'Places seen',
    tickerTag: 'KINO VIRAL',
    weaponLabel: 'Weapon',
    directionStraight: 'Straight ahead',
    directionLeft: 'Turn left',
    directionRight: 'Turn right',
    directionBack: 'Turn around',
  },

  overlays: {
    missionPassed: {
      title: 'Mission Complete!',
      subtitle: 'The Ortegas keep making history in Sonora.',
      newRecordBadge: 'New record!',
      rewardLabel: 'Reward',
      timeLabel: 'Time',
      nextMission: 'Next mission',
      freeRoam: 'Free roam',
      backToTitle: 'Back to title',
    },
    busted: {
      title: 'Busted',
      subtitle: 'The municipal patrol stopped you. Try again.',
      retry: 'Retry',
      backToTitle: 'Back to title',
    },
    timeUp: {
      title: 'Time is up',
      subtitle: 'The clock beat you this time.',
      retry: 'Retry',
      backToTitle: 'Back to title',
    },
    raceLost: {
      title: 'Race lost',
      subtitle: 'A rival crossed the finish line first.',
      retry: 'Retry',
      backToTitle: 'Back to title',
    },
    victory: {
      title: 'New in Kino!',
      subtitle: 'You finished the 1958–1960 vertical slice.',
      totalCashLabel: 'Total cash',
      bestTimesLabel: 'Best times',
      landmarksLabel: 'Landmarks found',
      freeRoamCta: 'Keep roaming',
      replayCta: 'Replay mission 1',
      backToTitle: 'Back to title',
    },
    pause: {
      title: 'Paused',
      resume: 'Resume',
      restart: 'Restart mission',
      cycleRadio: 'Cycle station',
      toggleMute: 'Mute',
      toggleUnmute: 'Unmute',
      backToTitle: 'Back to title',
      businesses: 'Businesses',
      businessOwned: 'Owned',
    },
    webglError: {
      title: 'WebGL unavailable',
      message:
        'Your browser could not start the Kino Vice 3D engine. Enable hardware acceleration or try another compatible browser.',
      retry: 'Retry',
    },
  },

  qualityLabels: {
    low: 'Low',
    medium: 'Medium',
    high: 'High',
    ultra: 'Ultra',
  },

  cameraLabels: {
    chase: 'Chase',
    cinematic: 'Cinematic',
    hood: 'Hood',
    victory_orbit: 'Orbit',
  },

  timeOfDayLabels: {
    golden_hour: 'Sunset',
    night: 'Night',
  },

  radio: CITY_COPY.radio,

  speakers: {
    tomas: 'Tomás Ortega',
    rosa: 'Rosa Ortega',
    chava: 'Don Chava',
    lupita: 'Lupita',
    marisma: 'Marisma',
    colorado: 'El Colorado',
    fierro: 'Sergeant Fierro',
    radio: 'Radio Kino',
    system: 'System',
  },

  landmarks: {
    muelle_de_kino: 'Kino Pier',
    plaza_municipal: 'Town Square',
    aroma_y_caffe: 'Aroma y Caffe Kino',
    pizzeria_luigi: "Luigi's Pizza",
    campo_colisio: 'Colisio Field',
    playa_kino_nuevo: 'Kino Nuevo Beach',
    estacion_central: 'Central Station',
    estacion_calle_12: 'Calle 12 Station',
    plaza_zaragoza: 'Zaragoza Square',
    cerro_campana: 'Campana Hill',
  },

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
    taxi: 'Kino Taxi',
    mio_bus: 'Flecha Amarilla Bus',
    chiva: 'Sonoran Chiva',
    police: 'Municipal Patrol',
  },

  garage: {
    title: 'Sonora Garage',
    subtitle: 'Paint, shoe and dress your people',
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
    },
    paints: [
      { id: 'mostaza_kino', label: 'Kino Mustard', paintHex: 0xc9972c, neonHex: 0x2b6cb0 },
      { id: 'azul_mar', label: 'Sea Blue', paintHex: 0x0c6e91, neonHex: 0xf0c75e },
      { id: 'blanco_adobe', label: 'Adobe White', paintHex: 0xf5ecd9, neonHex: 0xb8522e },
      { id: 'verde_cardon', label: 'Cardón Green', paintHex: 0x4d7c4a, neonHex: 0xe3cca6 },
      { id: 'rojo_semáforo', label: 'Traffic Red', paintHex: 0xb3282b, neonHex: 0xf5ecd9 },
      { id: 'negro_garita', label: 'Checkpoint Black', paintHex: 0x1b1d20, neonHex: 0xc9972c },
    ],
    avatars: {
      tomas: 'Tomás (Northern style)',
      rosa: 'Rosa (Flower of the Sea)',
    },
    outfits: {
      norteno: 'Northern party outfit',
      marinero: 'Pier sailor',
      minero: 'Hillo miner',
      vaquero: 'Corridor cowboy',
      dominguero: 'Sunday best',
      cantinero: 'Cantina keeper',
      mariachi: 'Mariachi',
      traje_blanco: 'White suit',
    },
    applyCta: 'Apply',
    closeCta: 'Close',
  },

  viralTicker: CITY_COPY.viralTicker,

  voiceLines: {
    pedestrianFlee: CITY_COPY.voiceLines.pedestrianFlee,
    pedestrianHorn: CITY_COPY.voiceLines.pedestrianHorn,
    policeMegaphone: CITY_COPY.voiceLines.policeMegaphone,
    payNSpray: CITY_COPY.voiceLines.payNSpray,
  },
};
