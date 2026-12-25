# VEYRA: ARSENAL v1.5.0 — Inventory, Armor & Medical Specification

## Backpack Capacity Tiers
| Tier | Base Capacity | Model |
| --- | ---: | --- |
| No Backpack | 100 units | None |
| Backpack Level 1 | 150 units | `models/backpacks/backpack_lv1.glb` |
| Backpack Level 2 | 200 units | `models/backpacks/backpack_lv2.glb` |
| Backpack Level 3 | 250 units | `models/backpacks/backpack_lv3.glb` |

Optional Backpack Attachments (`MOLLE Utility Pouch` +15u, `Tactical Equipment Sling` +10u, `Hydration Carrier` +12u) expand capacity when a backpack is equipped.

## 10 Inventory Slot Types
1. Primary Weapon
2. Secondary Weapon
3. Sidearm
4. Helmet
5. Vest
6. Backpack
7. Medical Items
8. Ammunition
9. Attachments
10. Special Equipment

## Supported Operations
- Drag-and-drop reordering and stack merging (`reorderPackItems`)
- Auto-stacking up to per-item `stackLimit` (`addItem`)
- Stack splitting (`splitStack`)
- Dropping to ground and looting from ground (`dropItem`, `pickupGroundItem`)
- Primary/Secondary swapping (`swapPrimarySecondary`)
- Attachment mounting/unmounting with compatibility enforcement (`attachFromPack`, `detachToPack`)
- Armor repair via `Helmet Repair Kit` / `Vest Repair Kit` and 5 military cosmetic skins
- Medical consumption applying health, stamina, and timed recovery/stamina bonuses

## Armor Tiers
- **Helmets:** Level 1 (Protection 20, Durability 100), Level 2 (40 / 150), Level 3 (60 / 200)
- **Vests:** Level 1 (Protection 20, Durability 100), Level 2 (40 / 175), Level 3 (60 / 250)

## Medical Items
- **Medkit:** +100 health (8s)
- **First Aid Kit:** +50 health (4s)
- **Bandage:** +15 health (3s)
- **Inhaler:** +40 stamina (2s)
- **Energy Drink:** +30 stamina (3s)
- **Pain Relief:** Temporary recovery bonus (3s)
- **Adrenaline Kit:** Temporary stamina bonus (4s)
