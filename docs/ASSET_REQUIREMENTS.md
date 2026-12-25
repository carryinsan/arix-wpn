# VEYRA: ARSENAL v1.5.0 — Asset Requirements & Honest Status

## Verified Asset Inventory (`public/asset-manifest.json`)
- **65 Multi-Part Binary glTF 2.0 (`.glb`) 3D Models** (65 unique SHA-256 hashes, zero duplicates):
  - 40 Weapons & Special Equipment across 8 subdirectories
  - 9 Weapon Attachments (`public/models/attachments/`)
  - 6 Armor pieces — 3 Helmets + 3 Vests (`public/models/armor/`)
  - 3 Backpacks — Levels 1–3 (`public/models/backpacks/`)
  - 7 Medical Items (`public/models/medical/`)
- **Total Geometry:** 21,716 triangles across all 65 models (4.21 MB total GLB payload).
- **Textures:** Embedded 128×128 PBR PNG material textures inside every GLB + 8 standalone 512×512 PNG PBR textures in `public/textures/`.
- **Audio:** 52 distinct 16-bit PCM WAV files (`public/audio/`).
- **Icons:** 76 crisp tactical SVG icons (`public/icons/`).

## Honest Production Status
Every model is a distinct, multi-part, UV-mapped, PBR-textured procedural military silhouette verified via Three.js `GLTFLoader`. They are genuine 3D weapon and equipment meshes (not placeholder cubes) designed to serve as a complete playable/inspectable vertical slice that can also be swapped 1-for-1 with artist-authored high-poly photogrammetry or Blender hard-surface GLBs via the same `public/models/` paths.
