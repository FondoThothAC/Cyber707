# Economy Framework — KINO VICE

> Pure, deterministic business simulation for the vertical slice and all later
> eras. Lives in `src/economy/`; no `three`, no DOM, no network.

## 1. Goals

- One framework for every business: abarrotes, taller, cantina, gasolinera,
  cine, hotel, game room, and later discoteca, cybercafé, casino, marina.
- Readable to the player: a daily ledger with revenue, costs, wages and events.
- Testable: deterministic tick, injectable RNG, no floating-point surprises.
- Era-aware: a business is available only within its era window.
- Save-safe: every state field is serializable and versioned.

## 2. Core types

```ts
export type BusinessKind =
  | 'abarrotes' | 'taller' | 'cantina' | 'gasolinera'
  | 'cine' | 'hotel' | 'sala_juego'
  | 'discoteca' | 'marisqueria' | 'motel'
  | 'videoclub' | 'arcade' | 'cybercafe' | 'casino' | 'marina';

export interface BusinessDef {
  readonly id: BusinessDefId;
  readonly kind: BusinessKind;
  readonly nameKey: string;
  readonly propertyId: PropertyId;
  readonly purchasePrice: number;
  readonly eraFrom: EraId;
  readonly eraTo?: EraId;
  readonly maxLevel: number;
  readonly products: readonly ProductDef[];
  readonly suppliers: readonly SupplierDef[];
  readonly staffSlots: number;
  readonly baseDailyDemand: number;
  readonly baseWage: number;
  readonly upgradeCosts: readonly number[];
  readonly securityCost: number;
}

export interface ProductDef {
  readonly id: ProductId;
  readonly nameKey: string;
  readonly baseCost: number;
  readonly basePrice: number;
  readonly baseDemand: number;
  readonly perishable?: boolean;
}

export interface SupplierDef {
  readonly id: SupplierId;
  readonly nameKey: string;
  readonly costMultiplier: number;
  readonly reliability: number; // 0..1
  readonly minOrder: number;
  readonly leadDays: number;
}
```

```ts
export interface BusinessState {
  readonly id: BusinessId;
  readonly defId: BusinessDefId;
  readonly owned: boolean;
  readonly level: number;
  readonly stock: Readonly<Record<ProductId, number>>;
  readonly priceMultiplier: number;      // 0.75..1.50
  readonly staff: readonly StaffState[];
  readonly supplierId: SupplierId | null;
  readonly reputation: number;           // 0..100
  readonly security: number;             // 0..100
  readonly lastTickDay: number;
  readonly pendingDeliveries: readonly PendingDelivery[];
}

export interface StaffState {
  readonly id: string;
  readonly nameKey: string;
  readonly role: 'clerk' | 'mechanic' | 'cook' | 'guard' | 'manager';
  readonly wage: number;
  readonly skill: number; // 1..5
  readonly morale: number; // 0..100
}

export interface PendingDelivery {
  readonly orderId: string;
  readonly supplierId: SupplierId;
  readonly productId: ProductId;
  readonly quantity: number;
  readonly unitCost: number;
  readonly arrivesDay: number;
}
```

```ts
export interface EconomyState {
  readonly cash: number;
  readonly day: number;                          // days since 1958-01-01
  readonly businesses: readonly BusinessState[];
  readonly properties: readonly PropertyState[];
  readonly ledger: readonly LedgerEntry[];       // capped ring buffer, e.g. 120
}

export interface LedgerEntry {
  readonly day: number;
  readonly businessId: BusinessId | null;
  readonly kind: 'sale' | 'purchase' | 'wage' | 'supplier' | 'event' | 'reward';
  readonly amount: number;                       // signed pesos
  readonly noteKey: string;
}
```

## 3. Commands (pure functions)

Each command takes state + input and returns `Result<{ state, ledger }>`:

| Command | Effect |
|---|---|
| `buyBusiness(state, defId, price)` | Deduct cash, create owned state, ledger entry |
| `orderStock(state, businessId, productId, qty)` | Pay supplier, create pending delivery |
| `receiveDeliveries(state, day)` | Move arrived orders into stock |
| `setPrice(state, businessId, multiplier)` | Clamp 0.75..1.50, update state |
| `hireStaff(state, businessId, candidate)` | Add staff, pay signing cost |
| `fireStaff(state, businessId, staffId)` | Remove staff, morale hit |
| `setSupplier(state, businessId, supplierId)` | Switch contract, lead time applies |
| `upgradeBusiness(state, businessId)` | Pay cost, level++, capacity/demand up |
| `setSecurity(state, businessId, level)` | Pay daily cost, reduce robbery chance |

All commands validate: ownership, era, cash, stock limits, staff slots, level
cap. Failures return a typed error (`'not_owned' | 'insufficient_cash' |
'era_locked' | 'invalid_quantity' | ...`); no exceptions for gameplay errors.

## 4. Daily tick

Called once per in-game day at 06:00, or directly in tests.

```
for each owned business:
  receive deliveries whose arrivesDay <= day
  demand = baseDemand * levelFactor * priceFactor * stockFactor
           * reputationFactor * seasonFactor * eraFactor * rng(0.85..1.15)
  unitsSold = min(demand, stock[product])
  revenue = unitsSold * basePrice * priceMultiplier
  cogs = unitsSold * baseCost
  wages = sum(staff.wage)
  securityCost = security > 0 ? def.securityCost * security / 100 : 0
  event = rollEvent(business, rng)
  apply event modifiers (robbery, inspection, strike, tourist boom)
  profit = revenue - cogs - wages - securityCost - eventCost
  cash += profit
  stock -= unitsSold
  reputation += f(service level, stockouts, price)
  append ledger entry (one per business per day)
```

### Determinism

- `tick(state, day, rng)` must be pure. `rng` is a seeded function.
- Iteration order is the `businesses` array order, stable.
- No `Date.now()`, no `Math.random()`, no locale-dependent formatting.
- Money is integer pesos. Round half-up at the ledger boundary only.

### Demand factors

| Factor | Range | Rule |
|---|---|---|
| Level | 1.0–1.8 | `1 + 0.2 * (level - 1)` |
| Price | 0.4–1.4 | `clamp(1.25 - 0.9 * (multiplier - 0.75), 0.4, 1.4)` |
| Stock | 0.3–1.0 | `stock > demand ? 1 : 0.3 + 0.7 * stock / demand` |
| Reputation | 0.6–1.3 | `0.6 + 0.7 * reputation / 100` |
| Season | 0.9–1.2 | Fields: harvest; tourism: summer |
| Era | 0.8–1.5 | Later eras have more demand |
| RNG | 0.85–1.15 | Seeded variance |

### Events

| Event | Chance | Effect |
|---|---|---|
| Robbery | `0.04 * (1 - security/150)` | Lose cash + stock; reputation −5 |
| Inspection | 0.03 | Fine if price > 1.35 or no supplier |
| Supplier delay | `1 - reliability` | Delivery arrives +1 day |
| Tourist boom | 0.05 (coastal, 1980+) | +30% demand that day |
| Strike | 0.02 (mine era) | Wages +20%, demand −20% |
| Blackout | 0.02 (1960+) | Lose perishables, reputation −2 |

Events are data-driven (`src/economy/events.ts`) and logged with a note key for
the HUD.

## 5. Vertical slice businesses

### 5.1 Abarrotes Ortega

| Field | Value |
|---|---|
| Purchase price | $600 |
| Max level | 3 |
| Products | harina, aceite, café, conservas, refrescos |
| Suppliers | Proveedora del Valle (cheap, 0.9 reliability), Marisma Import (fast, expensive) |
| Staff slots | 1 (+ Rosa free until first hire) |
| Base daily demand | 14 units total |
| Base wage | $3/day |
| Upgrade costs | $250, $600 |
| Security cost | $2/day per 25 points |

Starting stock: 10 units total (from M1 purchase). Player orders 20 units for
~$120. Daily revenue at base price ≈ $25–35; profit ≈ $12–20. Payback ~30–45
in-game days. Tuning target: never a money printer, never a trap.

### 5.2 Taller Ortega

| Field | Value |
|---|---|
| Purchase price | $900 |
| Max level | 3 |
| Services | repair, tire, battery (parts as products) |
| Suppliers | Refacciones del Norte, Marisma Import |
| Staff slots | 1 mechanic |
| Base daily demand | 4 jobs |
| Base wage | $5/day |
| Upgrade costs | $400, $900 |
| Perk | Player vehicle repairs free at level 1; 50% faster at level 2 |

The taller is a service business: demand is jobs, not units. Internally it uses
the same product model with `service` products (repair kit, tire, battery).

## 6. Season 1 full catalog (not all in VS)

| Business | Price | Unlock | Notes |
|---|---|---|---|
| Abarrotes | $600 | M1 | VS |
| Taller | $900 | M2 | VS |
| Cantina | $1,200 | M3 | Drinks, fights, reputation |
| Gasolinera | $1,800 | M4 | Fuel + service, road traffic |
| Sala de juego | $2,500 | M6 | Lottery/cards, police heat |
| Cine | $3,500 | M8 | Screenings, events |
| Hotel | $8,000 | M12 | Rooms, tourists, staff |

## 7. Property model

```ts
export interface PropertyState {
  readonly id: PropertyId;
  readonly owned: boolean;
  readonly businessId: BusinessId | null;
  readonly upgradeLevel: number;
}
```

Properties are the physical buildings; businesses are the operations inside.
A property can be owned without a business (safehouse, warehouse) and a
business can be sold/closed while keeping the property.

## 8. Clock integration

- 1 in-game day = 8 real minutes of active play (480 s).
- Menus, pause, cutscenes and loading do not advance the clock.
- Day tick at 06:00; autosave after the tick.
- Mission completion sets the year to `mission.year + 1` and advances the era
  if a season boundary is crossed.
- Tests call `tick(state, day, rng)` directly; no waiting.

## 9. HUD and UI

- HUD: cash, date, business count, wanted level.
- Business overlay (paper ledger in 1958):
  - **Resumen:** today/yesterday revenue, costs, profit, reputation.
  - **Inventario:** stock per product, days remaining, order button.
  - **Personal:** staff, wage, morale, hire/fire.
  - **Proveedor:** supplier cards with cost/reliability/lead time.
  - **Precios:** slider 0.75–1.50 with demand preview.
  - **Seguridad:** security level, daily cost, robbery risk.
- All labels from locale files; numbers use `Intl.NumberFormat('es-MX')` with
  peso sign and tabular figures.
- Empty/error states: no supplier, no stock, insufficient cash, era locked.

## 10. Tests (TDD)

### Unit

1. Buy business deducts cash and marks owned; cannot buy twice.
2. Buy fails with insufficient cash; state unchanged.
3. Order stock creates pending delivery, deducts cash, respects min order.
4. Delivery arrives on `arrivesDay`, not before.
5. Price clamp at 0.75/1.50; demand preview monotonic.
6. Hire respects slots; fire removes staff; wages sum correctly.
7. Daily tick: revenue, cogs, wages, security, profit balance.
8. Stock cannot go negative; sales capped by stock.
9. Reputation rises with service, falls with stockouts/high prices.
10. Robbery event reduces cash/stock and logs once.
11. 30-day simulation is deterministic for a fixed seed.
12. No NaN/Infinity/negative cash in 365-day fuzz run.
13. Era gating: abarrotes available 1958; cybercafé not.
14. Ledger ring buffer caps and keeps newest entries.
15. Serialization round-trip preserves state.

### Integration

- M1 flow: buy abarrotes → order → deliver → tick 7 days → cash increases.
- Save/load mid-business-day → tick continues correctly.
- Event → HUD ledger entry visible.

### E2E

- Buy abarrotes in M1, stock it, advance one day, see ledger profit.
- Insufficient cash path shows error, no state change.

## 11. Balance targets

- First business pays back in 30–45 in-game days.
- A player who only does missions can afford the taller by M2's end.
- A player who ignores the business is never soft-locked; missions pay enough.
- Daily profit at max level ≈ 3–5× base, not exponential.
- Money sinks: vehicle repairs, bribes, staff wages, property upgrades, story
  choices.
- No idle/AFK income: days advance only during active play.
