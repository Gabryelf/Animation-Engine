// src/index.ts
export { CharacterBase } from './core/base/CharacterBase';
export { BodyPartBase } from './core/base/BodyPartBase';

export { HumanoidCharacter } from './characters/humanoid/HumanoidCharacter';
export { HumanoidBodyPart } from './characters/humanoid/HumanoidBodyPart';

export { AnimationClip } from './animations/AnimationClip';
export { AnimationMixer } from './animations/AnimationMixer';
export type { MixerTarget } from './animations/AnimationMixer';
export { AnimationTrack, Vec3Track, createTrack } from './animations/tracks';
export type { BodyPartAccessor } from './animations/tracks';

export { ConfigManager } from './config/ConfigManager';
export type { IConfigStorage } from './config/storage/IConfigStorage';
export { MemoryStorage } from './config/storage/MemoryStorage';
export { LocalStorageAdapter } from './config/storage/LocalStorageAdapter';

export * from './core/interfaces/ICharacter';
export * from './core/math/vec3';
export { getEasing } from './core/math/easing';

// Миграция + шаблоны частей для игры/редактора
export { CURRENT_VERSION, migrateConfig } from './core/config/migrate';
export {
  makePartFromTemplate,
  findMissingHumanoidSlots,
  HUMANOID_REQUIRED_SLOTS,
  DEFAULT_PARENT,
} from './core/config/bodyPartDefaults';

// Удобно для игры: загрузить JSON → нормализовать → создать персонажа
export { normalizeConfig } from './editor/configs/normalize';