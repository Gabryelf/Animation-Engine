// packages/engine/src/index.ts
// --- core ---
export * from './core/interfaces/ICharacter';
export * from './core/math/vec3';
export { getEasing } from './core/math/easing';

// --- config ---
export { CURRENT_VERSION, migrateConfig } from './core/config/migrate';
export { normalizeConfig } from './core/config/normalize';
export {
  makePartFromTemplate,
  findMissingHumanoidSlots,
  HUMANOID_REQUIRED_SLOTS,
  DEFAULT_PARENT,
} from './core/config/bodyPartDefaults';

// --- skeleton ---
export { Skeleton, SkeletonNode } from './skeleton/Skeleton';

// --- animations ---
export { AnimationClip } from './animations/AnimationClip';
export { AnimationMixer } from './animations/AnimationMixer';
export type { MixerTarget } from './animations/AnimationMixer';
export { AnimationTrack, Vec3Track, createTrack } from './animations/tracks';
export type { BodyPartAccessor } from './animations/tracks';

// --- character ---
export { Character } from './character/Character';

// --- render ---
export type { ICharacterRenderer } from './render/ICharacterRenderer';
export { ThreeRenderer } from './render/three/ThreeRenderer';
export type { MeshProvider } from './render/three/providers/MeshProvider';
export { PrimitiveMeshProvider } from './render/three/providers/PrimitiveMeshProvider';
export { ModelMeshProvider } from './render/three/providers/ModelMeshProvider';

// --- config storage ---
export { ConfigManager } from './config/ConfigManager';
export type { IConfigStorage } from './config/storage/IConfigStorage';
export { MemoryStorage } from './config/storage/MemoryStorage';
export { LocalStorageAdapter } from './config/storage/LocalStorageAdapter';
export type { MeshSource } from './core/interfaces/ICharacter';

export {
  EQUIPMENT_SLOTS,
  layerOfSlot,
  type CharacterLayer,
} from './core/interfaces/ICharacter';
export { HybridMeshProvider } from './render/three/providers/HybridMeshProvider';
