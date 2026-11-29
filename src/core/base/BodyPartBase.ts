// src/core/base/BodyPartBase.ts
import * as THREE from 'three';
import { IBodyPartConfig, BodySlot } from '../interfaces/ICharacter';

export abstract class BodyPartBase {
    protected config: IBodyPartConfig;
    protected mesh: THREE.Mesh;
    protected slot: BodySlot;

    constructor(config: IBodyPartConfig) {
        this.config = config;
        this.slot = config.slot as BodySlot;
        this.mesh = this.createMesh();
        this.applyTransform();
    }

    protected abstract createMesh(): THREE.Mesh;

    protected applyTransform(): void {
        const { position, rotation, scale } = this.config;
        
        this.mesh.position.set(position.x, position.y, position.z);
        this.mesh.rotation.set(rotation.x, rotation.y, rotation.z);
        this.mesh.scale.set(scale.x, scale.y, scale.z);
    }

    public getMesh(): THREE.Mesh {
        return this.mesh;
    }

    public getSlot(): BodySlot {
        return this.slot;
    }

    public getConfig(): IBodyPartConfig {
        return this.config;
    }

    public update(deltaTime: number): void {
        // Переопределяется в наследниках для специфичной логики
    }

    public dispose(): void {
        this.mesh.geometry.dispose();
        if (this.mesh.material instanceof THREE.Material) {
            this.mesh.material.dispose();
        }
    }
}