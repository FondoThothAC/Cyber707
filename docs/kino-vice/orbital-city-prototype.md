# Ciudad Orbital — prototipo jugable

Mini planeta de 3×3 km (9 km², r = 846 m) con 8 biomas, jugador en tercera persona
con gravedad radial, NPCs que caminan por la superficie, naves orbitando y soporte
de gamepad estándar.

## Cómo abrirlo

```
npm run dev -- --port 4173
# http://127.0.0.1:4173/tools/orbital.html
```

## Controles

| Acción | Mando (mapeo estándar) | Teclado |
|---|---|---|
| Mover | Stick izquierdo | WASD |
| Cámara | Stick derecho | Flechas |
| Saltar | A (botón 0) | Espacio |
| Correr | X (botón 2) | Shift |

El punto neutro del mando se calibra al iniciar (algunos mandos, como el NSW
wired controller, no descansan en 0). El HUD indica si el mando fue detectado.

## Qué incluye

- **Esfera completa** con cuadrícula cubo-esfera: 1,536 celdas, 3,275 edificios
  instanciados, 1,565 NPCs, 12 carriles de naves, árboles y neones.
- **Texturas procedurales** (canvas, sin assets externos): fachadas con ventanas
  encendidas (mapa emisivo) y suelo de paneles tecnológicos.
- **Subniveles por bioma**: la sub-ciudad se hunde 30 m, la selva sube 8 m, el
  agua baja 6 m, los jardines suben 6 m; el jugador cae o trepa al cruzar.
- **Mapeador de mando**: botón "Calibrar mando" guía 4 gestos (stick izquierdo
  derecha/arriba, stick derecho derecha/arriba), detecta eje y signo, y guarda el
  mapeo en localStorage. Corrige sticks invertidos o con ejes raros.
- **Dos cámaras**: tercera persona (por defecto) y primera persona con
  <kbd>C</kbd> o botón Y del mando; el stick derecho controla giro y altura.
- **8 biomas** por coordenadas esféricas (casquetes + 6 sectores de 60°):
  Centro de neón, Domo de selva hidropónica, Reservorio de agua, Jardines
  elevados, Puerto espacial industrial, Desierto de droides, Sector congelado
  y Sub-ciudad.
- **Física esférica**: gravedad radial, movimiento en el plano tangente y
  reproyección a la esfera; salto con velocidad vertical.
- **Horizonte natural**: el propio planeta oculta lo que queda al otro lado
  (depth buffer), sin niebla ni recortes manuales.
- HUD con bioma actual, velocidad y estado del mando.

## Evidencia

`docs/kino-vice/evidence/orbital/`: capturas de neón, selva, congelado y
sub-ciudad.

## Pendiente (siguiente fase)

- Integrarlo como mapa seleccionable en el menú del juego principal.
- Sub-ciudad y núcleo interior (capas bajo la superficie).
- Campos de fuerza entre capas y naves jugables.
- Carreras: autos en superficie → naves exterior → naves al núcleo.
