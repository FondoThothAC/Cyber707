# Prompt para Google AI Studio (copiar y pegar)

> Pega este prompt en AI Studio junto con `estilo-visual.md` y `biomas.json`.
> Pídele los gráficos como código (SVG / canvas / shaders) para poder guardarlos.

---

Genera el **paquete de gráficos** para KINO VICE: Ciudad Orbital, un juego 3D
cyberpunk sobre un mini planeta esférico (radio 846 m). La paleta oficial de los
8 biomas está en `biomas.json` / `estilo-visual.md`: úsala exactamente.

Necesito, para cada uno de los 8 biomas (neon, jungle, water, gardens, spaceport,
dunes, frozen, undercity):

1. **Ícono SVG** del bioma (64×64) con el color de acento y el neón del bioma.
2. **Textura de fachada** para torres: código HTML+canvas 128×128 con rejilla de
   ventanas, algunas encendidas en `#ffd86b` y otras en `#7cfcff`, y su mapa
   emisivo (solo las ventanas encendidas).
3. **Textura de suelo** 256×256: paneles tecnológicos con líneas y puntos de
   circuito, en tonos oscuros del bioma.
4. **Tira de neón**: gradiente CSS/SVG del color neón con glow.
5. **Fondo de cielo espacial**: shader GLSL (o SVG) con estrellas, un planeta
   lejano violeta y sombra de la esfera.

Además:
6. **Sprites de NPC** (32×32, 4 direcciones) y **silueta de nave** (SVG) con
   estela de motor.
7. **HUD**: marco de panel cyberpunk, barra de velocidad y chip del nombre del
   bioma, en SVG.

Formato de salida: cada gráfico como archivo de texto separado (SVG completo o
código canvas listo para ejecutar en el navegador), con nombre `bioma_recurso`
(ej. `neon_fachada.js`, `frozen_icono.svg`). Estilo: bloques limpios, saturado,
legible a tamaño pequeño.
