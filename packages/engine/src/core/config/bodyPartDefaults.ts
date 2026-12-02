// packages/engine/src/core/config/bodyPartDefaults.ts
import { IBodyPartConfig, BodySlot, ICharacterConfig } from '../interfaces/ICharacter';

interface PartTemplate {
  type: string;
  material: IBodyPartConfig['material'];
  position: IBodyPartConfig['position'];
  rotation?: IBodyPartConfig['rotation'];
  scale?: IBodyPartConfig['scale'];
}

const SKIN = '#e8b89a';
const PANTS = '#2c3e50';
const SHOES = '#1a1f2a';
const SHIRT = '#4a90e2';
const HALF_PI = Math.PI / 2;

function defaultModelPath(type: string): string {
  return `${type}/1.glb`;
}

const templates: Record<string, PartTemplate> = {
  [BodySlot.HIPS]: {
    type: 'hips',
    material: { color: PANTS },
    position: { x: 0, y: 1.0, z: 0 },
  },
  [BodySlot.TORSO]: {
    type: 'torso',
    material: { color: SHIRT },
    position: { x: 0, y: 0.30, z: 0 },
  },
  [BodySlot.NECK]: {
    type: 'neck',
    material: { color: SKIN },
    position: { x: 0, y: 0.32, z: 0 },
  },
  [BodySlot.HEAD]: {
    type: 'head',
    material: { color: SKIN },
    position: { x: 0, y: 0.18, z: 0 },
  },

  [BodySlot.LEFT_UPPER_ARM]: {
    type: 'left_upper_arm',
    material: { color: SKIN },
    position: { x: -0.28, y: 0.22, z: 0 },
    rotation: { x: 0, y: 0, z: HALF_PI },
  },
  [BodySlot.LEFT_FOREARM]: {
    type: 'left_forearm',
    material: { color: SKIN },
    position: { x: -0.30, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
  },
  [BodySlot.LEFT_HAND]: {
    type: 'left_hand',
    material: { color: SKIN },
    position: { x: -0.24, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
  },

  [BodySlot.RIGHT_UPPER_ARM]: {
    type: 'right_upper_arm',
    material: { color: SKIN },
    position: { x: 0.28, y: 0.22, z: 0 },
    rotation: { x: 0, y: 0, z: -HALF_PI },
  },
  [BodySlot.RIGHT_FOREARM]: {
    type: 'right_forearm',
    material: { color: SKIN },
    position: { x: 0.30, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
  },
  [BodySlot.RIGHT_HAND]: {
    type: 'right_hand',
    material: { color: SKIN },
    position: { x: 0.24, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
  },

  [BodySlot.LEFT_THIGH]: {
    type: 'left_thigh',
    material: { color: PANTS },
    position: { x: -0.14, y: -0.28, z: 0 },
  },
  [BodySlot.LEFT_SHIN]: {
    type: 'left_shin',
    material: { color: PANTS },
    position: { x: 0, y: -0.42, z: 0 },
  },
  [BodySlot.LEFT_FOOT]: {
    type: 'left_foot',
    material: { color: SHOES },
    position: { x: 0, y: -0.24, z: 0.06 },
  },

  [BodySlot.RIGHT_THIGH]: {
    type: 'right_thigh',
    material: { color: PANTS },
    position: { x: 0.14, y: -0.28, z: 0 },
  },
  [BodySlot.RIGHT_SHIN]: {
    type: 'right_shin',
    material: { color: PANTS },
    position: { x: 0, y: -0.42, z: 0 },
  },
  [BodySlot.RIGHT_FOOT]: {
    type: 'right_foot',
    material: { color: SHOES },
    position: { x: 0, y: -0.24, z: 0.06 },
  },
};

export const DEFAULT_PARENT: Partial<Record<BodySlot, BodySlot>> = {
  [BodySlot.TORSO]: BodySlot.HIPS,
  [BodySlot.NECK]: BodySlot.TORSO,
  [BodySlot.HEAD]: BodySlot.NECK,
  [BodySlot.LEFT_UPPER_ARM]: BodySlot.TORSO,
  [BodySlot.LEFT_FOREARM]: BodySlot.LEFT_UPPER_ARM,
  [BodySlot.LEFT_HAND]: BodySlot.LEFT_FOREARM,
  [BodySlot.RIGHT_UPPER_ARM]: BodySlot.TORSO,
  [BodySlot.RIGHT_FOREARM]: BodySlot.RIGHT_UPPER_ARM,
  [BodySlot.RIGHT_HAND]: BodySlot.RIGHT_FOREARM,
  [BodySlot.LEFT_THIGH]: BodySlot.HIPS,
  [BodySlot.LEFT_SHIN]: BodySlot.LEFT_THIGH,
  [BodySlot.LEFT_FOOT]: BodySlot.LEFT_SHIN,
  [BodySlot.RIGHT_THIGH]: BodySlot.HIPS,
  [BodySlot.RIGHT_SHIN]: BodySlot.RIGHT_THIGH,
  [BodySlot.RIGHT_FOOT]: BodySlot.RIGHT_SHIN,
};

export function makePartFromTemplate(slot: BodySlot): IBodyPartConfig | null {
  const t = templates[slot];
  if (!t) return null;
  return {
    id: `${t.type}_${slot}`,
    type: t.type,
    slot,
    parent: DEFAULT_PARENT[slot],
    mesh: { kind: 'model', path: defaultModelPath(t.type) },
    material: { ...t.material },
    position: { ...t.position },
    rotation: t.rotation ? { ...t.rotation } : { x: 0, y: 0, z: 0 },
    scale: t.scale ? { ...t.scale } : { x: 1, y: 1, z: 1 },
  };
}

export const HUMANOID_REQUIRED_SLOTS: BodySlot[] = [
  BodySlot.HIPS,
  BodySlot.TORSO,
  BodySlot.NECK,
  BodySlot.HEAD,
  BodySlot.LEFT_UPPER_ARM, BodySlot.LEFT_FOREARM, BodySlot.LEFT_HAND,
  BodySlot.RIGHT_UPPER_ARM, BodySlot.RIGHT_FOREARM, BodySlot.RIGHT_HAND,
  BodySlot.LEFT_THIGH, BodySlot.LEFT_SHIN, BodySlot.LEFT_FOOT,
  BodySlot.RIGHT_THIGH, BodySlot.RIGHT_SHIN, BodySlot.RIGHT_FOOT,
];

export function findMissingHumanoidSlots(config: ICharacterConfig): BodySlot[] {
  const have = new Set(config.bodyParts.map((p) => p.slot));
  return HUMANOID_REQUIRED_SLOTS.filter((s) => !have.has(s));
}