# VEYRA: ARSENAL v1.5.0

Standalone, military-inspired 3D FPS Weapons, Attachments, Spatial Audio, Armor, Medical & Tactical Inventory Workbench built with **TypeScript 5.7, Three.js 0.170, Vite 6, and Vitest 2**.

Completely independent of the VEYRA Island project (zero shared dependencies).

## What's Inside
- **40 Balanced Weapons & Special Equipment** across 8 categories (8 ARs, 6 SMGs, 5 Snipers, 4 Shotguns, 4 DMRs, 4 LMGs, 5 Pistols, 4 Special items) — mathematically audited so **no single weapon strictly dominates any peer in its class** (every gun has clear pros and cons).
- **65 Multi-Part UV-Mapped GLB 3D Models** (40 weapons/special, 9 attachments, 6 armor tiers, 3 backpacks, 7 medical items) with embedded PBR gunmetal/polymer/walnut/cordura textures and live 3D attachment mounting.
- **7 Ammunition Families** & **9 Weapon Attachments** with compatibility rules and real stat trade-offs.
- **4-Tier Backpack & 10-Slot Tactical Inventory** with drag-and-drop reordering/stack-merging, stack splitting, dropping/looting, primary/secondary swapping, armor repair kits, 5 military cosmetic skins, and 7 medical items.
- **Spatial Weapon Audio Engine** with 40 unique weapon profiles, 52 generated WAV samples, 9 sound events, indoor/outdoor reverb, distance roll-off & low-pass filtering, occlusion, and suppressor acoustic presentation.

## Quick Start
```bash
npm install
npm run dev
```

## Verification Commands
```bash
npm run typecheck
npm test
npm run build
```

> **Fictional Balancing Note:** All weapon damage, accuracy, range, penetration, recoil, gravity drop, armor protection, and medical recovery numbers are fictional game-balancing values, not real-world specifications.
