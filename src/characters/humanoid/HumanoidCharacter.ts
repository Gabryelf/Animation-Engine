// src/characters/humanoid/HumanoidCharacter.ts
import * as THREE from 'three';
import { CharacterBase } from '../../core/base/CharacterBase';
import { ICharacterConfig, BodySlot } from '../../core/interfaces/ICharacter';
import { HumanoidBodyPart } from './HumanoidBodyPart';

export class HumanoidCharacter extends CharacterBase {
    constructor(config: ICharacterConfig, scene: THREE.Scene) {
        super(config, scene);
    }

    protected initialize(): void {
        this.mesh.name = this.config.name;
        
        // Создаём стандартные части тела для гуманоида
        this.config.bodyParts.forEach(partConfig => {
            const part = new HumanoidBodyPart(partConfig);
            this.addBodyPart(part);
        });
    }
}