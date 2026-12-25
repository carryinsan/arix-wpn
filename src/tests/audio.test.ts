import { describe, expect, it } from 'vitest';
import { WEAPON_AUDIO_PROFILES, computeAcousticMix } from '../audio/soundEngine';
import { getWeaponById } from '../weapons/catalog';

describe('VEYRA: ARSENAL — Spatial Weapon Audio System', () => {
  it('assigns 40 unique audio profiles across all 40 weapons', () => {
    expect(WEAPON_AUDIO_PROFILES).toHaveLength(40);
    expect(new Set(WEAPON_AUDIO_PROFILES.map((p) => p.profileId)).size).toBe(40);
  });

  it('applies indoor reverb, distance roll-off, occlusion, and suppressor attenuation', () => {
    const viper = getWeaponById('ar_viper')!;
    const nearOutdoor = computeAcousticMix(viper, 'fire', {
      environment: 'outdoor', distanceMeters: 10, occluded: false, suppressed: false, material: 'dirt',
    });
    const farOutdoor = computeAcousticMix(viper, 'fire', {
      environment: 'outdoor', distanceMeters: 180, occluded: false, suppressed: false, material: 'dirt',
    });
    const indoor = computeAcousticMix(viper, 'fire', {
      environment: 'indoor', distanceMeters: 10, occluded: false, suppressed: false, material: 'concrete',
    });
    const suppressed = computeAcousticMix(viper, 'suppressed_fire', {
      environment: 'outdoor', distanceMeters: 10, occluded: false, suppressed: true, material: 'dirt',
    });
    const occluded = computeAcousticMix(viper, 'fire', {
      environment: 'outdoor', distanceMeters: 10, occluded: true, suppressed: false, material: 'dirt',
    });

    expect(farOutdoor.gain).toBeLessThan(nearOutdoor.gain);
    expect(farOutdoor.lowPassHz).toBeLessThan(nearOutdoor.lowPassHz);
    expect(indoor.reverbWet).toBeGreaterThan(nearOutdoor.reverbWet);
    expect(suppressed.gain).toBeLessThan(nearOutdoor.gain);
    expect(suppressed.effectiveAudibleRangeMeters).toBeLessThan(nearOutdoor.effectiveAudibleRangeMeters);
    expect(occluded.lowPassHz).toBeLessThan(nearOutdoor.lowPassHz);
  });
});
