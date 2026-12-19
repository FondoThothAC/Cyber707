# World Map — Kino, Hillo and the Corridor

> Coordinate-level map design for Season 1 (1958 layer) and the era-layer
> strategy for later seasons. This is the source of truth for
> `src/config/maps/`. Values are meters; x is east, z is south; y is up.

## 1. Region

- **Bounds:** `x, z ∈ [-800, 800]` (`worldHalfSize = 800`).
- **Land:** roughly 1.45 km × 1.6 km; **sea** occupies the west edge.
- **Kino** is coastal (`x ≈ -590..-300`), **Hillo** inland (`x ≈ 220..520`),
  **Mina La Esperanza** northeast of Hillo (`x ≈ 520..720`, `z ≈ -400..-180`).
- **Corridor** between the towns (`x ≈ -300..220`) with the Camino Viejo,
  fields, arroyo and gas station.
- **Backdrop:** estuary + Isla Alcatraz northwest, desert/cardonal east and
  south, Kino Nuevo dunes north.

Scale check: Kino plaza → Hillo plaza ≈ 810 m; a 40 km/h drive takes ~70 s.
Walking across Kino Viejo takes ~4 minutes.

## 2. Districts

| ID | Bounds (x, z) | Role | 1958 detail |
|---|---|---|---|
| `sea` | x < −610 | Gulf of California | Water plane, swell, boats |
| `playa` | −610..−590 | Beach strip | Sand, palapas, gulls |
| `kino_viejo` | −590..−300, −220..220 | Old town | Hero district, grid streets |
| `malecon` | −620..−580, −120..160 | Pier/cooperative | Hero district |
| `kino_nuevo` | −600..−450, −600..−250 | Dunes/hamlet | Low detail, RV lots |
| `estero` | −800..−520, −800..−300 | Estuary/mangroves | Backdrop, non-playable |
| `puerto` | −560..−360, 300..500 | Port | Warehouses, pier, customs |
| `corredor` | −300..220, −150..300 | Camino Viejo | Drivable, medium detail |
| `campos` | −250..150, 60..350 | Fields/ejido | Medium detail, side jobs |
| `hillo_centro` | 220..520, −180..220 | Company town | Hero district, grid streets |
| `hillo_colonias` | 220..520, 220..420 | Workers' colonia | Low/medium detail |
| `mina` | 520..720, −400..−180 | Mine | Hero district |
| `desierto` | rest | Cardonal/arroyos | Low detail backdrop |

District lookup is a pure function over rectangles/polygons; unit-tested at
boundaries.

## 3. Roads

### 3.1 Kino Viejo grid

| Road | Axis | Coordinate | Width | Notes |
|---|---|---|---|---|
| Avenida Malecón | N–S | x = −590 | 10 | Seafront, no buildings west |
| Calle Principal | N–S | x = −500 | 10 | Plaza west edge |
| Calle del Mercado | N–S | x = −410 | 9 | Plaza east edge |
| Calle Hidalgo | N–S | x = −320 | 9 | East exit to corridor |
| Avenida Juárez | E–W | z = −120 | 9 | North cross street |
| Avenida Central | E–W | z = 0 | 10 | Plaza main street |
| Calle del Puerto | E–W | z = 150 | 9 | South to port |

### 3.2 Hillo grid

| Road | Axis | Coordinate | Width | Notes |
|---|---|---|---|---|
| Calle Real | N–S | x = 300 | 9 | West edge |
| Calle de la Mina | N–S | x = 400 | 10 | Plaza east edge |
| Calle del Ferrocarril | N–S | x = 480 | 9 | Station |
| Avenida Hidalgo | E–W | z = −80 | 10 | North cross street |
| Avenida Plaza | E–W | z = 0 | 10 | Plaza |
| Calle del Mercado | E–W | z = 80 | 9 | Market south |

### 3.3 Corridor and access

| Road | From → To | Width | Surface |
|---|---|---|---|
| Camino Viejo | (−300, 0) → (−180, 20) → (−60, −10) → (60, 10) → (160, 0) → (220, 0) | 9 | Dirt |
| Camino al Puerto | (−320, 60) → (−360, 200) → (−420, 320) | 9 | Dirt |
| Camino a la Mina | (480, −100) → (540, −180) → (580, −260) | 8 | Gravel |
| Calle del Estero | (−450, −120) → (−500, −250) → (−540, −350) | 8 | Sand/dirt |
| Ruta Kino Nuevo | (−500, −120) → (−520, −250) → (−540, −400) | 8 | Sand |

The road graph used by GPS is built from these segments plus intersections.
Roads are data; the renderer derives geometry and the minimap draws the graph.

## 4. Landmarks (Season 1, 12)

| ID | Name | Position | District | Discovery radius |
|---|---|---|---|---|
| `plaza_kino` | Plaza de Kino | (−450, 0) | kino_viejo | 30 |
| `iglesia_san_francisco` | Iglesia de San Francisco | (−450, −40) | kino_viejo | 18 |
| `malecon_kino` | Malecón de Kino | (−600, 40) | malecon | 25 |
| `cooperativa_pesquera` | Cooperativa Pesquera | (−580, 100) | malecon | 20 |
| `mercado_viejo` | Mercado Viejo | (−490, 20) | kino_viejo | 18 |
| `cine_kino` | Cine Kino | (−520, 40) | kino_viejo | 16 |
| `plaza_hillo` | Plaza de Hillo | (360, 0) | hillo_centro | 28 |
| `palacio_municipal` | Palacio Municipal | (360, −50) | hillo_centro | 20 |
| `mina_esperanza` | Mina La Esperanza | (600, −300) | mina | 30 |
| `estacion_hillo` | Estación del Ferrocarril | (500, −40) | hillo_centro | 20 |
| `puente_arroyo` | Puente del Arroyo | (−20, 0) | corredor | 14 |
| `gasolinera_crucero` | Gasolinera El Crucero | (40, 30) | corredor | 16 |

Landmark discovery is a proximity check in simulation, persisted in the save.
Landmarks are also GPS destinations and photo-tour spots.

## 5. Key buildings (1958)

### Kino Viejo

| Building | Position | Footprint | Notes |
|---|---|---|---|
| Abarrotes Ortega | (−430, 30) | 18×14 | Player business, storeroom |
| Cantina La Perla | (−380, −20) | 16×12 | Unlock M3 |
| Taller Ortega | (−360, 60) | 20×16 | Unlock M2 |
| Cine Kino | (−520, 40) | 24×18 | Unlock M8 (shell before) |
| Hotel Marisma | (−540, −60) | 28×24 | Built M8/M12 (shell before) |
| Mercado Viejo | (−490, 20) | 26×20 | Stalls, NPCs |
| Iglesia San Francisco | (−450, −40) | 18×26 | Plaza north |
| Delegación de Kino | (−410, −90) | 16×12 | Police |
| Casa de Rosa y Tomás | (−460, 90) | 14×12 | Safehouse |
| Bodega del puerto | (−450, 360) | 30×20 | M3 |
| Aduana | (−400, 380) | 16×12 | M3 |
| Muelle de pesca | (−640, 40) | pier 80×6 | Fishing minigame |

### Hillo

| Building | Position | Footprint | Notes |
|---|---|---|---|
| Palacio Municipal | (360, −50) | 26×20 | Arellano |
| Iglesia de Hillo | (330, 20) | 16×22 | Plaza west |
| Mercado de Hillo | (390, 30) | 24×18 | Stalls |
| Cantina El Faro | (310, 60) | 14×12 | Side content |
| Hotel de Hillo | (430, 40) | 22×18 | Later upgrade |
| Oficina de la mina | (450, −100) | 18×14 | El Colorado |
| Estación del Ferrocarril | (500, −40) | 30×12 | Ore delivery |
| Colonia minera | (300..380, 140..240) | 8 houses | Workers |

### Mina La Esperanza

| Object | Position | Notes |
|---|---|---|
| Headframe | (600, −300) | Iconic silhouette |
| Ore loader | (620, −260) | Cargo interaction |
| Shaft entrance | (580, −320) | Collapse mission |
| Tailings | (680, −220) | Environmental scar |
| Camp | (550, −200) | Barracks, mess |

### Corridor

| Object | Position | Notes |
|---|---|---|
| Puente del Arroyo | (−20, 0) | M4 repair |
| Gasolinera El Crucero | (40, 30) | Unlock M4 |
| Rancho del ejido | (−80, 180) | M5 |
| Bomba de agua | (20, 200) | M5 |
| Campo de algodón | (−180..−40, 80..220) | Fields |
| Cardonal | east/south edges | Backdrop |

## 6. Spawns

| Spawn | Position | Heading | Use |
|---|---|---|---|
| Player start | (−300, 8, 0) | 0 (east) | New game, facing Kino |
| Player car | (−292, 6, 0) | 0 | 1948 pickup |
| M1 start | (−300, 8, 0) | 0 | Arrival |
| M2 start | (−420, 34, 0) | 90 | Outside abarrotes |
| M3 start | (−380, −16, 0) | 180 | Cantina |
| Police Kino | (−410, −110) | 0 | Patrol |
| Police Hillo | (360, −90) | 0 | Patrol |
| Police Corridor | (40, 0) | 90 | Patrol |

## 7. Traffic and pedestrians

- **Kino loop:** Malecón → Central → Hidalgo → Juárez → Malecón, 2 vehicles.
- **Hillo loop:** Real → Hidalgo → Ferrocarril → Mercado → Real, 2 vehicles.
- **Corridor route:** Kino east exit → Camino Viejo → Hillo west entrance, 1
  truck, 1 bus.
- **Port route:** Kino south → Camino al Puerto → port, 1 truck.
- Pedestrians: plaza, mercado, malecón, Hillo plaza, mine camp. 20–30 total.
- 1958 fleet: `pickup_1948`, `sedan_1950`, `jeep_1952`, `truck_1946`,
  `panga` (docked, non-drivable in VS).

## 8. Water and terrain

- **Sea:** rectangle `x ∈ [−800, −610]`, `z ∈ [−800, 800]`, level y = 0.
- **Estuary:** `x ∈ [−800, −520]`, `z ∈ [−800, −300]`, level y = 0, mangrove
  edges; non-swimmable in VS (invisible wall at the beach).
- **Arroyo:** seasonal channel `x ∈ [−28, −12]`, `z ∈ [0, 350]`, depth −1.5 m,
  bridge deck at y = 1.2 at z=0.
- **Elevation function:** 0 at the sea; 2–4 m across Kino; smooth rise to 8 m
  at the corridor; 12–18 m at Hillo; 30–38 m at the mine; distant hills to the
  east/south. The mine road climbs with a gentle grade.
- **Beach:** sand strip x −610..−590, y 0.2–1.0.
- **Dunes:** Kino Nuevo, low ridges 1–4 m.

## 9. Era layers

The terrain and the 1958 base layer are always present. Later eras add or
replace tagged groups.

| Era | Additions / replacements |
|---|---|
| **1958** | Base: Kino Viejo, Malecón, Hillo Centro, mine, corridor, port shacks, Kino Nuevo hamlet |
| **1970** | Paved Camino Viejo, industrial zone east of Hillo, bigger port, colonias, motel, discoteca |
| **1980** | Marina, hotel strip in Kino Nuevo, arcade, videoclub, paved streets |
| **1990** | Cybercafé, legal casino, highway, port expansion, Hillo towers |
| **2000** | Modern hotel/casino, malecón renovation, sprawl, final landmarks |

Rules:

- Every object has `eraFrom` and optional `eraTo`.
- Replacements are pairs: old mesh `eraTo: '1970'`, new mesh `eraFrom: '1970'`.
- Renderer mounts all groups once; visibility toggles by active era.
- Colliders and traffic routes are also era-tagged where they change.
- The 1958 layer must never show anachronisms (no cybercafé, no modern cars).

## 10. Map data contract

`src/config/maps/kino.ts` exports a `WorldMapConfig` with:

```ts
{
  id: 'kino',
  worldHalfSize: 800,
  districts, landmarks, roads, buildingColliders, propColliders,
  water, playerStart, playerCarSpawn, trafficRoutes, parkedVehicles,
  policeSpawns, getTerrainElevation, getDistrictAt, eraLayers
}
```

Mission waypoints are **not** in the map; each `MissionDef` references POI IDs
defined in `src/config/maps/pois.ts` (landmarks, businesses, safehouses,
garages, docks, mine objects).

## 11. Validation rules (tested)

1. All IDs unique across landmarks, districts, roads, POIs, businesses.
2. Every landmark/POI inside `[-800, 800]`.
3. Every collider inside bounds and not overlapping the player spawn.
4. Player spawn and mission spawns on walkable ground (not water, not inside a
   collider).
5. Road graph connected: Kino plaza ↔ Hillo plaza ↔ mine ↔ port.
6. Every GPS target reachable from the player start.
7. Every mission step POI exists.
8. No 1958 layer object with `eraFrom` later than 1958 visible at start.
9. District lookup covers every land point; no `undefined` district.
10. Traffic routes are closed loops or have valid turnarounds.

## 12. Minimap and GPS

- Minimap draws roads, water, districts and landmarks from the active map.
- North-up by default; rotates with the camera as an option.
- GPS route computed on the road graph (A* or Dijkstra), drawn as a polyline.
- Mission objective marker pulses at the target POI.
- Landmark discovery count uses the **active map** (fixes the legacy
  `CALI_MAP` hardcode).

## 13. Performance notes

- Hero detail: Kino Viejo, Malecón, Hillo Centro, Mina.
- Medium: corridor, port, colonias.
- Low: Kino Nuevo, estuary, desert edges.
- Batch static geometry per district; instance cardón, rocks, fences, lamps.
- Sea/estuary: one plane with a simple shader, no expensive water sim in VS.
- Draw-call budget: < 350 hero district, < 200 backdrop.
- Stream voices/textures only when needed; keep initial payload small.
