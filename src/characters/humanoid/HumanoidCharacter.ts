// src/characters/humanoid/HumanoidCharacter.ts
import * as THREE from 'three';
import { CharacterBase } from '../../core/base/CharacterBase';
import { BodyPartBase } from '../../core/base/BodyPartBase';
import { ICharacterConfig, IBodyPartConfig } from '../../core/interfaces/ICharacter';
import { HumanoidBodyPart } from './HumanoidBodyPart';

export class HumanoidCharacter extends CharacterBase {
  constructor(config: ICharacterConfig, scene: THREE.Scene) {
    super(config, scene);
  }

  protected initialize(): void {
    this.mesh.name = this.config.name;
    for (const partConfig of this.config.bodyParts) {
      this.addBodyPart(this.createBodyPart(partConfig));
    }
    this.rebuildHierarchy();
  }

  protected createBodyPart(config: IBodyPartConfig): BodyPartBase {
    // Позже можно добавить switch по config.type: 'armor' -> ArmorPart, etc.
    return new HumanoidBodyPart(config);
  }
}