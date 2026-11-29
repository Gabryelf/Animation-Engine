// src/core/base/CharacterBase.ts
import * as THREE from 'three';
import { ICharacterConfig, IAnimationClipData, BodySlot } from '../interfaces/ICharacter';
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

  /** Абстрактная инициализация — гуманоид собирает свои части. */
  protected abstract initialize(): void;

  /** Фабричный метод — наследники переопределяют, какой BodyPart создавать. */
  protected abstract createBodyPart(config: import('../interfaces/ICharacter').IBodyPartConfig): BodyPartBase;

  protected registerClips(data: IAnimationClipData[]): void {
    for (const clipData of data) {
      this.mixer.registerClip(new AnimationClip(clipData));
    }
  }

  /** Реализация MixerTarget. */
  public getAccessor(slot: BodySlot): BodyPartAccessor | undefined {
    const part = this.bodyParts.get(slot);
    if (!part) return undefined;
    return part.getAccessor();
  }

  public addBodyPart(part: BodyPartBase): void {
    this.bodyParts.set(part.getSlot(), part);
    this.mesh.add(part.getMesh());
  }

  public getBodyPart(slot: BodySlot): BodyPartBase | undefined {
    return this.bodyParts.get(slot);
  }

  public getMesh(): THREE.Group { return this.mesh; }
  public getMixer(): AnimationMixer { return this.mixer; }
  public getConfig(): ICharacterConfig { return this.config; }

  public update(dt: number): void {
    this.mixer.update(dt);
    this.bodyParts.forEach((p) => p.update(dt));
  }

  public dispose(): void {
    this.bodyParts.forEach((p) => p.dispose());
    this.scene.remove(this.mesh);
  }

  // src/core/base/CharacterBase.ts
public replacePart(config: IBodyPartConfig): void {
    const existing = this.bodyParts.get(config.slot);
    if (existing) {
      this.mesh.remove(existing.getMesh());
      existing.dispose();
      this.bodyParts.delete(config.slot);
    }
    this.addBodyPart(this.createBodyPart(config));
  }
  
}