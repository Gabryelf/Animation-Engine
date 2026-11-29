// src/core/interfaces/ICharacter.ts
import type { Vec3 } from '../math/vec3';

export interface ICharacterConfig {
  /** Версия схемы конфига — критично для миграций. */
  version: 1;
  id: string;
  name: string;
  type: 'humanoid' | 'animal' | 'monster';
  bodyParts: IBodyPartConfig[];
  animations: IAnimationClipData[];
}

export interface IBodyPartConfig {
  id: string;
  type: string;
  slot: BodySlot;
  geometry: {
    type: 'box' | 'sphere' | 'cylinder' | 'custom';
    params: Record<string, number>;
  };
  material: {
    color: string;
    metalness?: number;
    roughness?: number;
  };
  /** Rest pose — базовая поза. Анимация смещается от неё. */
  position: Vec3;
  rotation: Vec3;
  scale: Vec3;
}

export enum BodySlot {
  HEAD = 'head',
  TORSO = 'torso',
  LEFT_ARM = 'left_arm',
  RIGHT_ARM = 'right_arm',
  LEFT_LEG = 'left_leg',
  RIGHT_LEG = 'right_leg',
  WEAPON = 'weapon',
  HELMET = 'helmet',
  ARMOR = 'armor',
  ACCESSORY = 'accessory',
}

export enum AnimationType {
  IDLE = 'idle',
  WALK = 'walk',
  RUN = 'run',
  ATTACK = 'attack',
  JUMP = 'jump',
  CUSTOM = 'custom',
}

export enum EasingType {
  LINEAR = 'linear',
  EASE_IN = 'easeIn',
  EASE_OUT = 'easeOut',
  EASE_IN_OUT = 'easeInOut',
  EASE_IN_CUBIC = 'easeInCubic',
  EASE_OUT_CUBIC = 'easeOutCubic',
  EASE_IN_OUT_CUBIC = 'easeInOutCubic',
}

/**
 * Данные клипа. Не содержит ссылок на сцену/персонажа.
 * Может быть сериализован в JSON и передан по сети.
 */
export interface IAnimationClipData {
  id: string;
  name: string;
  type: AnimationType;
  duration: number;
  loop: boolean;
  tracks: IAnimationTrackData[];
}

export type AnimatableProperty = 'position' | 'rotation' | 'scale';

export interface IAnimationTrackData {
  /** К какому суставу применяется. */
  target: BodySlot;
  property: AnimatableProperty;
  keyframes: IKeyframe[];
}

export interface IKeyframe {
  /** Абсолютное время в секундах от начала клипа. */
  time: number;
  /** Значение в локальных координатах сустава (не абсолютное в мире). */
  value: Vec3;
  easing?: EasingType;
}