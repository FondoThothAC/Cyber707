/**
 * Application entry point for KINO VICE (Bahía de Kino & Hillo, Sonora).
 * Mounts the Desierto y Mar design system and starts the GameApp composition root.
 */

import './styles/theme.css';
import './styles/kinoTheme.css';
import { GameApp } from './game/gameApp';
import { ACTIVE_LANGUAGE } from './config/language';

function bootstrap(): void {
  document.documentElement.lang = ACTIVE_LANGUAGE === 'en' ? 'en' : 'es-MX';
  const canvas = document.getElementById('game-canvas');
  const hudRoot = document.getElementById('hud-root');

  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error('Expected #game-canvas element to be an HTMLCanvasElement.');
  }
  if (!(hudRoot instanceof HTMLElement)) {
    throw new Error('Expected #hud-root element to be an HTMLElement.');
  }

  const app = new GameApp(canvas, hudRoot);
  app.start();

  const cleanup = (): void => {
    app.dispose();
  };

  window.addEventListener('pagehide', cleanup, { once: true });
}

bootstrap();

// Offline install support (adopted from the OpenCity approach): production only, never in dev/tests.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      // Offline caching is a progressive enhancement; the game runs without it.
    });
  });
}
