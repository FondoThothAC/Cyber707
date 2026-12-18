/**
 * City and advertising copy that is ALWAYS in Spanish, whatever the UI language:
 * billboards, the bank sign, the #KinoViral news ticker, radio stations and radio ads, and the
 * shouts of pedestrians, police and the taller crew. Both locales reference these objects.
 */

import type { RadioStationId } from '../types/game';

export const CITY_COPY = {
  viralTicker: [
    '#KinoViral: Pick-up levanta arena frente al Muelle Bahía de Kino.',
    '#AvMarDeCortes: Tráfico ligero rumbo a Carretera a Hermosillo.',
    '#MarDeCortes: Atardecer dorado sobre Isla Alcatraz y Playa Kino.',
    '#KinoViejo: Mariscos frescos y corridos en la Plaza Eusebio Kino.',
    '#AlertaMunicipal: Patrullas rondando Av. Salina Cruz y Topolobampo.',
    '#ColoniaElParaiso: Brisa cálida desde el Estero Santa Cruz.',
    '#HilloMinero: La Esperanza paga la raya semanal; se busca gente.',
  ] as readonly string[],

  radio: {
    radio_kino: '1020 AM — Radio Kino (Corridos y Mar)',
    voz_hillo: '890 AM — La Voz de Hillo (Boleros)',
    kino_fm: '104.7 FM — KINO-FM (Señal de Arizona: Rockabilly y Swing)',
    off: 'Radio Apagada',
  } as Readonly<Record<RadioStationId, string>>,

  voiceLines: {
    pedestrianFlee: [
      '¡Órale, aguas!',
      '¡Eh, fíjate por dónde vas!',
      '¡Frena, plebe!',
    ] as readonly string[],
    pedestrianAdmire: ['¡Qué nave tan perrona!'] as readonly string[],
    pedestrianHorn: [
      '¡Ándale pues, qué prisa!',
      '¡Ya voy, no pites tanto!',
    ] as readonly string[],
    payNSpray: ['¡Limpio y sin estrellas, listo!'] as readonly string[],
    policeMegaphone: [
      '¡Alto ahí, Policía Municipal! ¡Orille el carro!',
      '¡Deténgase de inmediato!',
    ] as readonly string[],
  },

  radioAds: [
    'Radio Kino, mil veinte AM. Refrescos Kiko: la pausa del camino viejo. ¡En Kino Viejo y Hillo!',
    'Oiga, ve: el taller de los Ortega arregla su carro parejo. Avenida del Muelle, Bahía de Kino.',
    'Leña seca del Corredor Carretero: para la estufa de su casa, en Hillo y en Kino.',
    'Abarrotes La Ola: frijol, café y sardinas de la cooperativa. Serio y barato.',
  ] as readonly string[],
} as const;
