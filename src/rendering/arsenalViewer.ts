import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { WeaponAnimator, type WeaponAnimState } from '../animation/weaponAnimator';
import { getAttachmentById } from '../attachments/catalog';
import type { AttachmentSlot, EquippedAttachments, WeaponDefinition } from '../weapons/types';

export interface ViewerTelemetry {
  triangles: number;
  drawCalls: number;
  loadedModelPath: string;
  attachedCount: number;
}

export class Arsenal3DViewer {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private loader = new GLTFLoader();
  private glbCache = new Map<string, THREE.Group>();
  private rootGroup = new THREE.Group();
  private weaponPivot = new THREE.Group();
  private attachmentGroup = new THREE.Group();
  private animator = new WeaponAnimator();
  private clock = new THREE.Clock();
  private rafId = 0;
  private turntable = false;
  private wireframe = false;
  private currentModelPath = '';
  private attachedCount = 0;
  private onTelemetry?: (t: ViewerTelemetry) => void;

  constructor(container: HTMLElement, onTelemetry?: (t: ViewerTelemetry) => void) {
    this.container = container;
    this.onTelemetry = onTelemetry;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x11151a);

    const w = Math.max(320, container.clientWidth);
    const h = Math.max(240, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(36, w / h, 0.05, 50);
    this.camera.position.set(0.32, 0.24, 1.08);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    // Realistic neutral armory studio IBL via PMREMGenerator
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const keyLight = new THREE.DirectionalLight(0xfff5e8, 2.2);
    keyLight.position.set(2.5, 3.5, 2.5);
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xaec4db, 1.1);
    rimLight.position.set(-2.8, 1.8, -2.2);
    this.scene.add(rimLight);

    const fill = new THREE.HemisphereLight(0xd9e2ec, 0x1e242b, 0.7);
    this.scene.add(fill);

    // Subtle workbench grid floor
    const grid = new THREE.GridHelper(3.2, 16, 0x3b444f, 0x222830);
    grid.position.y = -0.32;
    this.scene.add(grid);

    this.rootGroup.add(this.weaponPivot);
    this.weaponPivot.add(this.attachmentGroup);
    this.scene.add(this.rootGroup);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.minDistance = 0.32;
    this.controls.maxDistance = 3.0;
    this.controls.target.set(0, 0, 0);

    window.addEventListener('resize', this.handleResize);
    this.animate();
  }

  private handleResize = (): void => {
    const w = Math.max(320, this.container.clientWidth);
    const h = Math.max(240, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private async loadGlbClone(relPath: string): Promise<THREE.Group> {
    let cached = this.glbCache.get(relPath);
    if (!cached) {
      const gltf = await this.loader.loadAsync(`./${relPath}`);
      cached = gltf.scene;
      this.glbCache.set(relPath, cached);
    }
    const clone = cached.clone(true);
    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map((m) => m.clone());
        } else if (mesh.material) {
          mesh.material = mesh.material.clone();
        }
        this.applyWireframe(mesh);
      }
    });
    return clone;
  }

  private applyWireframe(mesh: THREE.Mesh): void {
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      if ('wireframe' in m) {
        (m as THREE.MeshStandardMaterial).wireframe = this.wireframe;
      }
    }
  }

  private clearGroup(group: THREE.Group): void {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      child.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          // Dispose cloned materials only; geometry is shared with glbCache
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const m of mats) m.dispose();
        }
      });
    }
  }

  public async loadWeapon(weapon: WeaponDefinition, equipped: EquippedAttachments = {}): Promise<void> {
    this.currentModelPath = weapon.model;
    this.clearGroup(this.attachmentGroup);
    // Remove previous weapon mesh children (keep attachmentGroup)
    for (const child of [...this.weaponPivot.children]) {
      if (child !== this.attachmentGroup) {
        this.weaponPivot.remove(child);
      }
    }

    const model = await this.loadGlbClone(weapon.model);
    this.weaponPivot.add(model);

    // Mount equipped attachments at exact weapon mountPoints
    let mounted = 0;
    for (const [slotKey, attId] of Object.entries(equipped)) {
      if (!attId) continue;
      const slot = slotKey as AttachmentSlot;
      const att = getAttachmentById(attId);
      const mp = weapon.mountPoints[slot];
      if (!att || !mp) continue;
      try {
        const attModel = await this.loadGlbClone(att.model);
        attModel.position.set(mp.position[0], mp.position[1], mp.position[2]);
        attModel.scale.setScalar(mp.scale);
        this.attachmentGroup.add(attModel);
        mounted += 1;
      } catch {
        // Ignore single attachment load error
      }
    }
    this.attachedCount = mounted;

    // Auto-frame camera neatly to weapon bounding box
    const box = new THREE.Box3().setFromObject(this.weaponPivot);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 0.25);
    this.weaponPivot.position.set(-center.x, -center.y, -center.z);
    this.controls.target.set(0, 0, 0);
    this.camera.position.set(maxDim * 0.35, maxDim * 0.28, maxDim * 1.35);
    this.controls.update();

    this.animator.trigger('equip');
    this.emitTelemetry();
  }

  public async loadStandaloneModel(relPath: string): Promise<void> {
    this.currentModelPath = relPath;
    this.attachedCount = 0;
    this.clearGroup(this.attachmentGroup);
    for (const child of [...this.weaponPivot.children]) {
      if (child !== this.attachmentGroup) this.weaponPivot.remove(child);
    }
    const model = await this.loadGlbClone(relPath);
    this.weaponPivot.add(model);
    const box = new THREE.Box3().setFromObject(this.weaponPivot);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 0.22);
    this.weaponPivot.position.set(-center.x, -center.y, -center.z);
    this.camera.position.set(maxDim * 0.65, maxDim * 0.55, maxDim * 1.45);
    this.controls.target.set(0, 0, 0);
    this.controls.update();
    this.emitTelemetry();
  }

  public triggerAnimation(state: WeaponAnimState, recoilNorm = 0.55): void {
    this.animator.trigger(state, recoilNorm);
  }

  public setTurntable(enabled: boolean): void {
    this.turntable = enabled;
  }

  public setWireframe(enabled: boolean): void {
    this.wireframe = enabled;
    this.weaponPivot.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) this.applyWireframe(obj as THREE.Mesh);
    });
  }

  private emitTelemetry(): void {
    if (!this.onTelemetry) return;
    this.onTelemetry({
      triangles: this.renderer.info.render.triangles,
      drawCalls: this.renderer.info.render.calls,
      loadedModelPath: this.currentModelPath,
      attachedCount: this.attachedCount,
    });
  }

  private animate = (): void => {
    this.rafId = requestAnimationFrame(this.animate);
    const dt = Math.min(0.05, this.clock.getDelta());
    const total = this.clock.elapsedTime;

    const pose = this.animator.update(dt, total);
    this.rootGroup.position.set(pose.posX, pose.posY, pose.posZ);
    this.rootGroup.rotation.set(
      pose.rotX,
      pose.rotY + (this.turntable ? total * 0.55 : 0),
      pose.rotZ
    );

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  };

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.controls.dispose();
    this.renderer.dispose();
  }
}
