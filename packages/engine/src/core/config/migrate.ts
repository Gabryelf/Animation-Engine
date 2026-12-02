// packages/engine/src/core/config/migrate.ts
import { ICharacterConfig, BodySlot } from '../interfaces/ICharacter';
import { findMissingHumanoidSlots, makePartFromTemplate, DEFAULT_PARENT } from './bodyPartDefaults';

export const CURRENT_VERSION = 5;

const VALID_SLOTS = new Set<string>(Object.values(BodySlot));

const TRACK_SLOT_MAP: Record<string, BodySlot> = {
  left_arm: BodySlot.LEFT_UPPER_ARM,
  right_arm: BodySlot.RIGHT_UPPER_ARM,
  left_leg: BodySlot.LEFT_THIGH,
  right_leg: BodySlot.RIGHT_THIGH,
};

const SLOT_TO_TYPE: Partial<Record<BodySlot, string>> = {
  [BodySlot.HEAD]: 'head',
  [BodySlot.NECK]: 'neck',
  [BodySlot.TORSO]: 'torso',
  [BodySlot.HIPS]: 'hips',
  [BodySlot.LEFT_UPPER_ARM]: 'left_upper_arm',
  [BodySlot.RIGHT_UPPER_ARM]: 'right_upper_arm',
  [BodySlot.LEFT_FOREARM]: 'left_forearm',
  [BodySlot.RIGHT_FOREARM]: 'right_forearm',
  [BodySlot.LEFT_HAND]: 'left_hand',
  [BodySlot.RIGHT_HAND]: 'right_hand',
  [BodySlot.LEFT_THIGH]: 'left_thigh',
  [BodySlot.RIGHT_THIGH]: 'right_thigh',
  [BodySlot.LEFT_SHIN]: 'left_shin',
  [BodySlot.RIGHT_SHIN]: 'right_shin',
  [BodySlot.LEFT_FOOT]: 'left_foot',
  [BodySlot.RIGHT_FOOT]: 'right_foot',
  [BodySlot.WEAPON]: 'weapon',
  [BodySlot.HELMET]: 'helmet',
  [BodySlot.ARMOR]: 'armor',
  [BodySlot.ACCESSORY]: 'accessory',
  [BodySlot.EFFECT]: 'effect',
};

export function migrateConfig(cfg: ICharacterConfig): ICharacterConfig {
  let from: number = (cfg as any).version ?? 1;
  if (from < 2) cfg = migrateV1toV2(cfg);
  if (from < 3) cfg = migrateV2toV3(cfg);
  // v3→v4 идемпотентна — всегда запускаем, чтобы починить primitive в конфигах
  // с уже-version=4 (баг старой версии).
  cfg = migrateV3toV4(cfg);
  if (from < 5) cfg = migrateV4toV5(cfg);
  cfg = repairParents(cfg);
  (cfg as any).version = CURRENT_VERSION;
  return cfg;
}

function repairParents(cfg: ICharacterConfig): ICharacterConfig {
  if (cfg.type !== 'humanoid') return cfg;
  for (const part of cfg.bodyParts) {
    if (!part.parent && DEFAULT_PARENT[part.slot]) part.parent = DEFAULT_PARENT[part.slot];
  }
  return cfg;
}

function migrateV1toV2(cfg: ICharacterConfig): ICharacterConfig {
  if (cfg.type !== 'humanoid') return cfg;
  cfg.bodyParts = cfg.bodyParts.filter((p) => VALID_SLOTS.has(p.slot));
  for (const slot of findMissingHumanoidSlots(cfg)) {
    const part = makePartFromTemplate(slot);
    if (part) cfg.bodyParts.push(part);
  }
  for (const clip of cfg.animations ?? []) {
    for (const track of clip.tracks ?? []) {
      const mapped = TRACK_SLOT_MAP[track.target as string];
      if (mapped) (track as any).target = mapped;
    }
    clip.tracks = (clip.tracks ?? []).filter((t) => VALID_SLOTS.has(t.target as string));
  }
  return cfg;
}

function migrateV2toV3(cfg: ICharacterConfig): ICharacterConfig {
  for (const part of cfg.bodyParts as any[]) {
    if (!part.mesh && part.geometry) {
      const geoType = part.geometry.type;
      const keep = ['box', 'sphere', 'cylinder', 'capsule', 'torso', 'head'].includes(geoType);
      const type = keep ? geoType : 'box';
      part.mesh = { kind: 'primitive', type, params: { ...(part.geometry.params ?? {}) } };
      delete part.geometry;
    }
  }
  return cfg;
}

/** v3 → v4: primitive → model. Идемпотентна. */
function migrateV3toV4(cfg: ICharacterConfig): ICharacterConfig {
  for (const part of cfg.bodyParts) {
    const newType = SLOT_TO_TYPE[part.slot] ?? part.type;
    (part as any).type = newType;

    if (part.mesh.kind === 'primitive') {
      part.mesh = { kind: 'model', path: `${newType}/1.glb` };
    } else if (part.mesh.kind === 'model') {
      const oldBase = part.mesh.path.replace(/^.*\//, '').replace(/\.glb$/i, '') || '1';
      const targetPath = `${newType}/${oldBase}.glb`;
      if (!part.mesh.path.startsWith(`${newType}/`)) {
        part.mesh.path = targetPath;
      }
    }
  }
  return cfg;
}

/** v4 → v5: удалить все пользовательские клипы, оставить только builtin. */
function migrateV4toV5(cfg: ICharacterConfig): ICharacterConfig {
  cfg.animations = (cfg.animations ?? []).filter((a) => (a as any).builtin === true);
  return cfg;
}