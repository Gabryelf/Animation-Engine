// src/index.ts
// Публичный API движка. Всё, что не экспортировано здесь — внутреннее.

export { CharacterBase } from './core/base/CharacterBase';
export { BodyPartBase } from './core/base/BodyPartBase';

export { HumanoidCharacter } from './characters/humanoid/HumanoidCharacter';
export { HumanoidBodyPart } from './characters/humanoid/HumanoidBodyPart';

export { AnimationClip } from './animations/AnimationClip';
export { AnimationMixer } from './animations/AnimationMixer';
export type { MixerTarget } from './animations/AnimationMixer';

export { ConfigManager } from './config/ConfigManager';
export type { IConfigStorage } from './config/storage/IConfigStorage';
export { MemoryStorage } from './config/storage/MemoryStorage';
export { LocalStorageAdapter } from './config/storage/LocalStorageAdapter';

export * from './core/interfaces/ICharacter';
export * from './core/math/vec3';
export { getEasing } from './core/math/easing';