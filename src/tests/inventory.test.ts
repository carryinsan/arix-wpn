import { describe, expect, it } from 'vitest';
import { BACKPACK_TIERS, INVENTORY_SLOT_TYPES, InventoryManager } from '../inventory/inventorySystem';

describe('VEYRA: ARSENAL — Backpack & 10-Slot Tactical Inventory System', () => {
  it('defines 4 backpack capacity tiers (100, 150, 200, 250) and 10 slot types', () => {
    expect(BACKPACK_TIERS.map((b) => b.capacityUnits)).toEqual([100, 150, 200, 250]);
    expect(INVENTORY_SLOT_TYPES).toHaveLength(10);
  });

  it('supports stacking, splitting, dropping, looting, swapping, and capacity limits', () => {
    const inv = new InventoryManager();
    const before = inv.getState().packItems.length;

    // Split bandages stack
    const bandage = inv.getState().packItems.find((i) => i.itemId === 'med_bandage')!;
    const splitRes = inv.splitStack(bandage.uid, 2);
    expect(splitRes.ok).toBe(true);
    expect(inv.getState().packItems.length).toBe(before + 1);

    // Drag-merge split stack back into original
    expect(inv.reorderPackItems(splitRes.newUid!, bandage.uid)).toBe(true);
    expect(inv.getState().packItems.length).toBe(before);

    // Swap Primary & Secondary
    const pBefore = inv.getState().primary?.weaponId;
    const sBefore = inv.getState().secondary?.weaponId;
    inv.swapPrimarySecondary();
    expect(inv.getState().primary?.weaponId).toBe(sBefore);
    expect(inv.getState().secondary?.weaponId).toBe(pBefore);

    // Drop & re-loot ground item
    const firstUid = inv.getState().packItems[0].uid;
    expect(inv.dropItem(firstUid).ok).toBe(true);
    const looted = inv.pickupGroundItem(firstUid);
    expect(looted.ok).toBe(true);

    // Enforce capacity limit
    const over = inv.addItem('med_medkit', 25);
    expect(over.ok).toBe(false);
  });

  it('supports medical usage, armor repair kits, and cosmetic skins', () => {
    const inv = new InventoryManager();
    const healthBefore = inv.getState().vitals.health;
    const fa = inv.getState().packItems.find((i) => i.itemId === 'med_first_aid')!;
    expect(inv.useMedical(fa.uid).ok).toBe(true);
    expect(inv.getState().vitals.health).toBeGreaterThan(healthBefore);

    const vestDurBefore = inv.getState().vest!.currentDurability;
    const rep = inv.getState().packItems.find((i) => i.itemId === 'kit_vest_repair')!;
    expect(inv.useRepairKit(rep.uid).ok).toBe(true);
    expect(inv.getState().vest!.currentDurability).toBeGreaterThan(vestDurBefore);

    expect(inv.setArmorSkin('helmet', 'skin_charcoal')).toBe(true);
    expect(inv.getState().helmet?.skinId).toBe('skin_charcoal');
  });
});
