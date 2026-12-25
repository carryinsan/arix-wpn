import { describe, expect, it } from 'vitest';
import { computeEffectiveStats, sampleBallisticCurve } from '../weapons/ballistics';
import { WEAPON_CATALOG, getWeaponsByCategory } from '../weapons/catalog';
import { ARSENAL_VERSION } from '../weapons/types';

describe('VEYRA: ARSENAL — 40-Weapon Catalog & Ballistics', () => {
  it('exposes version 1.5.0 and exactly 40 weapons across 8 categories', () => {
    expect(ARSENAL_VERSION).toBe('1.5.0');
    expect(WEAPON_CATALOG).toHaveLength(40);
    expect(getWeaponsByCategory('AR')).toHaveLength(8);
    expect(getWeaponsByCategory('SMG')).toHaveLength(6);
    expect(getWeaponsByCategory('Sniper')).toHaveLength(5);
    expect(getWeaponsByCategory('Shotgun')).toHaveLength(4);
    expect(getWeaponsByCategory('DMR')).toHaveLength(4);
    expect(getWeaponsByCategory('LMG')).toHaveLength(4);
    expect(getWeaponsByCategory('Pistol')).toHaveLength(5);
    expect(getWeaponsByCategory('Special')).toHaveLength(4);
  });

  it('guarantees unique IDs, names, models, icons, and audio profiles across all 40 weapons', () => {
    expect(new Set(WEAPON_CATALOG.map((w) => w.id)).size).toBe(40);
    expect(new Set(WEAPON_CATALOG.map((w) => w.name)).size).toBe(40);
    expect(new Set(WEAPON_CATALOG.map((w) => w.model)).size).toBe(40);
    expect(new Set(WEAPON_CATALOG.map((w) => w.icon)).size).toBe(40);
    expect(new Set(WEAPON_CATALOG.map((w) => w.audioProfile)).size).toBe(40);
  });

  it('validates every weapon stat field and ballistic falloff/drop curve', () => {
    for (const w of WEAPON_CATALOG) {
      const s = w.gameStats;
      expect(s.accuracy).toBeGreaterThanOrEqual(1);
      expect(s.accuracy).toBeLessThanOrEqual(100);
      expect(s.effectiveRange).toBeGreaterThan(0);
      expect(s.magazineCapacity).toBeGreaterThan(0);
      expect(s.reloadDuration).toBeGreaterThan(0);
      expect(s.gravityDrop).toBeGreaterThan(0);
      expect(s.penetrationLevel).toBeGreaterThanOrEqual(1);
      expect(s.penetrationLevel).toBeLessThanOrEqual(5);
      expect(s.weight).toBeGreaterThan(0);

      const eff = computeEffectiveStats(w);
      const curve = sampleBallisticCurve(eff, 200, 4);
      expect(curve).toHaveLength(5);
      expect(curve[4].dropMeters).toBeGreaterThan(curve[0].dropMeters);
      expect(curve[4].damageAtDistance).toBeLessThanOrEqual(curve[0].damageAtDistance);
    }
  });
});
