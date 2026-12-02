// packages/engine/src/render/three/providers/ModelMeshProvider.ts
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { BodySlot } from '../../../core/interfaces/ICharacter';
import type { IBodyPartConfig } from '../../../core/interfaces/ICharacter';
import type { MeshProvider } from './MeshProvider';

const FALLBACK_COLOR = '#888888';

const DEFAULT_SIZE_BY_SLOT: Partial<Record<BodySlot, number>> = {
  [BodySlot.HEAD]: 0.50,
  [BodySlot.NECK]: 0.15,
  [BodySlot.TORSO]: 0.80,
  [BodySlot.HIPS]: 0.50,
  [BodySlot.LEFT_UPPER_ARM]: 0.42,
  [BodySlot.RIGHT_UPPER_ARM]: 0.42,
  [BodySlot.LEFT_FOREARM]: 0.36,
  [BodySlot.RIGHT_FOREARM]: 0.36,
  [BodySlot.LEFT_HAND]: 0.16,
  [BodySlot.RIGHT_HAND]: 0.16,
  [BodySlot.LEFT_THIGH]: 0.50,
  [BodySlot.RIGHT_THIGH]: 0.50,
  [BodySlot.LEFT_SHIN]: 0.42,
  [BodySlot.RIGHT_SHIN]: 0.42,
  [BodySlot.LEFT_FOOT]: 0.26,
  [BodySlot.RIGHT_FOOT]: 0.26,
  [BodySlot.WEAPON]: 0.60,
  [BodySlot.HELMET]: 0.30,
  [BodySlot.ARMOR]: 0.80,
  [BodySlot.ACCESSORY]: 0.15,
  [BodySlot.EFFECT]: 0.50,
};

const DEFAULT_SIZE_FALLBACK = 0.5;

export class ModelMeshProvider implements MeshProvider {
  private loader: GLTFLoader;
  private cache = new Map<string, THREE.Object3D>();

  constructor(private readonly baseDir = '/assets/models/') {
    this.loader = new GLTFLoader();
  }

  public getBaseDir(): string { return this.baseDir; }

  public async preload(path: string): Promise<void> {
    if (this.cache.has(path)) return;
    const url = this.baseDir.endsWith('/') ? this.baseDir + path : `${this.baseDir}/${path}`;
    const gltf = await this.loader.loadAsync(url);
    this.cache.set(path, gltf.scene);
  }

  public register(path: string, object: THREE.Object3D): void {
    this.cache.set(path, object);
  }

  public has(path: string): boolean {
    return this.cache.has(path);
  }

  public createObject(part: IBodyPartConfig): THREE.Object3D | null {
    const mesh = part.mesh;
    if (mesh.kind !== 'model') return null;
    if (!mesh.path) return null;

    const src = this.cache.get(mesh.path);
    if (!src) {
      return new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.12, 0.12),
        new THREE.MeshStandardMaterial({
          color: FALLBACK_COLOR,
          transparent: true,
          opacity: 0.35,
          wireframe: true,
        }),
      );
    }

    // ВАЖНО: клонируем gltf.scene.
    const instance = clone(src);

    // Оборачиваем в Group. Внешний Group — точка крепления для дочерних
    // частей (neck, arms, ...). Внутри — центрированная модель.
    // Благодаря этому normalizeInstance сдвигает геометрию внутри wrapper,
    // не влияя на позицию children-частей (neck, arms, ...).
    const wrapper = new THREE.Group();
    wrapper.name = part.id;

    // Если задан nodeName — берём конкретный узел, иначе весь scene.
    let target: THREE.Object3D = instance;
    if (mesh.nodeName) {
      const child = instance.getObjectByName(mesh.nodeName);
      if (child) target = child;
    }
    // autoFit: false — использовать модель как есть, без подгонки размера.
    if ((mesh as any).autoFit !== false) this.normalizeInstance(target, part.slot);

    wrapper.add(target);
    this.normalizeInstance(target, part.slot);
    return wrapper;
  }

  /**
   * Центрирует и масштабирует модель ОТНОСИТЕЛЬНО её родителя (wrapper).
   * Не трогает wrapper.position — его задаст ThreeRenderer.sync.
   */
  private normalizeInstance(obj: THREE.Object3D, slot: BodySlot): void {
    // 1. Scale.
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxSide = Math.max(size.x, size.y, size.z);
    if (maxSide > 0 && Number.isFinite(maxSide)) {
      const target = DEFAULT_SIZE_BY_SLOT[slot] ?? DEFAULT_SIZE_FALLBACK;
      obj.scale.multiplyScalar(target / maxSide);
    }

    // 2. Центрирование: сдвигаем obj.position так, чтобы центр bbox
    //    оказался в (0,0,0) ОТНОСИТЕЛЬНО родителя (wrapper).
    obj.updateMatrixWorld(true);
    const box2 = new THREE.Box3().setFromObject(obj);
    const center = new THREE.Vector3();
    box2.getCenter(center);
    obj.position.x -= center.x;
    obj.position.y -= center.y;
    obj.position.z -= center.z;

    // 3. Материалы.
    let meshCount = 0;
    const matsInfo: any[] = [];
    obj.traverse((o) => {
      o.visible = true;
      o.frustumCulled = false;
      const m = o as THREE.Mesh;
      if (!m.isMesh || !m.material) return;
      meshCount++;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) {
        mat.visible = true;
        mat.transparent = false;
        (mat as any).opacity = 1;
        mat.side = THREE.DoubleSide;
        mat.depthWrite = true;
        if ((mat as any).isMeshStandardMaterial) {
          (mat as any).metalness = 0.1;
          (mat as any).roughness = 0.85;
          if ((mat as any).color && !(mat as any).color.getHex()) {
            (mat as any).color.setHex(0xcccccc);
          }
        }
        matsInfo.push({
          color: (mat as any).color?.getHexString?.(),
          metalness: (mat as any).metalness,
          roughness: (mat as any).roughness,
          side: (mat as any).side,
        });
      }
    });

    // 4. Диагностика.
    console.log(`[Hybrid] normalize ${slot}`, {
      meshCount,
      objPos: {
        x: +obj.position.x.toFixed(3),
        y: +obj.position.y.toFixed(3),
        z: +obj.position.z.toFixed(3),
      },
      objScale: +obj.scale.x.toFixed(4),
      matsInfo,
    });
  }

  public disposeObject(_obj: THREE.Object3D): void {}

  public clear(): void {
    this.cache.clear();
  }
}