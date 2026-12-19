# Ciudad Orbital — prototipo del mini planeta

Mini planeta esférico de 3×3 km (radio 846 m) con 8 biomas, subniveles, NPCs,
naves orbitando y soporte de mando estándar con mapeador de ejes.

## Cómo correrlo

```bash
cd orbital-city
npm install
npm run dev
# http://127.0.0.1:4173
```

## Controles

| Acción | Mando | Teclado |
|---|---|---|
| Mover | Stick izquierdo | WASD |
| Cámara | Stick derecho | Flechas |
| Saltar | A | Espacio |
| Correr | X | Shift |
| Cambiar cámara | Y | C |

El botón **Calibrar mando** guía 4 gestos y guarda el mapeo de ejes en el
navegador (necesario con mandos cuyos sticks no descansan en cero o vienen
invertidos, como el NSW wired controller).

## Qué incluye

- Esfera completa con cuadrícula cubo-esfera: 1,536 celdas.
- 8 biomas por coordenadas esféricas: Centro de neón, Domo de selva
  hidropónica, Reservorio de agua, Jardines elevados, Puerto espacial
  industrial, Desierto de droides, Sector congelado y Sub-ciudad.
- Gravedad radial y movimiento en el plano tangente.
- Subniveles: cascarón inferior con torres propias y pozos con elevador
  (mantén saltar dentro del pozo para subir).
- NPCs caminando, naves en órbitas, texturas procedurales de fachada y suelo.
- Cámara en tercera y primera persona.

## Estructura

```
orbital-city/
  index.html
  src/
    orbitalCity.ts      # generador puro (biomas, celdas, subniveles)
    sphericalNav.ts     # matemática esférica + lectura de mando
    padMapper.ts        # calibración y persistencia del mapeo de ejes
    orbitalScene.ts     # escena Three.js (edificios, naves, NPCs, subnivel)
    orbitalTextures.ts  # texturas procedurales (canvas)
    orbitalMain.ts      # juego: jugador, cámara, entrada, HUD
```
