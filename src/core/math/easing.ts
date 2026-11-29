// src/core/math/easing.ts
import { EasingType } from '../interfaces/ICharacter';

export type EasingFn = (t: number) => number;

const linear: EasingFn = (t) => t;

const easeIn: EasingFn = (t) => t * t;

const easeOut: EasingFn = (t) => t * (2 - t);

const easeInOut: EasingFn = (t) =>
  t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;

// Cubic — полезно для «живых» движений, добавим сразу
const easeInCubic: EasingFn = (t) => t * t * t;
const easeOutCubic: EasingFn = (t) => 1 - Math.pow(1 - t, 3);
const easeInOutCubic: EasingFn = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

const registry: Record<EasingType, EasingFn> = {
  [EasingType.LINEAR]: linear,
  [EasingType.EASE_IN]: easeIn,
  [EasingType.EASE_OUT]: easeOut,
  [EasingType.EASE_IN_OUT]: easeInOut,
  [EasingType.EASE_IN_CUBIC]: easeInCubic,
  [EasingType.EASE_OUT_CUBIC]: easeOutCubic,
  [EasingType.EASE_IN_OUT_CUBIC]: easeInOutCubic,
};

export function getEasing(type: EasingType | undefined): EasingFn {
  if (!type) return linear;
  return registry[type] ?? linear;
}