// src/animations/AnimationClip.ts
import { IAnimationClipData } from '../core/interfaces/ICharacter';
import { AnimationTrack, createTrack } from './tracks';

export class AnimationClip {
  public readonly id: string;
  public readonly name: string;
  public readonly duration: number;
  public readonly loop: boolean;
  public readonly tracks: ReadonlyArray<AnimationTrack>;

  constructor(data: IAnimationClipData) {
    this.id = data.id;
    this.name = data.name;
    this.duration = Math.max(0.0001, data.duration); // защита от 0
    this.loop = data.loop;
    this.tracks = data.tracks.map(createTrack);
  }

  /** Время с учётом loop-режима (без изменения внешнего счётчика). */
  public wrapTime(time: number): number {
    if (!this.loop) return Math.min(time, this.duration);
    if (time <= this.duration) return time;
    return time % this.duration;
  }

  public getData(): IAnimationClipData {
    // Возвращаем глубокую копию, чтобы никто не мутировал внутренние данные.
    return {
      id: this.id,
      name: this.name,
      type: 'custom' as any, // см. ниже
      duration: this.duration,
      loop: this.loop,
      tracks: this.tracks.map((t) => ({
        target: t.target,
        property: t.property,
        keyframes: (t as any).keyframes.map((k: any) => ({
          time: k.time,
          value: { ...k.value },
          easing: k.easing,
        })),
      })),
    };
  }
}