// src/animations/tracks/AnimationTrack.ts
import type {
    BodySlot, IAnimationTrackData, IKeyframe, AnimatableProperty,
  } from '../../core/interfaces/ICharacter';
  import type { Vec3 } from '../../core/math/vec3';
  
  export interface BodyPartAccessor {
    getPosition(): Vec3;
    getRotation(): Vec3;
    getScale(): Vec3;
    setPosition(v: Vec3): void;
    setRotation(v: Vec3): void;
    setScale(v: Vec3): void;
  }
  
  export abstract class AnimationTrack {
    public readonly target: BodySlot;
    public readonly property: AnimatableProperty;
    protected readonly _keyframes: IKeyframe[];
  
    constructor(data: IAnimationTrackData) {
      this.target = data.target;
      this.property = data.property;
      this._keyframes = [...data.keyframes].sort((a, b) => a.time - b.time);
      if (this._keyframes.length === 0) {
        throw new Error(`Track ${data.target}.${data.property} has no keyframes`);
      }
    }
  
    /** Публичный доступ к ключам для таймлайна и сериализации. */
    public getKeyframes(): ReadonlyArray<IKeyframe> {
      return this._keyframes;
    }
  
    public abstract apply(time: number, part: BodyPartAccessor): void;
  
    protected findSegment(time: number): { prev: IKeyframe; next: IKeyframe; t: number } {
      const kfs = this._keyframes;
      if (time <= kfs[0].time) return { prev: kfs[0], next: kfs[0], t: 0 };
      const last = kfs[kfs.length - 1];
      if (time >= last.time) return { prev: last, next: last, t: 0 };
  
      let lo = 0;
      let hi = kfs.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (kfs[mid].time <= time) lo = mid;
        else hi = mid;
      }
      const prev = kfs[lo];
      const next = kfs[hi];
      const span = next.time - prev.time;
      const t = span > 0 ? (time - prev.time) / span : 0;
      return { prev, next, t };
    }
  }