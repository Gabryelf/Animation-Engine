// packages/engine/src/character/Character.ts
import { ICharacterConfig, IBodyPartConfig, BodySlot } from '../core/interfaces/ICharacter';
import { Skeleton } from '../skeleton/Skeleton';
import { AnimationMixer, MixerTarget } from '../animations/AnimationMixer';
import { AnimationClip } from '../animations/AnimationClip';
import type { BodyPartAccessor } from '../animations/tracks/AnimationTrack';
import type { ICharacterRenderer } from '../render/ICharacterRenderer';

/**
 * Персонаж = скелет + анимации + рендер-слой.
 * Логика не зависит от three.js: замените renderer — и это уже не three.
 */
export class Character implements MixerTarget {
  readonly skeleton: Skeleton;
  readonly renderer: ICharacterRenderer;

  private readonly mixer: AnimationMixer;

  constructor(public readonly config: ICharacterConfig, renderer: ICharacterRenderer) {
    this.renderer = renderer;
    this.skeleton = new Skeleton(config.bodyParts);
    renderer.build(config);
    this.mixer = new AnimationMixer(this);
    for (const data of config.animations ?? []) {
      this.mixer.registerClip(new AnimationClip(data));
    }
  }

  public getAccessor(slot: BodySlot): BodyPartAccessor | undefined {
    return this.skeleton.getAccessor(slot);
  }

  public getMixer(): AnimationMixer {
    return this.mixer;
  }

  public getBodyPart(slot: BodySlot) {
    return this.skeleton.get(slot);
  }

  /** Заменить часть: обновляет скелет, конфиг и визуал. */
  public replacePart(part: IBodyPartConfig): void {
    this.skeleton.applyPart(part);
    const idx = this.config.bodyParts.findIndex((p) => p.slot === part.slot);
    if (idx >= 0) this.config.bodyParts[idx] = part;
    else this.config.bodyParts.push(part);
    this.renderer.replacePart(part);
  }

  public update(dt: number): void {
    this.mixer.update(dt);
    this.renderer.sync(this.skeleton);
  }

  public dispose(): void {
    this.renderer.dispose();
  }
}
