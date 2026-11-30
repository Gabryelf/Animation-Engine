// packages/engine/src/render/three/providers/MeshProvider.ts
import * as THREE from 'three';
import type { IBodyPartConfig } from '../../../core/interfaces/ICharacter';

/**
 * Фабрика визуала для одной части тела.
 * PrimitiveMeshProvider — боксы/сферы/цилиндры.
 * ModelMeshProvider — модели из файлов (glb/gltf).
 */
export interface MeshProvider {
  createObject(part: IBodyPartConfig): THREE.Object3D | null;
  disposeObject(obj: THREE.Object3D): void;
}
