// packages/engine/src/animations/AnimationClip.ts
import { IAnimationClipData, AnimationType, IAnimationFrameData, AnimationMode, BodySlot } from '../core/interfaces/ICharacter';
import { AnimationTrack, createTrack } from './tracks';

interface FramePose {
  slot: BodySlot;
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number };
  scale: { x: number; y: number; z: number };
}

export class AnimationClip {
  public readonly id: string;
  public readonly name: string;
  public readonly type: AnimationType;
  public readonly duration: number;
  public readonly loop: boolean;
  public readonly mode: AnimationMode;
  public readonly tracks: ReadonlyArray<AnimationTrack>;
  public readonly frames: ReadonlyArray<IAnimationFrameData>;

  constructor(data: IAnimationClipData) {
    this.id = data.id;
    this.name = data.name;
    this.type = data.type;
    this.mode = data.mode ?? 'timeline';
    this.tracks = this.mode === 'timeline' ? data.tracks.map(createTrack) : [];
    this.frames = this.mode === 'sequence' ? (data.frames ?? []) : [];
    this.duration = Math.max(0.0001, data.duration);
    this.loop = data.loop;
  }

  /** Возвращает позу в момент time для sequence-режима. */
  public sampleSequence(time: number): Map<BodySlot, FramePose> | null {
    if (this.mode !== 'sequence' || this.frames.length === 0) return null;

    let t = time;
    if (this.loop) t = t % this.duration;
    else t = Math.min(t, this.duration);

    let acc = 0;
    let frame = this.frames[this.frames.length - 1];
    for (const f of this.frames) {
      if (t < acc + f.duration) { frame = f; break; }
      acc += f.duration;
    }

    const map = new Map<BodySlot, FramePose>();
    for (const p of frame.pose) map.set(p.slot, p);
    return map;
  }

  public getData(): IAnimationClipData {
    return {
      id: this.id,
      name: this.name,
      type: this.type,
      duration: this.duration,
      loop: this.loop,
      mode: this.mode,
      tracks: this.tracks.map((t) => ({
        target: t.target,
        property: t.property,
        keyframes: t.getKeyframes().map((k) => ({
          time: k.time,
          value: { ...k.value },
          easing: k.easing,
        })),
      })),
      frames: this.frames.map((f) => ({
        duration: f.duration,
        pose: f.pose.map((p) => ({
          slot: p.slot,
          position: { ...p.position },
          rotation: { ...p.rotation },
          scale: { ...p.scale },
        })),
        thumbnail: f.thumbnail,
      })),
    };
  }
}