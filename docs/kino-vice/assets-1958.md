# KINO VICE — Catálogo de Assets 1958 (Vertical Slice)

> **Presupuesto global:** `< 100,000` triángulos visibles por frame para sostener **60 fps** en navegador.
> **Formato 3D:** `.glb` con compresión Draco (`public/draco/`) para modelos héroe; geometría procedural para bloques secundarios y flota base.
> **Texturas:** CC0 1K PBR (`public/textures/`), 100% offline.

## 1. Estructuras y Landmarks (Kino Viejo & Hillo)

| ID | Nombre | Distrito | Tipo | Presupuesto (tris) | Prioridad |
|---|---|---|---|---|---|
| `kino_muelle` | Muelle de Kino Viejo | Muelle | GLB (Blender) | 4k–8k | Alta |
| `casa_ortega` | Casa Ortega (Hideout) | Kino Viejo | GLB / Procedural | 3k–6k | Alta |
| `abarrotes_ortega` | Abarrotes Ortega | Kino Viejo | Procedural + PBR | 1k–3k | Alta |
| `taller_kino` | Taller Mecánico Kino | Kino Viejo | Procedural + PBR | 2k–4k | Alta |
| `cantina_mar` | Cantina del Mar | Kino Viejo | Procedural + PBR | 1k–3k | Media |
| `mina_hillo` | Distrito Minero de Hillo | Hillo Mina | GLB (Blender) | 6k–12k | Alta |

## 2. Vehículos y Embarcaciones (1958–1960)

| ID | Nombre | Tipo | Presupuesto (tris) | Prioridad |
|---|---|---|---|---|
| `pickup_58` | Pick-up Sonora 58 | Procedural / GLB | 5k–10k | Alta |
| `sedan_58` | Sedán Costero 58 | Procedural | 4k–8k | Alta |
| `willys_58` | Willys Minero | Procedural | 4k–8k | Alta |
| `patrulla_58` | Patrulla Sonora 58 | Procedural | 4k–8k | Alta |
| `panga_58` | Lancha / Panga Pesquera | GLB (Blender) | 3k–6k | Alta (minijuego pesca) |

## 3. Personajes y NPCs

| ID | Rol | Tipo | Presupuesto (tris) | Prioridad |
|---|---|---|---|---|
| `ortega_prota` | Protagonista Ortega (1958) | GLB rigged | 8k–15k | Alta |
| `npc_pescador` | Pescador de Kino | GLB / variante | 5k–10k | Media |
| `npc_minero` | Minero de Hillo | GLB / variante | 5k–10k | Media |
| `npc_policia_58` | Policía Municipal 58 | GLB / variante | 5k–10k | Alta |

## 4. Texturas PBR 1K (Sonora 1958)

- `sand_kino_1k`: arena costera clara (albedo, normal, roughness).
- `adobe_sonora_1k`: muro de adobe/encalado cálido.
- `wood_pier_1k`: madera desgastada por salitre para el muelle y panga.
- `corrugated_rust_1k`: lámina acanalada/oxidada para taller y mina de Hillo.
- `asphalt_desert_1k`: asfalto seco con polvo en bordes para el corredor.
