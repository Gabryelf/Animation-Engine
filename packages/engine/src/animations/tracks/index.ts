// packages/engine/src/animations/tracks/index.ts
import { IAnimationTrackData } from '../../core/interfaces/ICharacter';
import { AnimationTrack } from './AnimationTrack';
import { Vec3Track } from './Vec3Track';

export { AnimationTrack } from './AnimationTrack';
export { Vec3Track } from './Vec3Track';
export type { BodyPartAccessor } from './AnimationTrack';

export function createTrack(data: IAnimationTrackData): AnimationTrack {
  // Пока все свойства vec3 — фабрика тривиальна.
  // Когда появятся цвет/quaternion/visibility — расширим здесь.
  return new Vec3Track(data);
}
