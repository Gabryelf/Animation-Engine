// packages/engine/src/render/three/providers/PrimitiveMeshProvider.ts
import * as THREE from 'three';
import type { IBodyPartConfig } from '../../../core/interfaces/ICharacter';
import type { MeshProvider } from './MeshProvider';

export class PrimitiveMeshProvider implements MeshProvider {
  public createObject(part: IBodyPartConfig): THREE.Object3D | null {
    const mesh = part.mesh;
    if (mesh.kind !== 'primitive') return null;
    const p = mesh.params;
    let geometry: THREE.BufferGeometry;
    switch (mesh.type) {
      case 'box':
        geometry = new THREE.BoxGeometry(p.width ?? 0.5, p.height ?? 0.5, p.depth ?? 0.5);
        break;
      case 'sphere':
        geometry = new THREE.SphereGeometry(p.radius ?? 0.3, 32, 32);
        break;
      case 'cylinder':
        geometry = new THREE.CylinderGeometry(
          p.radiusTop ?? 0.2, p.radiusBottom ?? 0.2, p.height ?? 0.8, 32,
        );
        break;
      case 'capsule':
        geometry = new THREE.CapsuleGeometry(
          p.radius ?? 0.1, p.length ?? 0.3,
          p.capSegments ?? 6, p.radialSegments ?? 16,
        );
        break;
      case 'torso':
        geometry = new THREE.CylinderGeometry(
          p.radiusTop ?? 0.30, p.radiusBottom ?? 0.24, p.height ?? 0.55, 32,
        );
        break;
      case 'head':
        geometry = new THREE.SphereGeometry(p.radius ?? 0.21, 32, 32);
        break;
      default:
        geometry = new THREE.BoxGeometry(0.5, 0.5, 0.5);
    }
    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color(part.material.color),
      metalness: part.material.metalness ?? 0,
      roughness: part.material.roughness ?? 0.5,
    });
    const m = new THREE.Mesh(geometry, material);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  public disposeObject(obj: THREE.Object3D): void {
    obj.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      if (m.material) {
        if (Array.isArray(m.material)) m.material.forEach((mm) => mm.dispose());
        else (m.material as THREE.Material).dispose();
      }
    });
  }
}