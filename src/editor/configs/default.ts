// src/editor/configs/default.ts
import { ICharacterConfig, BodySlot, AnimationType, EasingType } from '@/core/interfaces/ICharacter';

const HALF_PI = Math.PI / 2;

export function makeDefaultConfig(): ICharacterConfig {
  return {
    version: 1,
    id: 'editor_humanoid',
    name: 'Editor',
    type: 'humanoid',
    bodyParts: [
      {
        id: 'torso', type: 'torso', slot: BodySlot.TORSO,
        geometry: { type: 'box', params: { width: 0.8, height: 1.2, depth: 0.4 } },
        material: { color: '#4a90e2' },
        position: { x: 0, y: 1.2, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      },
      {
        id: 'head', type: 'head', slot: BodySlot.HEAD,
        geometry: { type: 'sphere', params: { radius: 0.3 } },
        material: { color: '#ffdbac' },
        position: { x: 0, y: 2.1, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      },
      {
        id: 'left_arm', type: 'arm', slot: BodySlot.LEFT_ARM,
        geometry: { type: 'cylinder', params: { radiusTop: 0.15, radiusBottom: 0.15, height: 0.8 } },
        material: { color: '#ffdbac' },
        position: { x: -0.6, y: 1.6, z: 0 },
        rotation: { x: 0, y: 0, z: HALF_PI },
        scale: { x: 1, y: 1, z: 1 },
      },
      {
        id: 'right_arm', type: 'arm', slot: BodySlot.RIGHT_ARM,
        geometry: { type: 'cylinder', params: { radiusTop: 0.15, radiusBottom: 0.15, height: 0.8 } },
        material: { color: '#ffdbac' },
        position: { x: 0.6, y: 1.6, z: 0 },
        rotation: { x: 0, y: 0, z: -HALF_PI },
        scale: { x: 1, y: 1, z: 1 },
      },
      {
        id: 'left_leg', type: 'leg', slot: BodySlot.LEFT_LEG,
        geometry: { type: 'cylinder', params: { radiusTop: 0.18, radiusBottom: 0.18, height: 1 } },
        material: { color: '#2c3e50' },
        position: { x: -0.25, y: 0.5, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      },
      {
        id: 'right_leg', type: 'leg', slot: BodySlot.RIGHT_LEG,
        geometry: { type: 'cylinder', params: { radiusTop: 0.18, radiusBottom: 0.18, height: 1 } },
        material: { color: '#2c3e50' },
        position: { x: 0.25, y: 0.5, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      },
    ],
    animations: [
      // idle: покачивание корпуса — сделим крупнее, чтобы видеть глазом
      {
        id: 'idle', name: 'Idle', type: AnimationType.IDLE, duration: 2, loop: true,
        tracks: [{
          target: BodySlot.TORSO, property: 'rotation',
          keyframes: [
            { time: 0, value: { x: 0, y: 0, z: 0 },     easing: EasingType.EASE_IN_OUT },
            { time: 1, value: { x: 0, y: 0.25, z: 0 },  easing: EasingType.EASE_IN_OUT },
            { time: 2, value: { x: 0, y: 0, z: 0 },     easing: EasingType.EASE_IN_OUT },
          ],
        }],
      },
      {
        id: 'walk', name: 'Walk', type: AnimationType.WALK, duration: 1, loop: true,
        tracks: [
          {
            target: BodySlot.LEFT_ARM, property: 'rotation',
            keyframes: [
              { time: 0,   value: { x: 0,   y: 0, z: HALF_PI }, easing: EasingType.EASE_IN_OUT },
              { time: 0.5, value: { x: 0.7, y: 0, z: HALF_PI }, easing: EasingType.EASE_IN_OUT },
              { time: 1,   value: { x: 0,   y: 0, z: HALF_PI }, easing: EasingType.EASE_IN_OUT },
            ],
          },
          {
            target: BodySlot.RIGHT_ARM, property: 'rotation',
            keyframes: [
              { time: 0,   value: { x: 0,    y: 0, z: -HALF_PI }, easing: EasingType.EASE_IN_OUT },
              { time: 0.5, value: { x: -0.7, y: 0, z: -HALF_PI }, easing: EasingType.EASE_IN_OUT },
              { time: 1,   value: { x: 0,    y: 0, z: -HALF_PI }, easing: EasingType.EASE_IN_OUT },
            ],
          },
          {
            target: BodySlot.LEFT_LEG, property: 'rotation',
            keyframes: [
              { time: 0,   value: { x: -0.5, y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
              { time: 0.5, value: { x:  0.5, y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
              { time: 1,   value: { x: -0.5, y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
            ],
          },
          {
            target: BodySlot.RIGHT_LEG, property: 'rotation',
            keyframes: [
              { time: 0,   value: { x:  0.5, y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
              { time: 0.5, value: { x: -0.5, y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
              { time: 1,   value: { x:  0.5, y: 0, z: 0 }, easing: EasingType.EASE_IN_OUT },
            ],
          },
        ],
      },
      // attack: левая рука — быстрый замах. loop=false, чтобы чётко завершался.
      {
        id: 'attack', name: 'Attack (double)', type: AnimationType.ATTACK,
        duration: 1.6, loop: false,
        tracks: [{
          target: BodySlot.LEFT_ARM, property: 'rotation',
          keyframes: [
            { time: 0,   value: { x: 0,   y: 0, z: HALF_PI }, easing: EasingType.EASE_OUT_CUBIC },
            { time: 0.3, value: { x: 1.4, y: 0, z: HALF_PI }, easing: EasingType.EASE_IN_CUBIC },
            { time: 0.8, value: { x: 0,   y: 0, z: HALF_PI }, easing: EasingType.EASE_IN_OUT },
            { time: 1.1, value: { x: 1.4, y: 0, z: HALF_PI }, easing: EasingType.EASE_IN_CUBIC },
            { time: 1.6, value: { x: 0,   y: 0, z: HALF_PI }, easing: EasingType.EASE_IN_OUT },
          ],
        }],
      },
    ],
  };
}