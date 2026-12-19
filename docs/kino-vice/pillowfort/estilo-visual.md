# KINO VICE: Ciudad Orbital — guía de estilo visual

Mundo cyberpunk denso tipo Coruscant sobre un **mini planeta esférico** (3×3 km,
radio 846 m). Cámara en tercera persona, gravedad radial (caminas alrededor de
la esfera), mando estándar.

## Los 8 biomas (paleta oficial)

| Bioma | Suelo | Edificios | Acento | Neón |
|---|---|---|---|---|
| Centro de neón | `#2b2733` | `#4a4258` | `#ff2e93` | `#00f0ff` |
| Domo de selva hidropónica | `#1f4d2a` | `#3d6b3f` | `#8bc34a` | `#7cffb2` |
| Reservorio de agua | `#1b4a63` | `#3d7089` | `#4fc3f7` | `#40e0ff` |
| Jardines elevados | `#35502e` | `#5f7a52` | `#c5e1a4` | `#a8ff8f` |
| Puerto espacial industrial | `#3b3a38` | `#6b665e` | `#ffb300` | `#ffd54f` |
| Desierto de droides | `#8a6a3f` | `#a88453` | `#e0b96b` | `#ffe082` |
| Sector congelado | `#9fb6c6` | `#c4d4e0` | `#82e9ff` | `#9ffcff` |
| Sub-ciudad | `#211d24` | `#3a3140` | `#b388ff` | `#ff8a65` |

## Reglas de estilo

- **Neón sobre oscuro**: fondo casi negro (`#05050d`), ventanas encendidas en
  amarillo (`#ffd86b`) y cian (`#7cfcff`), tiras de neón con el color del bioma.
- **Formas en bloque**: torres rectangulares, plataformas, pasarelas; nada orgánico
  salvo la vegetación del domo y los jardines.
- **Curvatura visible**: el horizonte se curva a pocos metros; el cielo es espacio
  con estrellas y un planeta lejano violeta.
- **Paleta por sector**: cada bioma usa sus 4 colores de la tabla; mezclar dos
  paletas solo en las fronteras.
- **Subniveles**: la sub-ciudad está 30 m por debajo; la selva 8 m arriba.

## Referencias (capturas reales del prototipo)

- `docs/kino-vice/evidence/orbital/neon.png`
- `docs/kino-vice/evidence/orbital/jungle.png`
- `docs/kino-vice/evidence/orbital/frozen.png`
- `docs/kino-vice/evidence/orbital/undercity.png`

## Datos del prototipo

- 1,536 celdas, 3,275 edificios, 1,565 NPCs, 12 carriles de naves.
- Controles: stick izquierdo mover, derecho cámara, A saltar, X correr, Y cámara.
