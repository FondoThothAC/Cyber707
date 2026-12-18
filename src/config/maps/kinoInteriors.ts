/**
 * Interactive 1:1 Bahía de Kino zones: Safehouse (Casa de Guardado) & enterable minigame interiors.
 */

export type KinoZoneKind =
  | 'safehouse'
  | 'food_shop'
  | 'business_shop'
  | 'minigame_fishing'
  | 'minigame_billar'
  | 'minigame_delivery'
  | 'minigame_race';

export interface KinoInteractiveZone {
  readonly id: string;
  readonly nameEs: string;
  readonly promptEs: string;
  readonly kind: KinoZoneKind;
  readonly colonia: string;
  readonly x: number;
  readonly z: number;
  readonly radius: number;
  readonly interiorFloorColorHex: number;
}

export const KINO_INTERACTIVE_ZONES: readonly KinoInteractiveZone[] = [
  {
    id: 'taqueria_pasadita_shop',
    nameEs: 'Taquería La Pasadita',
    promptEs: '[E] Comer tacos de carne asada (+40 Hambre · +25 Salud)',
    kind: 'food_shop',
    colonia: 'Centro',
    x: 52,
    z: -30,
    radius: 14,
    interiorFloorColorHex: 0xf4ebd9,
  },
  {
    id: 'abarrotes_ortega_shop',
    nameEs: 'Abarrotes Ortega',
    promptEs: '[E] Comprar negocio / Cobrar ingresos ($200 MXN)',
    kind: 'business_shop',
    colonia: 'Centro',
    x: -20,
    z: -60,
    radius: 14,
    interiorFloorColorHex: 0xe8dcc4,
  },
  {
    id: 'casa_guardado_ortega',
    nameEs: 'Casa de Guardado (Familia Ortega)',
    promptEs: '[E] Guardar partida · Dormir (+6h) · Vestuario',
    kind: 'safehouse',
    colonia: 'Centro',
    x: -65,
    z: 195,
    radius: 14,
    interiorFloorColorHex: 0xd9c29c,
  },
  {
    id: 'interior_muelle_pesca',
    nameEs: 'Muelle Bahía de Kino — Pesca',
    promptEs: '[E] Lanzar caña y pescar en el Mar de Cortés',
    kind: 'minigame_fishing',
    colonia: 'Centro',
    x: -195,
    z: 590,
    radius: 16,
    interiorFloorColorHex: 0x1e5f74,
  },
  {
    id: 'interior_billares_brenda',
    nameEs: 'Billares Brenda — Sala de Juegos',
    promptEs: '[E] Entrar a Billares Brenda (Minijuego)',
    kind: 'minigame_billar',
    colonia: 'Centro',
    x: -148,
    z: 311,
    radius: 14,
    interiorFloorColorHex: 0x2e6f40,
  },
  {
    id: 'interior_aroma_entregas',
    nameEs: 'Aroma y Caffe Kino — Entregas',
    promptEs: '[E] Iniciar ronda de entregas en Bahía de Kino',
    kind: 'minigame_delivery',
    colonia: 'Artesanos',
    x: -425,
    z: -324,
    radius: 14,
    interiorFloorColorHex: 0x7cb342,
  },
  {
    id: 'interior_colisio_carrera',
    nameEs: 'Circuito Colisio — Piques Callejeros',
    promptEs: '[E] Iniciar carrera por Blvr. Océano Pacífico',
    kind: 'minigame_race',
    colonia: 'Colisio',
    x: -256,
    z: -422,
    radius: 18,
    interiorFloorColorHex: 0xb8522e,
  },
  {
    id: 'interior_restaurant_dorita',
    nameEs: 'Restaurant Dorita — Mariscos',
    promptEs: '[E] Entrar a Restaurant Dorita',
    kind: 'minigame_delivery',
    colonia: 'Centro',
    x: -55,
    z: 185,
    radius: 14,
    interiorFloorColorHex: 0xf4ebd9,
  },
];

export function findNearbyKinoZone(x: number, z: number): KinoInteractiveZone | null {
  for (const zone of KINO_INTERACTIVE_ZONES) {
    if (Math.hypot(x - zone.x, z - zone.z) <= zone.radius) {
      return zone;
    }
  }
  return null;
}
