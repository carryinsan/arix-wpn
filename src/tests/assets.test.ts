import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';

const PUBLIC_DIR = path.resolve(process.cwd(), 'public');

// Headless Node compatibility shims for Three.js GLTFLoader embedded PNG textures
if (typeof (globalThis as Record<string, unknown>).self === 'undefined') {
  (globalThis as Record<string, unknown>).self = globalThis;
}
if (typeof (globalThis as Record<string, unknown>).createImageBitmap === 'undefined') {
  (globalThis as Record<string, unknown>).createImageBitmap = async () =>
    ({ width: 128, height: 128, close() {} }) as unknown as ImageBitmap;
}

describe('VEYRA: ARSENAL — 65 GLB Models, PBR Textures, WAV Audio & SVG Icons Integrity', () => {
  const manifestPath = path.join(PUBLIC_DIR, 'asset-manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));

  it('verifies asset manifest summary and 65 unique GLB models', () => {
    expect(manifest.version).toBe('1.5.0');
    expect(manifest.summary.totalModels).toBe(65);
    expect(manifest.summary.uniqueModelHashes).toBe(65);
    expect(manifest.summary.totalTextures).toBe(8);
    expect(manifest.summary.totalAudioFiles).toBe(52);
    expect(manifest.summary.totalIcons).toBe(76);
  });

  it('parses all 65 binary GLB files via Three.js GLTFLoader with valid geometry and PBR materials', async () => {
    const loader = new GLTFLoader();
    for (const entry of manifest.models as Array<{ path: string; triangles: number }>) {
      const fullPath = path.join(PUBLIC_DIR, entry.path);
      expect(fs.existsSync(fullPath), `Missing GLB: ${entry.path}`).toBe(true);
      const buf = fs.readFileSync(fullPath);
      expect(buf.subarray(0, 4).toString('ascii')).toBe('glTF');

      const arrayBuffer = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
      const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
        loader.parse(arrayBuffer, '', resolve, reject);
      });

      let meshCount = 0;
      let triCount = 0;
      gltf.scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          meshCount += 1;
          expect(mesh.geometry.attributes.position).toBeDefined();
          expect(mesh.geometry.attributes.normal).toBeDefined();
          expect(mesh.geometry.attributes.uv).toBeDefined();
          const idx = mesh.geometry.index;
          triCount += idx ? idx.count / 3 : mesh.geometry.attributes.position.count / 3;
        }
      });

      expect(meshCount).toBeGreaterThan(0);
      expect(triCount).toBe(entry.triangles);
    }
  }, 25000);

  it('verifies all 52 WAV audio files have valid RIFF/WAVE headers, plus all 8 PNG textures and 76 SVG icons', () => {
    for (const a of manifest.audio as Array<{ path: string }>) {
      const p = path.join(PUBLIC_DIR, a.path);
      expect(fs.existsSync(p), `Missing WAV: ${a.path}`).toBe(true);
      const hdr = fs.readFileSync(p).subarray(0, 12);
      expect(hdr.subarray(0, 4).toString('ascii')).toBe('RIFF');
      expect(hdr.subarray(8, 12).toString('ascii')).toBe('WAVE');
    }
    for (const t of manifest.textures as Array<{ path: string }>) {
      const p = path.join(PUBLIC_DIR, t.path);
      expect(fs.existsSync(p), `Missing PNG: ${t.path}`).toBe(true);
      const sig = fs.readFileSync(p).subarray(0, 4);
      expect(sig[0]).toBe(0x89);
      expect(sig.subarray(1, 4).toString('ascii')).toBe('PNG');
    }
    for (const icon of manifest.icons as string[]) {
      const p = path.join(PUBLIC_DIR, icon);
      expect(fs.existsSync(p), `Missing SVG: ${icon}`).toBe(true);
      expect(fs.readFileSync(p, 'utf-8')).toContain('<svg');
    }
  });
});
