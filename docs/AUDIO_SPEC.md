# VEYRA: ARSENAL v1.5.0 — Spatial Weapon Audio Specification

## Unique Weapon Profiles
All 40 weapons define an individual `audioProfile` (`viper_signature`, `falcon_signature`, ..., `decoy_signature`) mapped to 40 distinct 16-bit PCM WAV samples in `public/audio/weapons/`, plus 12 equipment, inventory, and UI WAVs in `public/audio/{equipment,inventory,ui}/` (52 WAV files total).

## Supported Sound Events (9)
`equip`, `unequip`, `idle`, `fire`, `reload`, `empty`, `inspect`, `switch`, `suppressed_fire`.

## Spatial & Environmental Acoustics (`src/audio/soundEngine.ts`)
- **Outdoor vs. Indoor Reverberation:** Short early reflection delay (`38ms`, higher wet mix) indoors vs. open field reflection (`115ms`, low wet mix) outdoors.
- **Distance Roll-Off & Low-Pass Filtering:** Inverse-distance gain attenuation (`0m`–`350m`) paired with progressive high-frequency low-pass roll-off down to `480 Hz`.
- **Wall Occlusion:** Cuts gain by 48% and caps low-pass cutoff at `1150 Hz`.
- **Suppressor Presentation:** Reduces peak gain by 56%, lowers cutoff to `2600 Hz`, and cuts audible range to `95m`.
- **Surface Material Interaction:** Concrete and metal increase reflection wetness; dirt absorbs early reflections.
