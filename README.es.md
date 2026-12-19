<div align="center">

# KINO VICE

### Crimen, negocios y familia en Bahía de Kino, Sonora · 1958–2009

**Juego 3D de mundo abierto para el navegador, 100% offline.**<br/>
De un abarrotes en quiebra a un imperio familiar, a lo largo de cinco décadas de
sol, polvo, mar y ambición sonorense.

</div>

---

> **Estado: pre-alfa.** El repositorio contiene el motor MIT reutilizado y la
> documentación de diseño. El contenido de Kino/Hillo, las misiones y el arte de
> los 50 se están construyendo en el vertical slice. El juego todavía arranca con
> el contenido heredado de Cali hasta completar la Fase 1. Ver
> [`HANDOFF.md`](./HANDOFF.md).

## ¿Qué es KINO VICE?

KINO VICE es un juego de mundo abierto en tercera persona, para un jugador,
ambientado en **Bahía de Kino** y la ciudad ficticia de **Hillo**, Sonora,
México. Sigues a la **familia Ortega** de 1958 a 2009: pesca, minería, acarreos,
un abarrotes, una cantina, un cine, un hotel y, con el tiempo, un imperio.

- **Una misión por año.** 52 misiones en cinco temporadas, con libre
  exploración entre ellas.
- **Construye negocios.** Compra propiedades, elige proveedores, surte, fija
  precios, contrata personal y enfréntate a robos e inspecciones.
- **Trabaja el mundo.** Pesca, encargos, carreras, lotería, derrapes, casino y
  tours fotográficos.
- **Vive las décadas.** Kino y Hillo cambian con cada época: las calles de
  tierra se pavimentan, el puerto crece, llega la marina, abre el casino.
- **Juega sin conexión.** Assets locales, guardado local, sin cuenta ni
  telemetría.

## La saga

| Temporada | Años | Misiones | Tema |
|---|---|---|---|
| **1** | 1958–1969 | 12 | Llegada, mina, puerto, primer imperio |
| **2** | 1970–1979 | 10 | Auge agrícola e industrial |
| **3** | 1980–1989 | 10 | Turismo, marina, crisis de deuda |
| **4** | 1990–1999 | 10 | Cybercafé, TLC, expansión de Hillo |
| **5** | 2000–2009 | 10 | Casino/hotel, desarrollo, final |

## Primera build — vertical slice

**1958–1960 · Kino Viejo + Malecón + Hillo Centro + Mina + Camino Viejo**

- 3 misiones: *Llegada a Kino*, *La mina*, *El puerto*.
- 2 negocios: abarrotes y taller.
- 3 minijuegos: pesca, carrera y encargos.
- Mapa continuo de 1.6 × 1.6 km, 12 lugares, flota de los 50 y UI de libreta.
- Misiones por datos, tick económico, capas de época y guardado local versionado.

Alcance completo en [`docs/kino-vice/spec.md`](./docs/kino-vice/spec.md).

## Inicio rápido

```bash
npm install
npm run dev -- --port 4173
# abrir http://localhost:4173
```

Pruebas:

```bash
npm run typecheck
npm run lint
npm test
npm run build
npx playwright test --config=tests/e2e/playwright.config.mjs
```

## Documentación

- [`HANDOFF.md`](./HANDOFF.md) — estado, comandos y siguiente tarea.
- [`context/memory/MEMORY.md`](./context/memory/MEMORY.md) — memoria entre chats.
- [`docs/kino-vice/spec.md`](./docs/kino-vice/spec.md) — especificación.
- [`docs/kino-vice/PLAN.md`](./docs/kino-vice/PLAN.md) — fases y metas.
- [`docs/kino-vice/season-1-bible.md`](./docs/kino-vice/season-1-bible.md) — historia.
- [`docs/kino-vice/world-map.md`](./docs/kino-vice/world-map.md) — mapa.
- [`docs/kino-vice/economy.md`](./docs/kino-vice/economy.md) — economía.
- [`docs/kino-vice/test-matrix.md`](./docs/kino-vice/test-matrix.md) — TDD.

## Linaje y licencia

KINO VICE se construye sobre el motor MIT de
[`jggomez/gta-cali-learn-claude`](https://github.com/jggomez/gta-cali-learn-claude).
El contenido de Cali/CDMX y la capa educativa de Claude/DevHack se están
eliminando; el linaje del motor se acredita aquí y en [`LICENSE`](./LICENSE).

- **Código:** MIT, con el aviso de copyright original.
- **Assets:** MIT, Apache-2.0, CC0 o dominio público. Ver
  [`public/ASSETS_LICENSE.md`](./public/ASSETS_LICENSE.md).
- **Sin afiliación** con Rockstar Games ni con ninguna otra editorial. No se usan
  assets, música ni marcas de terceros.

## Contribuir

Lee [`AGENTS.md`](./AGENTS.md) y [`CONTRIBUTING.md`](./CONTRIBUTING.md). Trabaja
en ramas `feat/<slug>`, commits convencionales, pruebas primero y nunca en `main`.
