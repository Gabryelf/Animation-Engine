// packages/engine/src/render/three/providers/ModelMeshProvider.ts
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { IBodyPartConfig } from '../../../core/interfaces/ICharacter';
import type { MeshProvider } from './MeshProvider';

/**
 * Провайдер моделей: части рендерятся подгруженными glb/gltf вместо примитивов.
 * Скелет и анимации при этом не меняются — важен только слот.
 *
 * Использование:
 *   const models = new ModelMeshProvider('/models/');
 *   await models.preload('knight.glb');
 *   // или зарегистрировать уже загруженный объект:
 *   models.register('knight.glb', loadedScene);
 */
export class ModelMeshProvider implements MeshProvider {
  private loader = new GLTFLoader();
  private cache = new Map<string, THREE.Object3D>();

  constructor(private readonly baseDir = '/models/') {}

  /** Заранее загрузить модель (на экране загрузки игры). */
  public async preload(path: string): Promise<void> {
    if (this.cache.has(path)) return;
    const gltf = await this.loader.loadAsync(this.baseDir + path);
    this.cache.set(path, gltf.scene);
  }

  /** Вбросить уже загруженный/собранный объект под путём. */
  public register(path: string, object: THREE.Object3D): void {
    this.cache.set(path, object);
  }

  public has(path: string): boolean {
    return this.cache.has(path);
  }

  public createObject(part: IBodyPartConfig): THREE.Object3D | null {
    const mesh = part.mesh;
    if (mesh.kind !== 'model') return null;
    const src = this.cache.get(mesh.path);
    if (!src) {
      // Модель ещё не загружена — заглушка, чтобы игра не ломалась.
      return new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 0.3, 0.3),
        new THREE.MeshStandardMaterial({ color: '#ff4444' }),
      );
    }
    const instance = clone(src);
    if (mesh.nodeName) {
      const child = instance.getObjectByName(mesh.nodeName);
      if (child) return child;
    }
    return instance;
  }

  public disposeObject(obj: THREE.Object3D): void {
    // Клоны делят ресурсы с оригиналом — ничего не диспоузим,
    // кэш чистится целиком через clear().
  }

  public clear(): void {
    this.cache.clear();
  }
}
