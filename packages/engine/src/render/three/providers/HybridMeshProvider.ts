// packages/engine/src/render/three/providers/HybridMeshProvider.ts
import * as THREE from 'three';
import type { IBodyPartConfig } from '../../../core/interfaces/ICharacter';
import type { MeshProvider } from './MeshProvider';
import { PrimitiveMeshProvider } from './PrimitiveMeshProvider';
import { ModelMeshProvider } from './ModelMeshProvider';

/**
 * Гибрид: primitive или model в зависимости от part.mesh.kind.
 * Модель берётся из ModelMeshProvider (кэш). Если её нет — вернёт
 * wireframe-заглушку; параллельно вызывает ensure(path), чтобы
 * хост подгрузил и перерисовал.
 */
export class HybridMeshProvider implements MeshProvider {
  private readonly primitive = new PrimitiveMeshProvider();
  private readonly model: ModelMeshProvider;

  constructor(baseDir = '/assets/models/') {
    this.model = new ModelMeshProvider(baseDir);
  }

  public registerModel(path: string, obj: THREE.Object3D): void {
    this.model.register(path, obj);
  }
  public hasModel(path: string): boolean { return this.model.has(path); }

  public createObject(part: IBodyPartConfig): THREE.Object3D | null {
    if (part.mesh.kind === 'model') {
      const has = this.model.has(part.mesh.path);
      const obj = this.model.createObject(part);
      if (obj) {
        obj.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(obj);
        const size = new THREE.Vector3();
        box.getSize(size);
        const center = new THREE.Vector3();
        box.getCenter(center);
        console.log(
          '[Hybrid]', part.slot,
          'path=', part.mesh.path,
          'cached=', has,
          'size=', size.x.toFixed(2), size.y.toFixed(2), size.z.toFixed(2),
          'worldCenter=', center.x.toFixed(2), center.y.toFixed(2), center.z.toFixed(2),
          'visible=', obj.visible,
        );
      }
      return obj;
    }
    return this.primitive.createObject(part);
  }

  public disposeObject(obj: THREE.Object3D): void {
    this.primitive.disposeObject(obj);
    this.model.disposeObject(obj);
  }
}