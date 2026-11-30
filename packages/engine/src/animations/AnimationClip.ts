// packages/engine/src/animations/AnimationClip.ts
import { IAnimationClipData, AnimationType } from '../core/interfaces/ICharacter';
import { AnimationTrack, createTrack } from './tracks';

export class AnimationClip {
  public readonly id: string;
  public readonly name: string;
  public readonly type: AnimationType;
  public readonly duration: number;
  public readonly loop: boolean;
  public readonly tracks: ReadonlyArray<AnimationTrack>;

  constructor(data: IAnimationClipData) {
    this.id = data.id;
    this.name = data.name;
    this.type = data.type;
    this.duration = Math.max(0.0001, data.duration);
    this.loop = data.loop;
    this.tracks = data.tracks.map(createTrack);
  }

  public wrapTime(time: number): number {
    if (!this.loop) return Math.min(time, this.duration);
    if (time <= this.duration) return time;
    return time % this.duration;
  }

  public getData(): IAnimationClipData {
    return {
      id: this.id,
      name: this.name,
      type: this.type,
      duration: this.duration,
      loop: this.loop,
      tracks: this.tracks.map((t) => ({
        target: t.target,
        property: t.property,
        keyframes: t.getKeyframes().map((k) => ({
          time: k.time,
          value: { ...k.value },
          easing: k.easing,
        })),
      })),
    };
  }
}
