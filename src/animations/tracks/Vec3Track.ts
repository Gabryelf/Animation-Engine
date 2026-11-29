// src/animations/tracks/Vec3Track.ts
import { AnimationTrack, BodyPartAccessor } from './AnimationTrack';
import { IAnimationTrackData, AnimatableProperty } from '../../core/interfaces/ICharacter';
import { getEasing } from '../../core/math/easing';
import { lerpVec3, vec3 } from '../../core/math/vec3';

/**
 * Трек для position/rotation/scale.
 * Интерполирует локальное значение и применяет к части.
 */
export class Vec3Track extends AnimationTrack {
  private readonly scratch = vec3();

  constructor(data: IAnimationTrackData) {
    super(data);
  }

  public apply(time: number, part: BodyPartAccessor): void {
    const { prev, next, t } = this.findSegment(time);
    // Easing берётся из prev — это стандарт (easing описывает «путь к next»).
    const eased = getEasing(prev.easing)(t);
    lerpVec3(prev.value, next.value, eased, this.scratch);

    switch (this.property) {
      case 'position': part.setPosition(this.scratch); break;
      case 'rotation': part.setRotation(this.scratch); break;
      case 'scale':    part.setScale(this.scratch);    break;
    }
  }
}