// src/characters/humanoid/HumanoidBodyPart.ts
import * as THREE from 'three';
import { BodyPartBase } from '../../core/base/BodyPartBase';
import { IBodyPartConfig } from '../../core/interfaces/ICharacter';

export class HumanoidBodyPart extends BodyPartBase {
  constructor(config: IBodyPartConfig) {
    super(config);
  }

  protected createMesh(): THREE.Mesh {
    const p = this.config.geometry.params;
    let geometry: THREE.BufferGeometry;

    switch (this.config.geometry.type) {
      case 'box':
        geometry = new THREE.BoxGeometry(p.width ?? 0.5, p.height ?? 0.5, p.depth ?? 0.5);
        break;
      case 'sphere':
        geometry = new THREE.SphereGeometry(p.radius ?? 0.3, 32, 32);
        break;
      case 'cylinder':
        geometry = new THREE.CylinderGeometry(
          p.radiusTop ?? 0.2,
          p.radiusBottom ?? 0.2,
          p.height ?? 0.8,
          32,
        );
        break;
      default:
        geometry = new THREE.BoxGeometry(0.5, 0.5, 0.5);
    }

    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color(this.config.material.color),
      metalness: this.config.material.metalness ?? 0,
      roughness: this.config.material.roughness ?? 0.5,
    });

    return new THREE.Mesh(geometry, material);
  }
}