# Prompt para Google AI Studio — juego tipo GTA en el mundo KINO VICE

> Pega este prompt en AI Studio (modo Build), adjunta `biomas.json` y
> `estilo-visual.md` si quieres que respete la paleta de la Ciudad Orbital.

---

Actúa como un desarrollador de videojuegos senior. Genera un **prototipo jugable** de KINO VICE: un juego de mundo abierto 3D estilo GTA ambientado en Sonora, México, en 1958, con un DLC cyberpunk espacial.

## Mundo y ambientación
- Sonora 1958: desierto de cardones, Mar de Cortés, casas de adobe de una o dos plantas, autos clásicos, palmeras.
- Zonas conectadas: Bahía de Kino (pueblo pesquero), corredor carretero, ciudad de Hermosillo y CDMX (más densa, edificios altos).
- DLC "Ciudad Orbital": mini planeta esférico cyberpunk con 8 biomas (neón, selva hidropónica, agua, jardines, puerto espacial, desierto de droides, congelado, sub-ciudad). Su paleta está en `biomas.json` (adjunto).
- Todo es ficticio y original: NO uses assets, nombres ni mapas de GTA/Rockstar ni de otros juegos.

## Juego
- Tercera persona: caminar, correr, saltar; cámaras tercera/primera persona con C.
- Vehículos: acércate y [F] para entrar/salir, conducción arcade, autos estacionados y tráfico.
- NPCs peatones en las banquetas.
- Policía: nivel de búsqueda de 5 estrellas; estrellas suben si atropellas o disparas; se pierden escapando.
- Misiones cortas (al menos 3): una entrega, una persecución y una carrera.
- Economía simple: dinero en pesos, comprar un negocio o un auto.
- HUD estilo 1958: fondo papel, tipografía tipo máquina de escribir, minimapa, estrellas de búsqueda, velocidad, arma, radio con estaciones.

## Controles
- Mando estándar (mapeo W3C): stick izquierdo mover, derecho cámara, A saltar, X correr, botón F interactuar.
- Teclado: WASD, flechas, espacio, shift, F, C, R (radio), Esc.
- Incluye un mapeador de mando: botón "Calibrar mando" que detecte eje y signo de cada stick y guarde el mapeo en localStorage (los mandos NSW wired descansan en ejes distintos de 0).

## Técnico
- Web, un solo `index.html` autocontenido o estructura mínima clara.
- Three.js (import map o CDN permitido en el prototipo) para el 3D.
- Texturas procedurales con canvas (sin imágenes externas).
- Sin backend, sin telemetría: funciona offline.
- Código en TypeScript o JavaScript moderno, comentado en español, con nombres en inglés.

## Entregable
1. El código completo del prototipo.
2. Instrucciones para correrlo.
3. Una lista breve de lo que dejaste fuera y cómo se integraría después (misiones encadenadas, guardado, más zonas).
