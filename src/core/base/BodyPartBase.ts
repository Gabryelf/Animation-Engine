// src/core/base/BodyPartBase.ts
import * as THREE from 'three';
import { IBodyPartConfig, BodySlot } from '../interfaces/ICharacter';
import { BodyPartAccessor } from '../../animations/tracks';
import type { Vec3 } from '../math/vec3';

export abstract class BodyPartBase {
  protected config: IBodyPartConfig;
  protected mesh: THREE.Mesh;
  protected slot: BodySlot;

  constructor(config: IBodyPartConfig) {
    this.config = config;
    this.slot = config.slot;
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

  public getMesh(): THREE.Mesh { return this.mesh; }
  public getSlot(): BodySlot { return this.slot; }
  public getConfig(): IBodyPartConfig { return this.config; }

  /** Мост между анимационным слоем (Vec3) и three.js. */
  public getAccessor(): BodyPartAccessor {
    const mesh = this.mesh;
    return {
      getPosition: () => ({ x: mesh.position.x, y: mesh.position.y, z: mesh.position.z }),
      getRotation: () => ({ x: mesh.rotation.x, y: mesh.rotation.y, z: mesh.rotation.z }),
      getScale:    () => ({ x: mesh.scale.x,    y: mesh.scale.y,    z: mesh.scale.z }),
      setPosition: (v: Vec3) => mesh.position.set(v.x, v.y, v.z),
      setRotation: (v: Vec3) => mesh.rotation.set(v.x, v.y, v.z),
      setScale:    (v: Vec3) => mesh.scale.set(v.x, v.y, v.z),
    };
  }

  public update(_dt: number): void {}
  public dispose(): void {
    this.mesh.geometry.dispose();
    if (this.mesh.material instanceof THREE.Material) this.mesh.material.dispose();
  }
}