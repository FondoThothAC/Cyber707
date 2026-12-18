import { describe, expect, it, vi } from 'vitest';
import {
  VoiceEngine,
  prepareSpokenText,
  selectBestSpanishVoice,
  splitIntoPhrases,
  voiceQualityTier,
  type SpeechSynthesisLike,
  type SpeechUtteranceLike,
  type SpeechVoiceLike,
  type VoiceClipPlayer,
} from '../../../src/audio/voiceEngine';
import { LOCALE_KINO } from '../../../src/config/localeKino';

class MockSpeechSynthesis implements SpeechSynthesisLike {
  public voices: SpeechVoiceLike[];
  public readonly spoken: SpeechUtteranceLike[] = [];
  public readonly speak = vi.fn((utterance: SpeechUtteranceLike) => {
    this.spoken.push({ ...utterance });
  });
  public readonly cancel = vi.fn();

  public constructor(voices: SpeechVoiceLike[] = []) {
    this.voices = voices;
  }

  public getVoices(): readonly SpeechVoiceLike[] {
    return this.voices;
  }
}

function createMockUtterance(text: string): SpeechUtteranceLike {
  return {
    text,
    lang: '',
    rate: 1,
    pitch: 1,
    volume: 1,
    voice: null,
  };
}

describe('selectBestSpanishVoice', () => {
  it('returns null when voices list is empty or has no Spanish voices', () => {
    expect(selectBestSpanishVoice([])).toBeNull();
    expect(
      selectBestSpanishVoice([
        { lang: 'en-US', name: 'Samantha' },
        { lang: 'fr-FR', name: 'Thomas' },
        { lang: 'pt-BR', name: 'Luciana' },
      ]),
    ).toBeNull();
  });

  it('follows locale priority es-MX > es-CO > es-419 > es-US > any es* case-insensitively', () => {
    const esEs: SpeechVoiceLike = { lang: 'es-ES', name: 'Jorge' };
    const esUs: SpeechVoiceLike = { lang: 'es-US', name: 'Carlos' };
    const esMx: SpeechVoiceLike = { lang: 'es-MX', name: 'Juan' };
    const es419: SpeechVoiceLike = { lang: 'ES-419', name: 'Latam Voice' };
    const esCo: SpeechVoiceLike = { lang: 'es_co', name: 'Gonzalo' };

    expect(selectBestSpanishVoice([esEs, esUs, esMx, esCo])).toEqual(esMx);
    expect(selectBestSpanishVoice([esEs, esUs, esMx])).toEqual(esMx);
    expect(selectBestSpanishVoice([esEs, esUs, es419])).toEqual(es419);
    expect(selectBestSpanishVoice([esEs, esUs])).toEqual(esUs);
    expect(selectBestSpanishVoice([{ lang: 'en-US', name: 'Alex' }, esEs])).toEqual(esEs);
  });

  it('prefers female Spanish voice names within the best locale tier when preferFemale is true', () => {
    const coMale: SpeechVoiceLike = { lang: 'es-CO', name: 'Gonzalo' };
    const coFemale: SpeechVoiceLike = { lang: 'es-CO', name: 'Camila' };
    const mxFemale: SpeechVoiceLike = { lang: 'es-MX', name: 'Paulina' };

    // Picks female voice inside es-MX tier
    expect(selectBestSpanishVoice([coMale, coFemale, mxFemale], true)).toEqual(mxFemale);

    // Does not drop down to es-CO even if es-MX only has male voice
    expect(selectBestSpanishVoice([coFemale, { lang: 'es-MX', name: 'Juan' }], true)).toEqual({
      lang: 'es-MX',
      name: 'Juan',
    });

    // Recognizes accented female names (Mónica, Lucía) and generic 'female'
    const esEsMale: SpeechVoiceLike = { lang: 'es-ES', name: 'Jorge' };
    const esEsMonica: SpeechVoiceLike = { lang: 'es-ES', name: 'Mónica' };
    expect(selectBestSpanishVoice([esEsMale, esEsMonica], true)).toEqual(esEsMonica);

    const esMxMale: SpeechVoiceLike = { lang: 'es-MX', name: 'Juan' };
    const esMxGenericFemale: SpeechVoiceLike = { lang: 'es-MX', name: 'Google Spanish Female' };
    expect(selectBestSpanishVoice([esMxMale, esMxGenericFemale], true)).toEqual(esMxGenericFemale);
  });
});

describe('VoiceEngine', () => {
  it('operates as a safe silent no-op when SpeechSynthesis or utterance API is unavailable', () => {
    const headlessEngine = new VoiceEngine({
      synthFactory: () => null,
      utteranceFactory: () => null,
    });

    expect(() => {
      expect(headlessEngine.isEnabled()).toBe(true);
      expect(headlessEngine.isMuted()).toBe(false);
      expect(headlessEngine.speak('¡Quiubo pues!', 'tomas')).toBe(false);
      headlessEngine.setEnabled(false);
      expect(headlessEngine.toggleEnabled()).toBe(true);
      headlessEngine.setMuted(true);
      headlessEngine.dispose();
    }).not.toThrow();

    // Also safe with default browser factories in Node/Vitest environment
    const defaultEngine = new VoiceEngine();
    expect(() => {
      defaultEngine.speak('¡Dale pues!', 'tomas');
      defaultEngine.dispose();
    }).not.toThrow();
  });

  it('applies distinct voice profiles, selects best Spanish voices, and falls back to es-CO lang', () => {
    let now = 10_000;
    const coMale: SpeechVoiceLike = { lang: 'es-CO', name: 'Gonzalo' };
    const coFemale: SpeechVoiceLike = { lang: 'es-CO', name: 'Camila' };
    const synth = new MockSpeechSynthesis([coMale, coFemale]);

    const engine = new VoiceEngine({
      synthFactory: () => synth,
      utteranceFactory: createMockUtterance,
      nowMs: () => now,
    });

    expect(engine.speak('¡Arrancamos por el Bulevar!', 'tomas')).toBe(true);
    const valeriaUtterance = synth.spoken[0];
    expect(valeriaUtterance).toBeDefined();
    expect(valeriaUtterance?.rate).toBeCloseTo(1.02, 2);
    expect(valeriaUtterance?.pitch).toBeCloseTo(1.03, 2);
    expect(valeriaUtterance?.volume).toBeCloseTo(0.92, 2);
    expect(valeriaUtterance?.voice).toEqual(coFemale);
    expect(valeriaUtterance?.lang).toBe('es-CO');

    expect(engine.speak('¡Pilas con la Policía, Rosa!', 'rosa')).toBe(true);
    const mateoUtterance = synth.spoken[1];
    expect(mateoUtterance?.rate).toBeCloseTo(1.03, 2);
    expect(mateoUtterance?.pitch).toBeCloseTo(0.97, 2);
    expect(mateoUtterance?.volume).toBeCloseTo(0.90, 2);

    expect(engine.speak('Misión iniciada.', 'system')).toBe(true);
    const systemUtterance = synth.spoken[2];
    expect(systemUtterance?.rate).toBeCloseTo(1.0, 2);
    expect(systemUtterance?.pitch).toBeCloseTo(1.0, 2);
    expect(systemUtterance?.volume).toBeCloseTo(0.82, 2);

    expect(engine.speak('¡Qué onda, carnal!', 'radio_host')).toBe(true);
    const radioHostUtterance = synth.spoken[3];
    expect(radioHostUtterance?.rate).toBeCloseTo(1.02, 2);
    expect(radioHostUtterance?.pitch).toBeCloseTo(0.99, 2);
    expect(radioHostUtterance?.volume).toBeCloseTo(0.92, 2);
    expect(radioHostUtterance?.voice).toEqual(coMale);

    // Advance past 6000ms mission protection window for police callout
    now += 6000;
    expect(engine.speak('¡Alto ahí, Policía Nacional!', 'police')).toBe(true);
    const policeUtterance = synth.spoken[4];
    expect(policeUtterance?.rate).toBeCloseTo(1.05, 2);
    expect(policeUtterance?.pitch).toBeCloseTo(0.97, 2);
    expect(policeUtterance?.volume).toBeCloseTo(0.94, 2);

    // Empty voice list still populates fallback lang 'es-MX' (after 28000ms police cooldown)
    synth.voices = [];
    now += 28000;
    expect(engine.speak('¡Orille el vehículo!', 'police')).toBe(true);
    const fallbackUtterance = synth.spoken[5];
    expect(fallbackUtterance?.voice).toBeNull();
    expect(fallbackUtterance?.lang).toBe('es-MX');
  });

  it('cycles pedestrian pitch across 5 variations and alternates female voice preference', () => {
    let now = 0;
    const coMale: SpeechVoiceLike = { lang: 'es-CO', name: 'Gonzalo' };
    const coFemale: SpeechVoiceLike = { lang: 'es-CO', name: 'Jimena' };
    const synth = new MockSpeechSynthesis([coMale, coFemale]);

    const engine = new VoiceEngine({
      synthFactory: () => synth,
      utteranceFactory: createMockUtterance,
      nowMs: () => now,
    });

    const expectedPitches = [0.97, 1.03, 1.06, 0.96, 1.01, 0.97];
    const pickedVoices: Array<SpeechVoiceLike | null> = [];

    for (let i = 0; i < expectedPitches.length; i++) {
      expect(engine.speak(`¡Oís, ve, cuidado ${i}!`, 'pedestrian')).toBe(true);
      const u = synth.spoken[i];
      expect(u?.rate).toBeCloseTo(1.04, 2);
      expect(u?.volume).toBeCloseTo(0.78, 2);
      expect(u?.pitch).toBeCloseTo(expectedPitches[i] ?? 1, 2);
      pickedVoices.push(u?.voice ?? null);
      now += 22000;
    }

    // Consecutive pedestrian callouts alternate between female and non-female preference
    for (let i = 1; i < pickedVoices.length; i++) {
      expect(pickedVoices[i]?.name).not.toBe(pickedVoices[i - 1]?.name);
    }
  });

  it('enforces mission priority cancellation, 6000ms protection window, and per-profile callout cooldowns', () => {
    let now = 1000;
    const synth = new MockSpeechSynthesis([{ lang: 'es-CO', name: 'Camila' }]);
    const engine = new VoiceEngine({
      synthFactory: () => synth,
      utteranceFactory: createMockUtterance,
      nowMs: () => now,
    });

    // Empty / whitespace text is ignored
    expect(engine.speak('   ', 'tomas')).toBe(false);
    expect(synth.speak).not.toHaveBeenCalled();

    // Mission dialogue cancels current speech and speaks immediately
    expect(engine.speak('¡Vamos rumbo a Cristo Rey!', 'tomas')).toBe(true);
    expect(synth.cancel).toHaveBeenCalledTimes(1);
    expect(synth.speak).toHaveBeenCalledTimes(1);

    // Callouts within 6000ms of mission dialogue are blocked
    now += 5999;
    expect(engine.speak('¡Oís, ve!', 'pedestrian')).toBe(false);
    expect(engine.speak('¡Alto ahí!', 'police')).toBe(false);
    expect(synth.speak).toHaveBeenCalledTimes(1);

    // At exactly +6000ms, callouts are allowed without calling cancel()
    now += 1;
    expect(engine.speak('¡Qué chimba de carro!', 'pedestrian')).toBe(true);
    expect(synth.cancel).toHaveBeenCalledTimes(1);
    expect(synth.speak).toHaveBeenCalledTimes(2);

    // Pedestrian cooldown is 22000ms; police has its own independent 28000ms cooldown
    now += 1000;
    expect(engine.speak('¡Frena pues!', 'pedestrian')).toBe(false);
    expect(engine.speak('¡Alto ahí, Policía Nacional!', 'police')).toBe(true);
    expect(synth.speak).toHaveBeenCalledTimes(3);

    // Police blocked before 28000ms elapsed; pedestrian allowed at 22000ms
    now += 21000; // total since pedestrian = 22000ms, total since police = 21000ms
    expect(engine.speak('¡Epa, mirá!', 'pedestrian')).toBe(true);
    expect(engine.speak('¡Deténgase!', 'police')).toBe(false);
    expect(synth.speak).toHaveBeenCalledTimes(4);

    // Police allowed once 28000ms elapsed
    now += 7000; // total since police = 28000ms
    expect(engine.speak('¡Deténgase de inmediato!', 'police')).toBe(true);
    expect(synth.speak).toHaveBeenCalledTimes(5);
  });

  it('handles setEnabled, toggleEnabled, setMuted, and dispose with speech cancellation', () => {
    let now = 5000;
    const synth = new MockSpeechSynthesis([{ lang: 'es-CO', name: 'Camila' }]);
    const engine = new VoiceEngine({
      synthFactory: () => synth,
      utteranceFactory: createMockUtterance,
      nowMs: () => now,
    });

    expect(engine.isEnabled()).toBe(true);
    engine.setEnabled(false);
    expect(engine.isEnabled()).toBe(false);
    expect(synth.cancel).toHaveBeenCalledTimes(1);
    expect(engine.speak('Bloqueado', 'tomas')).toBe(false);

    expect(engine.toggleEnabled()).toBe(true);
    expect(engine.isEnabled()).toBe(true);
    expect(engine.speak('Activo', 'tomas')).toBe(true);
    expect(synth.speak).toHaveBeenCalledTimes(1);

    engine.setMuted(true);
    expect(engine.isMuted()).toBe(true);
    expect(synth.cancel).toHaveBeenCalledTimes(3); // 1 from setEnabled(false), 1 from mission speak, 1 from setMuted(true)
    expect(engine.speak('Silenciado', 'tomas')).toBe(false);

    engine.setMuted(false);
    now += 1000;
    expect(engine.speak('Con sonido', 'tomas')).toBe(true);
    expect(synth.speak).toHaveBeenCalledTimes(2);

    engine.dispose();
    expect(synth.cancel).toHaveBeenCalledTimes(5);
    expect(engine.speak('Post dispose', 'tomas')).toBe(false);
  });

  it('supports narrator profile and callout helpers for pedestrianHorn and payNSpray lines with cooldown safety', () => {
    let now = 20_000;
    const synth = new MockSpeechSynthesis([
      { lang: 'es-CO', name: 'Gonzalo' },
      { lang: 'es-CO', name: 'Camila' },
    ]);
    const engine = new VoiceEngine({
      synthFactory: () => synth,
      utteranceFactory: createMockUtterance,
      nowMs: () => now,
    });

    // Narrator profile speaks cleanly with es-CO voice and 12000ms callout cooldown
    expect(engine.speak('¡Salto acrobático coronado en Kino!', 'narrator')).toBe(true);
    expect(synth.spoken[0]?.lang).toBe('es-CO');
    expect(engine.speak('Spam inmediato bloqueado', 'narrator')).toBe(false);

    now += 11999;
    expect(engine.speak('Todavía bloqueado por cooldown', 'narrator')).toBe(false);

    now += 1;
    expect(engine.speak('¡Segundo anuncio habilitado!', 'narrator')).toBe(true);

    // Pedestrian horn reaction cycles through LOCALE_KINO.voiceLines.pedestrianHorn
    expect(engine.speakPedestrianHornReaction()).toBe(true);
    const firstHornText = synth.spoken[synth.spoken.length - 1]?.text ?? '';
    expect(LOCALE_KINO.voiceLines.pedestrianHorn).toContain(firstHornText);
    // Blocked during 22000ms pedestrian cooldown
    expect(engine.speakPedestrianHornReaction()).toBe(false);

    now += 22000;
    expect(engine.speakPedestrianHornReaction()).toBe(true);
    const secondHornText = synth.spoken[synth.spoken.length - 1]?.text ?? '';
    expect(LOCALE_KINO.voiceLines.pedestrianHorn).toContain(secondHornText);
    expect(secondHornText).not.toBe(firstHornText);

    // Pay 'n' Spray callout speaks authentic LOCALE_KINO.voiceLines.payNSpray line
    expect(engine.speakPayNSprayCallout()).toBe(true);
    const sprayText = synth.spoken[synth.spoken.length - 1]?.text ?? '';
    expect(LOCALE_KINO.voiceLines.payNSpray).toContain(sprayText);

    // Empty line array safely returns false
    expect(engine.speakRandomLine([], 'pedestrian')).toBe(false);

    engine.dispose();
  });

  it('falls back to Web Speech when the offline clip manifest has no entry', () => {
    const now = 50_000;
    const synth = new MockSpeechSynthesis([{ lang: 'es-MX', name: 'Paulina' }]);
    const clipPlayer: VoiceClipPlayer = {
      play: vi.fn(() => true),
      stop: vi.fn(),
    };

    const engine = new VoiceEngine({
      synthFactory: () => synth,
      utteranceFactory: createMockUtterance,
      clipPlayer,
      nowMs: () => now,
    });

    expect(engine.speak('¡Quiubo ve!', 'tomas', 'mission', 'm1Intro')).toBe(true);
    expect(clipPlayer.play).not.toHaveBeenCalled();
    expect(synth.speak).toHaveBeenCalledTimes(1);
  });
});

describe('natural voice ranking and delivery', () => {
  const paulina: SpeechVoiceLike = { lang: 'es-MX', name: 'Paulina' };
  const paulinaEnhanced: SpeechVoiceLike = { lang: 'es-MX', name: 'Paulina (Mejorada)' };
  const eddy: SpeechVoiceLike = { lang: 'es-MX', name: 'Eddy (Spanish (Mexico))' };
  const google: SpeechVoiceLike = { lang: 'es-US', name: 'Google español de Estados Unidos', localService: false };
  const salome: SpeechVoiceLike = {
    lang: 'es-CO',
    name: 'Microsoft Salome Online (Natural) - Spanish (Colombia)',
    localService: false,
  };

  it('ranks premium > network (online) > standard > Eloquence and excludes novelty voices', () => {
    expect(voiceQualityTier(paulinaEnhanced)).toBe(0);
    expect(voiceQualityTier(google)).toBe(1);
    expect(voiceQualityTier(paulina)).toBe(2);
    expect(voiceQualityTier(eddy)).toBe(3);
    expect(voiceQualityTier({ lang: 'es-ES', name: 'Bad News' })).toBeNull();
    expect(selectBestSpanishVoice([eddy, paulina, paulinaEnhanced])).toEqual(paulinaEnhanced);
    expect(selectBestSpanishVoice([eddy, paulina])).toEqual(paulina);
    expect(selectBestSpanishVoice([eddy, paulina, google])).toEqual(google);
    expect(selectBestSpanishVoice([paulinaEnhanced, salome])).toEqual(paulinaEnhanced);
    expect(selectBestSpanishVoice([{ lang: 'es-ES', name: 'Bubbles' }])).toBeNull();
  });

  it('prefers local voices over streamed ones when offline', () => {
    expect(selectBestSpanishVoice([google, paulina], undefined, { online: false })).toEqual(paulina);
    expect(selectBestSpanishVoice([salome, eddy], undefined, { online: false })).toEqual(eddy);
  });

  it('cleans HUD copy so the voice reads it naturally', () => {
    expect(prepareSpokenText('[F] ¡Súbete ya! 🚗')).toBe('¡Súbete ya!');
    expect(prepareSpokenText('Te ganaste $600.000 COP, compadre')).toBe('Te ganaste 600 mil pesos, compadre');
    expect(prepareSpokenText('Usa /rewind con #KinoViral')).toBe('Usa rewind con Kino Viral');
  });

  it('splits only long lines into sentence phrases', () => {
    expect(splitIntoPhrases('¡Dale pues!')).toEqual(['¡Dale pues!']);
    const long = 'Primera frase bien larga del parcero sonorense. '.repeat(6).trim();
    const phrases = splitIntoPhrases(long, 100);
    expect(phrases.length).toBeGreaterThan(1);
    expect(phrases.every((p) => p.length <= 100)).toBe(true);
    expect(phrases.join(' ')).toBe(long);
  });

  it('queues one utterance per phrase and reports the voice used', () => {
    const synth = new MockSpeechSynthesis([paulina, eddy]);
    const engine = new VoiceEngine({ synthFactory: () => synth, utteranceFactory: createMockUtterance });
    expect(engine.getLastVoiceName()).toBeNull();
    const long = 'Corre al deportivo de la esquina antes de que llegue la tomba, parce. '.repeat(4).trim();
    expect(engine.speak(long, 'tomas')).toBe(true);
    expect(synth.spoken.length).toBeGreaterThan(1);
    expect(engine.getLastVoiceName()).toBe('Paulina');
  });
});
