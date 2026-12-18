/**
 * Complete character & wardrobe catalog for KINO VICE (Bahía de Kino & Hillo, Sonora).
 * Pure data module (zero Three.js or DOM dependencies).
 */

export type CharacterFaction = 'ortega_family' | 'kino_locals' | 'hillo_mine' | 'authorities';

export interface CharacterCatalogEntry {
  readonly id: string;
  readonly nameEs: string;
  readonly roleEs: string;
  readonly faction: CharacterFaction;
  readonly playable: boolean;
  readonly homeColonia: string;
  readonly shirtColorHex: number;
  readonly pantsColorHex: number;
  readonly hatStyle: 'none' | 'vaquero' | 'pescador' | 'gorra_policia' | 'casco_minero';
  readonly bioEs: string;
}

export const KINO_CHARACTER_CATALOG: readonly CharacterCatalogEntry[] = [
  // --- Familia Ortega (Protagonistas / Jugables) ---
  {
    id: 'tomas_ortega',
    nameEs: 'Tomás Ortega',
    roleEs: 'Protagonista · Chofer y Emprendedor',
    faction: 'ortega_family',
    playable: true,
    homeColonia: 'Centro',
    shirtColorHex: 0xf4ebd9,
    pantsColorHex: 0x2b4c6f,
    hatStyle: 'vaquero',
    bioEs: 'Hijo mayor de los Ortega; maneja desde trocas 1948 hasta pangas en el Mar de Cortés.',
  },
  {
    id: 'rosa_ortega',
    nameEs: 'Rosa Ortega',
    roleEs: 'Protagonista · Administradora y Estratega',
    faction: 'ortega_family',
    playable: true,
    homeColonia: 'Centro',
    shirtColorHex: 0xc26d38,
    pantsColorHex: 0x3b2f2f,
    hatStyle: 'none',
    bioEs: 'Lleva las cuentas de Abarrotes Ortega y negocia contratos entre Kino Viejo y Hillo.',
  },
  {
    id: 'don_anselmo_ortega',
    nameEs: 'Don Anselmo Ortega',
    roleEs: 'Patriarca · Veterano del Puerto',
    faction: 'ortega_family',
    playable: false,
    homeColonia: 'Centro',
    shirtColorHex: 0xebd9be,
    pantsColorHex: 0x5c422c,
    hatStyle: 'pescador',
    bioEs: 'Conoce cada corriente de la bahía y cada brecha vieja hacia Hillo.',
  },

  // --- Aliados y Comerciantes de Bahía de Kino ---
  {
    id: 'don_chuy_muelle',
    nameEs: 'Don Chuy el Pescador',
    roleEs: 'Cooperativa Pesquera del Muelle',
    faction: 'kino_locals',
    playable: false,
    homeColonia: 'Centro',
    shirtColorHex: 0x1e5f74,
    pantsColorHex: 0x6b705c,
    hatStyle: 'pescador',
    bioEs: 'Renta pangas y compra la pesca del día en el Muelle Bahía de Kino.',
  },
  {
    id: 'guero_mecanico',
    nameEs: 'El Güero Mecánico',
    roleEs: 'Dueño del Taller en Artesanos',
    faction: 'kino_locals',
    playable: false,
    homeColonia: 'Artesanos',
    shirtColorHex: 0x455a64,
    pantsColorHex: 0x263238,
    hatStyle: 'none',
    bioEs: 'Repara motores, instala mejoras y cambia pintura para despistar a la policía.',
  },
  {
    id: 'dona_brenda',
    nameEs: 'Doña Brenda',
    roleEs: 'Anfitriona de Billares Brenda',
    faction: 'kino_locals',
    playable: false,
    homeColonia: 'Centro',
    shirtColorHex: 0xd81b60,
    pantsColorHex: 0x212121,
    hatStyle: 'none',
    bioEs: 'Organiza apuestas de billar y conoce todos los rumores del pueblo.',
  },
  {
    id: 'ramon_arriero',
    nameEs: 'Ramón el Arriero',
    roleEs: 'Criador de Caballos y Carretas',
    faction: 'kino_locals',
    playable: false,
    homeColonia: 'Colisio',
    shirtColorHex: 0xb8522e,
    pantsColorHex: 0x5c3a21,
    hatStyle: 'vaquero',
    bioEs: 'Vende caballos Cuarto de Milla, burros y carretas de madera en Colisio.',
  },

  // --- Hillo, Ferrocarril y Mina La Esperanza ---
  {
    id: 'el_colorado',
    nameEs: 'El Colorado',
    roleEs: 'Capataz de Mina La Esperanza',
    faction: 'hillo_mine',
    playable: false,
    homeColonia: 'Las Fuentes',
    shirtColorHex: 0xa84a2a,
    pantsColorHex: 0x3e2723,
    hatStyle: 'casco_minero',
    bioEs: 'Controla los envíos de mineral en el tren que conecta Hillo con la costa.',
  },
  {
    id: 'maquinista_salazar',
    nameEs: 'Maquinista Salazar',
    roleEs: 'Conductor del Tren del Pacífico',
    faction: 'hillo_mine',
    playable: false,
    homeColonia: 'Las Fuentes',
    shirtColorHex: 0x37474f,
    pantsColorHex: 0x1c2b36,
    hatStyle: 'gorra_policia',
    bioEs: 'Opera el ramal ferroviario entre la Estación de Hillo y el corredor de Bahía de Kino.',
  },

  // --- Autoridades ---
  {
    id: 'comisario_arellano',
    nameEs: 'Comisario Arellano',
    roleEs: 'Jefe de la Comisaría Municipal',
    faction: 'authorities',
    playable: false,
    homeColonia: 'Centro',
    shirtColorHex: 0x1d3557,
    pantsColorHex: 0x0d1b2a,
    hatStyle: 'gorra_policia',
    bioEs: 'Dirige las patrullas locales y vigila la Carretera 100.',
  },
];

export function getPlayableCharacters(): readonly CharacterCatalogEntry[] {
  return KINO_CHARACTER_CATALOG.filter((c) => c.playable);
}
