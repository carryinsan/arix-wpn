import { describe, expect, it } from 'vitest';
import { AMMUNITION_CATALOG } from '../ammunition/catalog';
import { ARMOR_CATALOG, ARMOR_COSMETIC_SKINS, BACKPACK_ATTACHMENTS, REPAIR_KIT_CATALOG } from '../armor/catalog';
import { ATTACHMENT_CATALOG } from '../attachments/catalog';
import { SPECIAL_EQUIPMENT_BEHAVIORS } from '../equipment/catalog';
import { MEDICAL_CATALOG } from '../medical/catalog';
import { computeEffectiveStats } from '../weapons/ballistics';
import { getWeaponById } from '../weapons/catalog';

describe('VEYRA: ARSENAL — Attachments, Ammo, Medical, Armor & Special Equipment', () => {
  it('contains all 7 ammunition families, 9 attachments, 7 medical items, 6 armor tiers, and 4 special behaviors', () => {
    expect(AMMUNITION_CATALOG).toHaveLength(7);
    expect(ATTACHMENT_CATALOG).toHaveLength(9);
    expect(MEDICAL_CATALOG).toHaveLength(7);
    expect(ARMOR_CATALOG).toHaveLength(6);
    expect(REPAIR_KIT_CATALOG).toHaveLength(2);
    expect(ARMOR_COSMETIC_SKINS.length).toBeGreaterThanOrEqual(5);
    expect(BACKPACK_ATTACHMENTS).toHaveLength(3);
    expect(SPECIAL_EQUIPMENT_BEHAVIORS).toHaveLength(4);
  });

  it('matches exact medical balancing values from specification', () => {
    const byName = Object.fromEntries(MEDICAL_CATALOG.map((m) => [m.name, m]));
    expect(byName['Medkit'].healthRestore).toBe(100);
    expect(byName['Medkit'].useTimeSec).toBe(8);
    expect(byName['First Aid Kit'].healthRestore).toBe(50);
    expect(byName['First Aid Kit'].useTimeSec).toBe(4);
    expect(byName['Bandage'].healthRestore).toBe(15);
    expect(byName['Bandage'].useTimeSec).toBe(3);
    expect(byName['Inhaler'].staminaRestore).toBe(40);
    expect(byName['Inhaler'].useTimeSec).toBe(2);
    expect(byName['Energy Drink'].staminaRestore).toBe(30);
    expect(byName['Energy Drink'].useTimeSec).toBe(3);
    expect(byName['Pain Relief'].useTimeSec).toBe(3);
    expect(byName['Adrenaline Kit'].useTimeSec).toBe(4);
  });

  it('matches exact armor protection and durability tiers', () => {
    const byId = Object.fromEntries(ARMOR_CATALOG.map((a) => [a.id, a]));
    expect([byId.helmet_lv1.protection, byId.helmet_lv1.maxDurability]).toEqual([20, 100]);
    expect([byId.helmet_lv2.protection, byId.helmet_lv2.maxDurability]).toEqual([40, 150]);
    expect([byId.helmet_lv3.protection, byId.helmet_lv3.maxDurability]).toEqual([60, 200]);
    expect([byId.vest_lv1.protection, byId.vest_lv1.maxDurability]).toEqual([20, 100]);
    expect([byId.vest_lv2.protection, byId.vest_lv2.maxDurability]).toEqual([40, 175]);
    expect([byId.vest_lv3.protection, byId.vest_lv3.maxDurability]).toEqual([60, 250]);
  });

  it('applies attachment stat modifiers with real trade-offs (pros and cons)', () => {
    const viper = getWeaponById('ar_viper')!;
    const stock = computeEffectiveStats(viper, {});
    const modded = computeEffectiveStats(viper, {
      optic: 'att_scope',
      magazine: 'att_extended_mag',
      muzzle: 'att_suppressor',
    });

    expect(modded.accuracy).toBeGreaterThan(stock.accuracy);
    expect(modded.magazineCapacity).toBeGreaterThan(stock.magazineCapacity);
    expect(modded.suppressedAudio).toBe(true);
    // Trade-offs: slower reload and heavier weight
    expect(modded.reloadDuration).toBeGreaterThan(stock.reloadDuration);
    expect(modded.weight).toBeGreaterThan(stock.weight);
  });
});
