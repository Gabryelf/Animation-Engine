// src/editor/configs/default.ts
import { ICharacterConfig, BodySlot, AnimationType, EasingType } from '@/core/interfaces/ICharacter';
import { HUMANOID_REQUIRED_SLOTS, makePartFromTemplate } from '@/core/config/bodyPartDefaults';
import { CURRENT_VERSION } from '@/core/config/migrate';

export function makeDefaultConfig(): ICharacterConfig {
  const bodyParts = HUMANOID_REQUIRED_SLOTS
    .map(makePartFromTemplate)
    .filter((p): p is NonNullable<typeof p> => p !== null);

  return {
    version: CURRENT_VERSION,
    id: 'editor_humanoid',
    name: 'Editor',
    type: 'humanoid',
    bodyParts,
    animations: [
      // ===== IDLE =====
      {
        id: 'idle', name: 'Idle', type: AnimationType.IDLE, duration: 2, loop: true,
        tracks: [
          {
            target: BodySlot.TORSO, property: 'rotation',
            keyframes: [
              { time: 0, value: { x: 0, y: 0,    z: 0 },    easing: EasingType.EASE_IN_OUT },
              { time: 1, value: { x: 0, y: 0.12, z: 0.03 }, easing: EasingType.EASE_IN_OUT },
              { time: 2, value: { x: 0, y: 0,    z: 0 },    easing: EasingType.EASE_IN_OUT },
            ],
          },
          {
            target: BodySlot.LEFT_FOREARM, property: 'rotation',
            keyframes: [
              { time: 0, value: { x: -0.2, y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
              { time: 1, value: { x: -0.4, y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
              { time: 2, value: { x: -0.2, y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
            ],
          },
          {
            target: BodySlot.RIGHT_FOREARM, property: 'rotation',
            keyframes: [
              { time: 0, value: { x: -0.2, y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
              { time: 1, value: { x: -0.4, y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
              { time: 2, value: { x: -0.2, y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
            ],
          },
        ],
      },
      // ===== WALK =====
      {
        id: 'walk', name: 'Walk', type: AnimationType.WALK, duration: 1, loop: true,
        tracks: [
          {
            target: BodySlot.LEFT_THIGH, property: 'rotation',
            keyframes: [
              { time: 0,   value: { x: -0.6, y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
              { time: 0.5, value: { x:  0.6, y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
              { time: 1,   value: { x: -0.6, y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
            ],
          },
          {
            target: BodySlot.RIGHT_THIGH, property: 'rotation',
            keyframes: [
              { time: 0,   value: { x:  0.6, y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
              { time: 0.5, value: { x: -0.6, y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
              { time: 1,   value: { x:  0.6, y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
            ],
          },
          {
            target: BodySlot.LEFT_SHIN, property: 'rotation',
            keyframes: [
              { time: 0,   value: { x: 0,   y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
              { time: 0.5, value: { x: 0.9, y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
              { time: 1,   value: { x: 0,   y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
            ],
          },
          {
            target: BodySlot.RIGHT_SHIN, property: 'rotation',
            keyframes: [
              { time: 0,   value: { x: 0.9, y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
              { time: 0.5, value: { x: 0,   y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
              { time: 1,   value: { x: 0.9, y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
            ],
          },
          {
            target: BodySlot.LEFT_FOOT, property: 'rotation',
            keyframes: [
              { time: 0,   value: { x: 0,    y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
              { time: 0.5, value: { x: -0.9, y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
              { time: 1,   value: { x: 0,    y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
            ],
          },
          {
            target: BodySlot.RIGHT_FOOT, property: 'rotation',
            keyframes: [
              { time: 0,   value: { x: -0.9, y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
              { time: 0.5, value: { x: 0,    y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
              { time: 1,   value: { x: -0.9, y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
            ],
          },
          {
            target: BodySlot.LEFT_UPPER_ARM, property: 'rotation',
            keyframes: [
              { time: 0,   value: { x:  0.5, y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
              { time: 0.5, value: { x: -0.5, y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
              { time: 1,   value: { x:  0.5, y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
            ],
          },
          {
            target: BodySlot.RIGHT_UPPER_ARM, property: 'rotation',
            keyframes: [
              { time: 0,   value: { x: -0.5, y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
              { time: 0.5, value: { x:  0.5, y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
              { time: 1,   value: { x: -0.5, y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
            ],
          },
          {
            target: BodySlot.LEFT_FOREARM, property: 'rotation',
            keyframes: [
              { time: 0, value: { x: -0.3, y: 0, z: 0 }, easing: EasingType.LINEAR },
            ],
          },
          {
            target: BodySlot.RIGHT_FOREARM, property: 'rotation',
            keyframes: [
              { time: 0, value: { x: -0.3, y: 0, z: 0 }, easing: EasingType.LINEAR },
            ],
          },
        ],
      },
      // ===== ATTACK =====
      {
        id: 'attack', name: 'Attack', type: AnimationType.ATTACK, duration: 1.0, loop: false,
        tracks: [
          {
            target: BodySlot.RIGHT_UPPER_ARM, property: 'rotation',
            keyframes: [
              { time: 0,   value: { x:  0.5, y: 0, z: 0 }, easing: EasingType.EASE_OUT_CUBIC },
              { time: 0.3, value: { x: -1.6, y: 0, z: 0 }, easing: EasingType.EASE_IN_CUBIC },
              { time: 1.0, value: { x:  0.5, y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
            ],
          },
          {
            target: BodySlot.RIGHT_FOREARM, property: 'rotation',
            keyframes: [
              { time: 0,   value: { x: -1.4, y: 0, z: 0 }, easing: EasingType.EASE_OUT_CUBIC },
              { time: 0.3, value: { x: -0.1, y: 0, z: 0 }, easing: EasingType.EASE_IN_CUBIC },
              { time: 1.0, value: { x: -1.4, y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
            ],
          },
          {
            target: BodySlot.TORSO, property: 'rotation',
            keyframes: [
              { time: 0,   value: { x: 0, y:  0.2, z: 0 }, easing: EasingType.EASE_OUT_CUBIC },
              { time: 0.3, value: { x: 0, y: -0.3, z: 0 }, easing: EasingType.EASE_IN_CUBIC },
              { time: 1.0, value: { x: 0, y:  0.2, z: 0 }, easing: EasingType.EASE_IN_OUT },
            ],
          },
        ],
      },
    ],
  };
}