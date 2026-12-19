/**
 * Active player-facing locale for KINO VICE. Spanish copy lives in `localeEs.ts`, English in
 * `localeEn.ts`, and in-world city/advertising copy (always Spanish) in `localeCity.ts`.
 * Every consumer imports `LOCALE_KINO` from here.
 */

import { ACTIVE_LANGUAGE } from './language';
import { LOCALE_KINO_EN } from './localeEn';
import { LOCALE_KINO_ES, type LocaleKinoShape } from './localeEs';

export type { ControlHintItem, GaragePaintPreset, LocaleKinoShape, MissionCopy } from './localeEs';
export { LOCALE_KINO_ES } from './localeEs';
export { ACTIVE_LANGUAGE } from './language';

export const LOCALE_KINO: LocaleKinoShape = ACTIVE_LANGUAGE === 'en' ? LOCALE_KINO_EN : LOCALE_KINO_ES;
