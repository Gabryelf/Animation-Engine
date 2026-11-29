// src/core/base/CharacterBase.ts
import * as THREE from 'three';
import {
  ICharacterConfig, IAnimationClipData, IBodyPartConfig, BodySlot,
} from '../interfaces/ICharacter';
import { BodyPartBase } from './BodyPartBase';
import { AnimationMixer, MixerTarget } from '../../animations/AnimationMixer';
import { AnimationClip } from '../../animations/AnimationClip';
import { BodyPartAccessor } from '../../animations/tracks';

export abstract class CharacterBase implements MixerTarget {
  protected config: ICharacterConfig;
  protected scene: THREE.Scene;
  protected mesh: THREE.Group;
  protected bodyParts = new Map<BodySlot, BodyPartBase>();
  protected mixer: AnimationMixer;

  constructor(config: ICharacterConfig, scene: THREE.Scene) {
    this.config = config;
    this.scene = scene;
    this.mesh = new THREE.Group();
    this.mixer = new AnimationMixer(this);
    this.initialize();
    this.registerClips(config.animations ?? []);
  }

  protected abstract initialize(): void;
  protected abstract createBodyPart(config: IBodyPartConfig): BodyPartBase;

  protected registerClips(data: IAnimationClipData[]): void {
    for (const clipData of data) {
      this.mixer.registerClip(new AnimationClip(clipData));
    }
  }

  public getAccessor(slot: BodySlot): BodyPartAccessor | undefined {
    const part = this.bodyParts.get(slot);
    return part?.getAccessor();
  }

  public addBodyPart(part: BodyPartBase): void {
    this.bodyParts.set(part.getSlot(), part);
  }

  public getBodyPart(slot: BodySlot): BodyPartBase | undefined {
    return this.bodyParts.get(slot);
  }

  public getMesh(): THREE.Group { return this.mesh; }
  public getMixer(): AnimationMixer { return this.mixer; }
  public getConfig(): ICharacterConfig { return this.config; }

  /** Обновление иерархии + синхронизация config.bodyParts. */
  public replacePart(config: IBodyPartConfig): void {
    const existing = this.bodyParts.get(config.slot);
    if (existing) {
      existing.getMesh().removeFromParent();
      existing.dispose();
      this.bodyParts.delete(config.slot);
    }

    // синхронизируем с config
    const idx = this.config.bodyParts.findIndex((p) => p.slot === config.slot);
    if (idx >= 0) this.config.bodyParts[idx] = config;
    else this.config.bodyParts.push(config);

    this.addBodyPart(this.createBodyPart(config));
    this.rebuildHierarchy();
  }

  protected rebuildHierarchy(): void {
    this.mesh.clear();
    for (const part of this.bodyParts.values()) {
      const parentSlot = part.getConfig().parent;
      const parentPart = parentSlot ? this.bodyParts.get(parentSlot) : undefined;
      const target = parentPart ? parentPart.getMesh() : this.mesh;
      target.add(part.getMesh());
    }
  }

  public update(dt: number): void {
    this.mixer.update(dt);
    this.bodyParts.forEach((p) => p.update(dt));
  }

  public dispose(): void {
    this.bodyParts.forEach((p) => p.dispose());
    this.bodyParts.clear();
    this.scene.remove(this.mesh);
  }
}