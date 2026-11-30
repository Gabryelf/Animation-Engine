// packages/engine/src/core/config/bodyPartDefaults.ts
import { IBodyPartConfig, BodySlot, ICharacterConfig } from '../interfaces/ICharacter';

interface PartTemplate {
  type: string;
  mesh: IBodyPartConfig['mesh'];
  material: IBodyPartConfig['material'];
  position: IBodyPartConfig['position'];
  rotation?: IBodyPartConfig['rotation'];
  scale?: IBodyPartConfig['scale'];
}

const SKIN = '#e8b89a';
const PANTS = '#2c3e50';
const SHOES = '#1a1f2a';
const SHIRT = '#4a90e2';

const CAP = { capSegments: 6, radialSegments: 16 } as const;

const templates: Record<string, PartTemplate> = {
  [BodySlot.HIPS]: {
    type: 'hips',
    mesh: { kind: 'primitive', type: 'box', params: { width: 0.42, height: 0.22, depth: 0.26 } },
    material: { color: PANTS },
    position: { x: 0, y: 1.0, z: 0 },
  },
  [BodySlot.TORSO]: {
    type: 'torso',
    mesh: { kind: 'primitive', type: 'torso', params: { radiusTop: 0.30, radiusBottom: 0.24, height: 0.55 } },
    material: { color: SHIRT },
    position: { x: 0, y: 0.36, z: 0 },
  },
  [BodySlot.NECK]: {
    type: 'neck',
    mesh: { kind: 'primitive', type: 'capsule', params: { radius: 0.07, length: 0.10, ...CAP } },
    material: { color: SKIN },
    position: { x: 0, y: 0.30, z: 0 },
  },
  [BodySlot.HEAD]: {
    type: 'head',
    mesh: { kind: 'primitive', type: 'head', params: { radius: 0.21 } },
    material: { color: SKIN },
    position: { x: 0, y: 0.22, z: 0 },
    scale: { x: 1, y: 1.15, z: 0.95 },
  },
  [BodySlot.LEFT_UPPER_ARM]: {
    type: 'upper_arm',
    mesh: { kind: 'primitive', type: 'capsule', params: { radius: 0.075, length: 0.30, ...CAP } },
    material: { color: SKIN },
    position: { x: -0.32, y: 0.18, z: 0 },
    rotation: { x: 0, y: 0, z: 0.08 },
  },
  [BodySlot.LEFT_FOREARM]: {
    type: 'forearm',
    mesh: { kind: 'primitive', type: 'capsule', params: { radius: 0.065, length: 0.28, ...CAP } },
    material: { color: SKIN },
    position: { x: 0, y: -0.34, z: 0 },
  },
  [BodySlot.LEFT_HAND]: {
    type: 'hand',
    mesh: { kind: 'primitive', type: 'sphere', params: { radius: 0.075 } },
    material: { color: SKIN },
    position: { x: 0, y: -0.26, z: 0 },
    scale: { x: 1, y: 0.8, z: 1.1 },
  },
  [BodySlot.RIGHT_UPPER_ARM]: {
    type: 'upper_arm',
    mesh: { kind: 'primitive', type: 'capsule', params: { radius: 0.075, length: 0.30, ...CAP } },
    material: { color: SKIN },
    position: { x: 0.32, y: 0.18, z: 0 },
    rotation: { x: 0, y: 0, z: -0.08 },
  },
  [BodySlot.RIGHT_FOREARM]: {
    type: 'forearm',
    mesh: { kind: 'primitive', type: 'capsule', params: { radius: 0.065, length: 0.28, ...CAP } },
    material: { color: SKIN },
    position: { x: 0, y: -0.34, z: 0 },
  },
  [BodySlot.RIGHT_HAND]: {
    type: 'hand',
    mesh: { kind: 'primitive', type: 'sphere', params: { radius: 0.075 } },
    material: { color: SKIN },
    position: { x: 0, y: -0.26, z: 0 },
    scale: { x: 1, y: 0.8, z: 1.1 },
  },
  [BodySlot.LEFT_THIGH]: {
    type: 'thigh',
    mesh: { kind: 'primitive', type: 'capsule', params: { radius: 0.095, length: 0.34, ...CAP } },
    material: { color: PANTS },
    position: { x: -0.13, y: -0.32, z: 0 },
  },
  [BodySlot.LEFT_SHIN]: {
    type: 'shin',
    mesh: { kind: 'primitive', type: 'capsule', params: { radius: 0.075, length: 0.34, ...CAP } },
    material: { color: PANTS },
    position: { x: 0, y: -0.42, z: 0 },
  },
  [BodySlot.LEFT_FOOT]: {
    type: 'foot',
    mesh: { kind: 'primitive', type: 'box', params: { width: 0.11, height: 0.08, depth: 0.24 } },
    material: { color: SHOES },
    position: { x: 0, y: -0.20, z: 0.06 },
  },
  [BodySlot.RIGHT_THIGH]: {
    type: 'thigh',
    mesh: { kind: 'primitive', type: 'capsule', params: { radius: 0.095, length: 0.34, ...CAP } },
    material: { color: PANTS },
    position: { x: 0.13, y: -0.32, z: 0 },
  },
  [BodySlot.RIGHT_SHIN]: {
    type: 'shin',
    mesh: { kind: 'primitive', type: 'capsule', params: { radius: 0.075, length: 0.34, ...CAP } },
    material: { color: PANTS },
    position: { x: 0, y: -0.42, z: 0 },
  },
  [BodySlot.RIGHT_FOOT]: {
    type: 'foot',
    mesh: { kind: 'primitive', type: 'box', params: { width: 0.11, height: 0.08, depth: 0.24 } },
    material: { color: SHOES },
    position: { x: 0, y: -0.20, z: 0.06 },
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
    mesh: { ...t.mesh, params: { ...(t.mesh as any).params } } as any,
    material: { ...t.material },
    position: { ...t.position },
    rotation: t.rotation ? { ...t.rotation } : { x: 0, y: 0, z: 0 },
    scale:    t.scale    ? { ...t.scale }    : { x: 1, y: 1, z: 1 },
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