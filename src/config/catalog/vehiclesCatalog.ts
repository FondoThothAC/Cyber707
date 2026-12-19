/**
 * Complete transport catalog for KINO VICE (Bahía de Kino <-> Hillo, Sonora):
 * Classic cars/trucks, motorcycles, horses, donkeys, wooden carts, boats/pangas, and the Hillo rail line.
 * Pure data module (zero Three.js or DOM dependencies).
 */

export type TransportCategory =
  | 'car'
  | 'truck'
  | 'motorcycle'
  | 'animal'
  | 'cart'
  | 'boat'
  | 'train';

export type TransportDomain = 'road' | 'offroad' | 'water' | 'rail';

export interface TransportCatalogEntry {
  readonly id: string;
  readonly nameEs: string;
  readonly category: TransportCategory;
  readonly domain: TransportDomain;
  readonly eraFrom: number;
  readonly maxSpeedKmh: number;
  readonly accelRating: number; // 1..10
  readonly cargoSlots: number;
  readonly seats: number;
  readonly primaryColorHex: number;
  readonly accentColorHex: number;
  readonly priceMxn: number;
  readonly drivable: boolean;
  readonly descriptionEs: string;
}

export const KINO_TRANSPORT_CATALOG: readonly TransportCatalogEntry[] = [
  // --- Autos y Camionetas Clásicos ---
  {
    id: 'pickup_1948',
    nameEs: 'Troca Pickup 1948',
    category: 'truck',
    domain: 'offroad',
    eraFrom: 1958,
    maxSpeedKmh: 92,
    accelRating: 6,
    cargoSlots: 6,
    seats: 2,
    primaryColorHex: 0xc26d38,
    accentColorHex: 0xf4ebd9,
    priceMxn: 14500,
    drivable: true,
    descriptionEs: 'Caballito de batalla sonorense para cargar abarrotes, hielo y pescado.',
  },
  {
    id: 'sedan_1950',
    nameEs: 'Sedán Costero 1950',
    category: 'car',
    domain: 'road',
    eraFrom: 1958,
    maxSpeedKmh: 112,
    accelRating: 7,
    cargoSlots: 2,
    seats: 4,
    primaryColorHex: 0x2b6cb0,
    accentColorHex: 0xf8f3eb,
    priceMxn: 18000,
    drivable: true,
    descriptionEs: 'Sedán cromado popular en el Centro de Kino y la carretera a Hillo.',
  },
  {
    id: 'willys_1952',
    nameEs: 'Jeep Willys 1952',
    category: 'car',
    domain: 'offroad',
    eraFrom: 1958,
    maxSpeedKmh: 98,
    accelRating: 7,
    cargoSlots: 4,
    seats: 4,
    primaryColorHex: 0x5c6b57,
    accentColorHex: 0xc9972c,
    priceMxn: 16200,
    drivable: true,
    descriptionEs: 'Tracción 4x4 ideal para dunas de Kino Nuevo y brechas hacia la mina.',
  },
  {
    id: 'camion_carga_1946',
    nameEs: 'Camión Redilas 1946',
    category: 'truck',
    domain: 'road',
    eraFrom: 1958,
    maxSpeedKmh: 76,
    accelRating: 4,
    cargoSlots: 12,
    seats: 2,
    primaryColorHex: 0x7c5836,
    accentColorHex: 0x37474f,
    priceMxn: 26000,
    drivable: true,
    descriptionEs: 'Camión pesado de redilas para mover mineral de Hillo o mercancía del puerto.',
  },
  {
    id: 'deportivo_1958',
    nameEs: 'Coupé Mar de Cortés 1958',
    category: 'car',
    domain: 'road',
    eraFrom: 1958,
    maxSpeedKmh: 145,
    accelRating: 9,
    cargoSlots: 1,
    seats: 2,
    primaryColorHex: 0xc62828,
    accentColorHex: 0xfaf6ef,
    priceMxn: 42000,
    drivable: true,
    descriptionEs: 'Deportivo clásico para piques nocturnos en Blvr. Océano Pacífico.',
  },

  // --- Motocicletas ---
  {
    id: 'moto_clasica_1954',
    nameEs: 'Motocicleta Clásica 1954',
    category: 'motorcycle',
    domain: 'road',
    eraFrom: 1958,
    maxSpeedKmh: 118,
    accelRating: 8,
    cargoSlots: 1,
    seats: 2,
    primaryColorHex: 0x1b1d20,
    accentColorHex: 0xc9972c,
    priceMxn: 9500,
    drivable: true,
    descriptionEs: 'Ágil para callejones de Alcatraz y escapar de patrullas.',
  },
  {
    id: 'moto_terracerias_1959',
    nameEs: 'Moto Scrambler Desierto',
    category: 'motorcycle',
    domain: 'offroad',
    eraFrom: 1958,
    maxSpeedKmh: 105,
    accelRating: 8,
    cargoSlots: 1,
    seats: 1,
    primaryColorHex: 0xb8522e,
    accentColorHex: 0xebd9be,
    priceMxn: 10800,
    drivable: true,
    descriptionEs: 'Preparada para arena suelta, arroyos y caminos de terracería.',
  },

  // --- Caballos, Burros y Carretas (Tradición Sonorense) ---
  {
    id: 'caballo_cuarto_milla',
    nameEs: 'Caballo Cuarto de Milla',
    category: 'animal',
    domain: 'offroad',
    eraFrom: 1958,
    maxSpeedKmh: 58,
    accelRating: 8,
    cargoSlots: 1,
    seats: 1,
    primaryColorHex: 0x6f4e37,
    accentColorHex: 0x3b2618,
    priceMxn: 4200,
    drivable: true,
    descriptionEs: 'Montura rápida y silenciosa; cruza dunas, arroyos y callejones sin gasolina.',
  },
  {
    id: 'burro_sonorense',
    nameEs: 'Burro de Carga Sonorense',
    category: 'animal',
    domain: 'offroad',
    eraFrom: 1958,
    maxSpeedKmh: 26,
    accelRating: 4,
    cargoSlots: 3,
    seats: 1,
    primaryColorHex: 0x8d8780,
    accentColorHex: 0x4e4a45,
    priceMxn: 1400,
    drivable: true,
    descriptionEs: 'Resistente al calor del desierto; ideal para acarrear agua, leña o costales.',
  },
  {
    id: 'carreta_madera',
    nameEs: 'Carreta de Madera (Tiro de Caballos)',
    category: 'cart',
    domain: 'offroad',
    eraFrom: 1958,
    maxSpeedKmh: 34,
    accelRating: 3,
    cargoSlots: 8,
    seats: 2,
    primaryColorHex: 0x8b6343,
    accentColorHex: 0x5c3a21,
    priceMxn: 5800,
    drivable: true,
    descriptionEs: 'Carreta tradicional usada en Kino Viejo y ejidos para mover cajas de pescado y cosecha.',
  },

  // --- Lanchas y Embarcaciones (Mar de Cortés) ---
  {
    id: 'panga_pesquera',
    nameEs: 'Panga Pesquera de Madera',
    category: 'boat',
    domain: 'water',
    eraFrom: 1958,
    maxSpeedKmh: 44,
    accelRating: 5,
    cargoSlots: 6,
    seats: 4,
    primaryColorHex: 0xf4f1ea,
    accentColorHex: 0x1e5f74,
    priceMxn: 12000,
    drivable: true,
    descriptionEs: 'Embarcación clásica del Muelle Bahía de Kino para pesca y rutas a Isla Alcatraz.',
  },
  {
    id: 'lancha_rapida_cortes',
    nameEs: 'Lancha Rápida Mar de Cortés',
    category: 'boat',
    domain: 'water',
    eraFrom: 1958,
    maxSpeedKmh: 78,
    accelRating: 8,
    cargoSlots: 3,
    seats: 3,
    primaryColorHex: 0xd81b60,
    accentColorHex: 0xf8f3eb,
    priceMxn: 29000,
    drivable: true,
    descriptionEs: 'Lancha ligera fuera de borda para entregas rápidas por la bahía y el estero.',
  },

  // --- Ferrocarril Kino <-> Hillo ---
  {
    id: 'tren_pacifico_hillo',
    nameEs: 'Tren del Pacífico (Ramal Kino–Hillo)',
    category: 'train',
    domain: 'rail',
    eraFrom: 1958,
    maxSpeedKmh: 84,
    accelRating: 3,
    cargoSlots: 40,
    seats: 48,
    primaryColorHex: 0x2f3e46,
    accentColorHex: 0xc9972c,
    priceMxn: 0,
    drivable: false,
    descriptionEs: 'Convoy ferroviario que enlaza la estación de Hillo y Mina La Esperanza con el corredor costero hacia Bahía de Kino.',
  },
];

export function getTransportsByCategory(
  category: TransportCategory,
): readonly TransportCatalogEntry[] {
  return KINO_TRANSPORT_CATALOG.filter((t) => t.category === category);
}
