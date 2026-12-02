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
      /**
       * false — не подгонять модель автоматически (не масштабировать и не
       * центрировать). Полезно, когда размеры подобраны вручную (Tinkercad)
       * и авто-подгонка их перетирает. По умолчанию true.
       */
      autoFit?: boolean;
    };

export interface ICharacterConfig {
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
  /**
   * Точка спавна: позиция части задаётся смещением от родителя.
   * Наследование движения родителя — только через follow.
   */
  parent?: BodySlot;
  /**
   * Режим следования («марионетка»):
   *  - undefined — как раньше: часть наследует позицию и поворот parent;
   *  - null      — свободная часть: сидит в точке спавна, ни за кем не ходит;
   *  - объект    — добровольная привязка: следовать за target
   *                (перемещение и/или поворот — по флагам).
   * Масштаб ни в одном режиме не наследуется от родителя.
   */
  follow?: IFollowConfig | null;
  mesh: MeshSource;
  material: {
    color: string;
    metalness?: number;
    roughness?: number;
  };
  position: Vec3;
  rotation: Vec3;
  scale: Vec3;
}

/** Добровольная привязка «марионетка». */
export interface IFollowConfig {
  /** За каким слотом следовать. Если не задан — за parent. */
  target?: BodySlot;
  /** Следовать за перемещением цели (по умолчанию true). */
  position?: boolean;
  /** Следовать за поворотом цели (по умолчанию true). */
  rotation?: boolean;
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

/** Режим клипа: покадровый или по ключевым кадрам с интерполяцией. */
export type AnimationMode = 'timeline' | 'sequence';

/** Один кадр sequence-клипа: поза всех частей. */
export interface IAnimationFrameData {
  /** Поза каждой части в этом кадре. */
  pose: Array<{
    slot: BodySlot;
    position: Vec3;
    rotation: Vec3;
    scale: Vec3;
  }>;
  /** Длительность кадра (сек). */
  duration: number;
  /** Превью (base64 PNG или URL), опционально. */
  thumbnail?: string;
}

export interface IAnimationClipData {
  id: string;
  name: string;
  type: AnimationType;
  duration: number;
  loop: boolean;
  /** timeline — keyframes с интерполяцией, sequence — покадрово. */
  mode?: AnimationMode;
  /** Для mode = 'timeline'. */
  tracks: IAnimationTrackData[];
  /** Для mode = 'sequence'. */
  frames?: IAnimationFrameData[];
  editor?: {
    frameRate?: number;
    description?: string;
  };
  /** true — встроенный клип, нельзя удалить. */
  builtin?: boolean;
}

export type AnimatableProperty = 'position' | 'rotation' | 'scale';

export interface IAnimationTrackData {
  target: BodySlot;
  property: AnimatableProperty;
  keyframes: IKeyframe[];
}

export interface IKeyframe {
  time: number;
  value: Vec3;
  easing?: EasingType;
}
