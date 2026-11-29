// src/animations/AnimationMixer.ts
import { AnimationClip } from './AnimationClip';
import { BodySlot } from '../core/interfaces/ICharacter';
import { BodyPartAccessor } from './tracks';
import { clamp01 } from '../core/math/vec3';

export interface MixerTarget {
  /** Возвращает accessor для слота или undefined, если части нет. */
  getAccessor(slot: BodySlot): BodyPartAccessor | undefined;
}

interface ActiveClip {
  clip: AnimationClip;
  /** Собственное «внутреннее» время клипа. */
  time: number;
  /** Вес [0..1]; при cross-fade плавно переходит. */
  weight: number;
  /** Целевой вес для автоматического fade. */
  targetWeight: number;
  /** Скорость изменения веса (1/сек). 0 — не менять. */
  weightSpeed: number;
  /** Уже проигрывается? */
  playing: boolean;
}

export class AnimationMixer {
  private readonly target: MixerTarget;
  private readonly clips = new Map<string, AnimationClip>();
  private readonly active = new Map<string, ActiveClip>();

  constructor(target: MixerTarget) {
    this.target = target;
  }

  public registerClip(clip: AnimationClip): void {
    this.clips.set(clip.id, clip);
  }

  public hasClip(id: string): boolean {
    return this.clips.has(id);
  }

  /**
   * Запустить клип. Если `fadeIn > 0`, вес плавно нарастает от 0 до 1,
   * а все остальные активные клипы плавно уходят в 0 (cross-fade).
   */
  public play(clipId: string, fadeIn = 0, exclusive = true): void {
    const clip = this.clips.get(clipId);
    if (!clip) throw new Error(`Unknown clip: ${clipId}`);

    if (exclusive) {
      for (const [id, a] of this.active) {
        if (id !== clipId) this.beginFadeOut(a, fadeIn);
      }
    }

    let active = this.active.get(clipId);
    if (!active) {
      active = {
        clip,
        time: 0,
        weight: fadeIn > 0 ? 0 : 1,
        targetWeight: 1,
        weightSpeed: fadeIn > 0 ? 1 / fadeIn : 0,
        playing: true,
      };
      this.active.set(clipId, active);
    } else {
      active.playing = true;
      active.targetWeight = 1;
      active.weightSpeed = fadeIn > 0 ? 1 / fadeIn : 0;
      if (fadeIn === 0) active.weight = 1;
      // Перезапускать с 0? Нет — для повторного play обычно хочется restart.
      active.time = 0;
    }
  }

  public stop(clipId?: string, fadeOut = 0): void {
    if (clipId) {
      const a = this.active.get(clipId);
      if (a) this.beginFadeOut(a, fadeOut);
      return;
    }
    for (const a of this.active.values()) this.beginFadeOut(a, fadeOut);
  }

  private beginFadeOut(a: ActiveClip, fadeOut: number): void {
    a.targetWeight = 0;
    a.weightSpeed = fadeOut > 0 ? 1 / fadeOut : 0;
    if (fadeOut === 0) {
      a.weight = 0;
      a.playing = false;
    }
  }

  public update(dt: number): void {
    // 1. Обновляем веса и время, удаляем мёртвые клипы.
    for (const [id, a] of this.active) {
      if (a.weightSpeed > 0) {
        const dir = Math.sign(a.targetWeight - a.weight);
        a.weight += dir * a.weightSpeed * dt;
        if ((dir > 0 && a.weight >= a.targetWeight) ||
            (dir < 0 && a.weight <= a.targetWeight) ||
            dir === 0) {
          a.weight = a.targetWeight;
          a.weightSpeed = 0;
        }
      }
      a.weight = clamp01(a.weight);

      if (a.playing) {
        a.time += dt;
        if (a.time > a.clip.duration) {
          if (a.clip.loop) a.time = a.clip.duration > 0 ? a.time % a.clip.duration : 0;
          else {
            a.time = a.clip.duration;
            a.playing = false;
          }
        }
      }

      if (!a.playing && a.weight <= 0) {
        this.active.delete(id);
      }
    }

    // 2. Собираем итоговые значения по (slot, property) и применяем один раз.
    // Это решает проблему «два трека перетирают друг друга»:
    // мы смешиваем их с весами перед применением.
    type Key = `${BodySlot}:${string}`;
    const acc = new Map<Key, { slot: BodySlot; property: string; value: {x:number;y:number;z:number}; weight: number }>();

    for (const a of this.active.values()) {
      if (a.weight <= 0) continue;
      for (const track of a.clip.tracks) {
        const key = `${track.target}:${track.property}` as Key;
        // Извлекаем значение трека через фиктивный accessor.
        const tmp = createCaptureAccessor();
        track.apply(a.time, tmp);
        const v = tmp.captured(track.property);
        if (!v) continue;

        const cur = acc.get(key);
        if (!cur) {
          acc.set(key, {
            slot: track.target,
            property: track.property,
            value: { x: v.x * a.weight, y: v.y * a.weight, z: v.z * a.weight },
            weight: a.weight,
          });
        } else {
          cur.value.x += v.x * a.weight;
          cur.value.y += v.y * a.weight;
          cur.value.z += v.z * a.weight;
          cur.weight += a.weight;
        }
      }
    }

    // 3. Применяем смешанные значения к сценам.
    for (const { slot, property, value, weight } of acc.values()) {
      const part = this.target.getAccessor(slot);
      if (!part) continue;
      const w = weight > 0 ? weight : 1;
      const finalV = { x: value.x / w, y: value.y / w, z: value.z / w };
      if (property === 'position') part.setPosition(finalV);
      else if (property === 'rotation') part.setRotation(finalV);
      else if (property === 'scale') part.setScale(finalV);
    }
  }

  public getActiveClipIds(): string[] {
    const out: string[] = [];
    for (const [id, a] of this.active) {
      if (a.playing && a.weight > 0) out.push(id);
    }
    return out;
  }
}

/** Вспомогательный accessor, который просто запоминает что в него записали. */
function createCaptureAccessor(): BodyPartAccessor & { captured(p: string): { x:number;y:number;z:number } | undefined } {
  const store: Record<string, { x:number;y:number;z:number }> = {};
  return {
    getPosition: () => store.position ?? { x:0,y:0,z:0 },
    getRotation: () => store.rotation ?? { x:0,y:0,z:0 },
    getScale:    () => store.scale    ?? { x:0,y:0,z:0 },
    setPosition: (v) => { store.position = { ...v }; },
    setRotation: (v) => { store.rotation = { ...v }; },
    setScale:    (v) => { store.scale    = { ...v }; },
    captured: (p) => store[p],
  };
}