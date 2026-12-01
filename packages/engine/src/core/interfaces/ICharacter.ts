// packages/engine/src/core/interfaces/ICharacter.ts
import type { Vec3 } from '../math/vec3';

/** Источник визуала части: примитив или модель (glb/gltf). */
export type MeshSource =
  | {
      kind: 'primitive';
      type: 'box' | 'sphere' | 'cylinder' | 'capsule' | 'torso' | 'head';
      params: Record<string, number>;
    }
  | {
      kind: 'model';
      path: string;
      nodeName?: string;
    };

export interface ICharacterConfig {
  /** Версия схемы конфига — критично для миграций. */
  version: number;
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
  /** К какому слоту крепится. Если не задан — к корню. */
  parent?: BodySlot;
  mesh: MeshSource;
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
  HIPS = 'hips',
  TORSO = 'torso',
  NECK = 'neck',
  HEAD = 'head',
  LEFT_UPPER_ARM = 'left_upper_arm',
  LEFT_FOREARM   = 'left_forearm',
  LEFT_HAND      = 'left_hand',
  RIGHT_UPPER_ARM = 'right_upper_arm',
  RIGHT_FOREARM   = 'right_forearm',
  RIGHT_HAND      = 'right_hand',
  LEFT_THIGH  = 'left_thigh',
  LEFT_SHIN   = 'left_shin',
  LEFT_FOOT   = 'left_foot',
  RIGHT_THIGH = 'right_thigh',
  RIGHT_SHIN  = 'right_shin',
  RIGHT_FOOT  = 'right_foot',
  WEAPON = 'weapon',
  HELMET = 'helmet',
  ARMOR = 'armor',
  ACCESSORY = 'accessory',
  EFFECT = 'effect',
}

/** Слоты, относящиеся к слою «экипировка/эффекты». */
export const EQUIPMENT_SLOTS: readonly BodySlot[] = [
  BodySlot.WEAPON,
  BodySlot.HELMET,
  BodySlot.ARMOR,
  BodySlot.ACCESSORY,
  BodySlot.EFFECT,
];

export type CharacterLayer = 'base' | 'equipment';

export function layerOfSlot(slot: BodySlot): CharacterLayer {
  return (EQUIPMENT_SLOTS as readonly BodySlot[]).includes(slot) ? 'equipment' : 'base';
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

export interface IAnimationClipData {
  id: string;
  name: string;
  type: AnimationType;
  duration: number;
  loop: boolean;
  tracks: IAnimationTrackData[];
  /** v3: метаданные редактора. */
  editor?: {
    frameRate?: number;
    description?: string;
  };
}

export type AnimatableProperty = 'position' | 'rotation' | 'scale';

export interface IAnimationTrackData {
  target: BodySlot;
  property: AnimatableProperty;
  keyframes: IKeyframe[];
}

export interface IKeyframe {
  /** Абсолютное время в секундах от начала клипа. */
  time: number;
  /** Значение в локальных координатах сустава. */
  value: Vec3;
  easing?: EasingType;
}