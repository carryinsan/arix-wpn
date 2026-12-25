# VEYRA: ARSENAL v1.5.0 — Complete 40-Weapon Catalog

> **Balance Disclaimer:** All numerical values below are fictional game-balancing parameters designed for tactical FPS gameplay. They are not real firearm specifications or real ballistic data. Every weapon is mathematically verified by `src/quality/balanceAuditor.ts` to have **zero strict Pareto dominance** within its category — there is never one "best gun."

## Category Summary
- **Assault Rifles (AR):** 8 (`Viper`, `Falcon`, `Ranger`, `Striker`, `Sentinel`, `Atlas`, `Morrow`, `Sterling`)
- **Submachine Guns (SMG):** 6 (`Swift`, `Echo`, `Lynx`, `Vectoris`, `Scout`, `Cinder`)
- **Sniper Rifles (Sniper):** 5 (`Longshot`, `Monarch`, `Horizon`, `Glacier`, `Nomad`)
- **Shotguns (Shotgun):** 4 (`Breach`, `Hammer`, `Maverick`, `Timber`)
- **Designated Marksman Rifles (DMR):** 4 (`Archer`, `Falconer`, `Precision`, `Bastion`)
- **Light Machine Guns (LMG):** 4 (`Titan`, `Brute`, `Guardian`, `Forge`)
- **Pistols (Pistol):** 5 (`Classic`, `Compact`, `Marshal`, `Shadow`, `Deputy`)
- **Special Equipment (Special):** 4 (`Flare`, `Smoke`, `Marker`, `Decoy`)

## Full Stat Matrix (Fictional Game Balancing Values)

| Name | Cat | Role | DMG | ACC | Range | Mag/Res | RPM | Reload | Drop | Pen | Recoil | Stab | Wt (kg) |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Viper | AR | Standard AR | 38 | 76 | 65m | 30/120 | 660 | 2.40s | 1.00x | Lv 2 | 55 | 70 | 3.20 |
| Falcon | AR | Lightweight AR | 33 | 74 | 56m | 30/120 | 750 | 2.05s | 1.08x | Lv 1 | 44 | 81 | 2.65 |
| Ranger | AR | Balanced AR | 40 | 79 | 72m | 28/112 | 620 | 2.55s | 0.94x | Lv 2 | 58 | 73 | 3.45 |
| Striker | AR | Heavy AR | 47 | 70 | 68m | 26/104 | 560 | 2.85s | 0.96x | Lv 3 | 71 | 60 | 3.90 |
| Sentinel | AR | Precision AR | 43 | 86 | 84m | 24/96 | 540 | 2.65s | 0.82x | Lv 3 | 50 | 79 | 3.65 |
| Atlas | AR | Heavy-Duty AR | 45 | 72 | 66m | 36/144 | 600 | 3.10s | 1.02x | Lv 3 | 68 | 64 | 4.25 |
| Morrow | AR | Compact Bullpup | 36 | 71 | 52m | 32/128 | 780 | 2.25s | 1.12x | Lv 2 | 53 | 76 | 2.85 |
| Sterling | AR | Refined Tactical | 41 | 82 | 75m | 28/112 | 640 | 2.50s | 0.89x | Lv 2 | 46 | 84 | 3.55 |
| Swift | SMG | Lightweight SMG | 24 | 66 | 30m | 32/160 | 920 | 1.70s | 1.38x | Lv 1 | 42 | 82 | 1.95 |
| Echo | SMG | Balanced SMG | 29 | 73 | 38m | 30/150 | 760 | 2.00s | 1.25x | Lv 1 | 39 | 85 | 2.45 |
| Lynx | SMG | Compact PDW | 27 | 69 | 34m | 28/140 | 860 | 1.65s | 1.32x | Lv 2 | 47 | 78 | 1.85 |
| Vectoris | SMG | High-RPM SMG | 26 | 71 | 32m | 25/150 | 1050 | 2.15s | 1.35x | Lv 1 | 35 | 87 | 2.60 |
| Scout | SMG | Utility SMG | 31 | 78 | 48m | 30/150 | 680 | 2.25s | 1.12x | Lv 2 | 45 | 80 | 2.75 |
| Cinder | SMG | Heavy Drum SMG | 34 | 64 | 35m | 48/192 | 720 | 2.75s | 1.30x | Lv 2 | 58 | 68 | 3.15 |
| Longshot | Sniper | Standard Sniper | 92 | 91 | 190m | 5/25 | 42 | 3.20s | 0.65x | Lv 4 | 76 | 72 | 4.90 |
| Monarch | Sniper | High-Vel Sniper | 102 | 94 | 230m | 6/30 | 38 | 3.60s | 0.56x | Lv 4 | 82 | 75 | 5.70 |
| Horizon | Sniper | Precision Sniper | 96 | 98 | 265m | 4/24 | 36 | 3.45s | 0.45x | Lv 4 | 74 | 82 | 5.40 |
| Glacier | Sniper | Heavy Anti-Armor | 120 | 90 | 240m | 5/20 | 28 | 4.30s | 0.58x | Lv 5 | 94 | 58 | 7.40 |
| Nomad | Sniper | Scout Sniper | 84 | 88 | 165m | 6/30 | 52 | 2.65s | 0.72x | Lv 3 | 66 | 78 | 3.95 |
| Breach | Shotgun | Tactical Pump | 96 | 62 | 18m | 7/35 | 78 | 3.10s | 1.55x | Lv 2 | 74 | 68 | 3.30 |
| Hammer | Shotgun | Drum Semi-Auto | 88 | 54 | 15m | 10/40 | 175 | 3.85s | 1.65x | Lv 2 | 84 | 56 | 4.40 |
| Maverick | Shotgun | Long Precision | 106 | 71 | 25m | 6/30 | 68 | 3.25s | 1.38x | Lv 3 | 79 | 72 | 3.65 |
| Timber | Shotgun | Compact Pump | 90 | 58 | 14m | 5/30 | 92 | 2.35s | 1.72x | Lv 1 | 70 | 75 | 2.55 |
| Archer | DMR | Standard DMR | 58 | 86 | 135m | 15/60 | 280 | 2.75s | 0.78x | Lv 3 | 60 | 76 | 4.10 |
| Falconer | DMR | Mobile DMR | 51 | 83 | 118m | 20/80 | 350 | 2.35s | 0.85x | Lv 2 | 49 | 83 | 3.50 |
| Precision | DMR | Match DMR | 64 | 93 | 165m | 10/50 | 230 | 2.95s | 0.64x | Lv 3 | 57 | 85 | 4.50 |
| Bastion | DMR | Heavy AP DMR | 72 | 85 | 150m | 12/48 | 210 | 3.25s | 0.72x | Lv 4 | 73 | 67 | 4.90 |
| Titan | LMG | Heavy Belt LMG | 44 | 67 | 82m | 100/200 | 650 | 5.40s | 0.92x | Lv 3 | 69 | 65 | 7.60 |
| Brute | LMG | Support LMG | 39 | 63 | 68m | 80/240 | 780 | 4.50s | 1.04x | Lv 2 | 64 | 69 | 6.40 |
| Guardian | LMG | Balanced LMG | 41 | 74 | 78m | 60/180 | 640 | 3.60s | 0.96x | Lv 3 | 54 | 77 | 5.50 |
| Forge | LMG | Anti-Cover LMG | 52 | 70 | 92m | 75/150 | 520 | 5.80s | 0.85x | Lv 4 | 78 | 60 | 8.30 |
| Classic | Pistol | Service Pistol | 28 | 74 | 28m | 15/60 | 400 | 1.55s | 1.42x | Lv 1 | 34 | 84 | 0.92 |
| Compact | Pistol | Backup Pistol | 23 | 69 | 22m | 12/60 | 460 | 1.25s | 1.55x | Lv 1 | 28 | 89 | 0.65 |
| Marshal | Pistol | Heavy Revolver | 54 | 78 | 42m | 6/30 | 185 | 2.35s | 1.15x | Lv 3 | 66 | 66 | 1.38 |
| Shadow | Pistol | Precision Pistol | 34 | 85 | 38m | 13/52 | 360 | 1.65s | 1.24x | Lv 2 | 36 | 86 | 1.05 |
| Deputy | Pistol | Utility Revolver | 42 | 72 | 30m | 8/40 | 260 | 1.90s | 1.32x | Lv 2 | 48 | 78 | 0.98 |
| Flare | Special | Signal Launcher | 5 | 80 | 120m | 1/3 | 30 | 2.20s | 1.45x | Lv 1 | 22 | 90 | 0.60 |
| Smoke | Special | Smoke Canister | 0 | 75 | 45m | 1/4 | 40 | 1.50s | 1.85x | Lv 1 | 10 | 95 | 0.55 |
| Marker | Special | Range Designator | 0 | 96 | 250m | 1/5 | 60 | 1.20s | 0.10x | Lv 1 | 5 | 98 | 0.72 |
| Decoy | Special | Acoustic Beacon | 2 | 78 | 55m | 1/3 | 45 | 1.60s | 1.75x | Lv 1 | 12 | 94 | 0.48 |
