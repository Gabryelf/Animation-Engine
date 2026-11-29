// src/characters/humanoid/HumanoidBodyPart.ts
import * as THREE from 'three';
import { BodyPartBase } from '../../core/base/BodyPartBase';
import { IBodyPartConfig } from '../../core/interfaces/ICharacter';

export class HumanoidBodyPart extends BodyPartBase {
    constructor(config: IBodyPartConfig) {
        super(config);
    }

    protected createMesh(): THREE.Mesh {
        let geometry: THREE.BufferGeometry;

        switch (this.config.geometry.type) {
            case 'box':
                geometry = new THREE.BoxGeometry(
                    this.config.geometry.params.width || 1,
                    this.config.geometry.params.height || 1,
                    this.config.geometry.params.depth || 1
                );
                break;
            case 'sphere':
                geometry = new THREE.SphereGeometry(
                    this.config.geometry.params.radius || 0.5,
                    32,
                    32
                );
                break;
            case 'cylinder':
                geometry = new THREE.CylinderGeometry(
                    this.config.geometry.params.radiusTop || 0.5,
                    this.config.geometry.params.radiusBottom || 0.5,
                    this.config.geometry.params.height || 1,
                    32
                );
                break;
            default:
                geometry = new THREE.BoxGeometry(1, 1, 1);
        }

        const material = new THREE.MeshStandardMaterial({
            color: new THREE.Color(this.config.material.color),
            metalness: this.config.material.metalness || 0,
            roughness: this.config.material.roughness || 0.5
        });

        return new THREE.Mesh(geometry, material);
    }
}