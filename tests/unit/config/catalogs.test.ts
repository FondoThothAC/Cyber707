import { describe, expect, it } from 'vitest';
import {
  getPlayableCharacters,
  KINO_CHARACTER_CATALOG,
} from '../../../src/config/catalog/charactersCatalog';
import {
  getTransportsByCategory,
  KINO_TRANSPORT_CATALOG,
} from '../../../src/config/catalog/vehiclesCatalog';

describe('KINO 1958 Transport & Character Catalogs', () => {
  it('includes cars, trucks, motorcycles, horses/donkeys, wooden carts, boats, and the Hillo train', () => {
    expect(getTransportsByCategory('car').length).toBeGreaterThanOrEqual(3);
    expect(getTransportsByCategory('truck').length).toBeGreaterThanOrEqual(2);
    expect(getTransportsByCategory('motorcycle').length).toBeGreaterThanOrEqual(2);
    expect(getTransportsByCategory('animal').length).toBeGreaterThanOrEqual(2); // horse + donkey
    expect(getTransportsByCategory('cart').length).toBeGreaterThanOrEqual(1);
    expect(getTransportsByCategory('boat').length).toBeGreaterThanOrEqual(2);
    expect(getTransportsByCategory('train').length).toBeGreaterThanOrEqual(1);

    const ids = new Set(KINO_TRANSPORT_CATALOG.map((t) => t.id));
    expect(ids.size).toBe(KINO_TRANSPORT_CATALOG.length);
  });

  it('includes playable Ortega protagonists, Kino locals, Hillo rail/mine NPCs, and authorities', () => {
    expect(KINO_CHARACTER_CATALOG.length).toBeGreaterThanOrEqual(10);
    expect(getPlayableCharacters().length).toBeGreaterThanOrEqual(2);
    const ids = new Set(KINO_CHARACTER_CATALOG.map((c) => c.id));
    expect(ids.size).toBe(KINO_CHARACTER_CATALOG.length);
  });
});
