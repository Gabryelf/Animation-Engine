// src/core/base/CharacterBase.ts
import * as THREE from 'three';
import { ICharacterConfig, IBodyPartConfig, BodySlot } from '../interfaces/ICharacter';
import { BodyPartBase } from './BodyPartBase';
import { AnimationController } from '../../animations/AnimationController';

export abstract class CharacterBase {
    protected config: ICharacterConfig;
    protected scene: THREE.Scene;
    protected mesh: THREE.Group;
    protected bodyParts: Map<BodySlot, BodyPartBase> = new Map();
    protected animationController: AnimationController;

    constructor(config: ICharacterConfig, scene: THREE.Scene) {
        this.config = config;
        this.scene = scene;
        this.mesh = new THREE.Group();
        this.animationController = new AnimationController(this);
        
        this.initialize();
    }

    protected abstract initialize(): void;

    public addBodyPart(part: BodyPartBase): void {
        this.bodyParts.set(part.getSlot(), part);
        this.mesh.add(part.getMesh());
    }

    public getBodyPart(slot: BodySlot): BodyPartBase | undefined {
        return this.bodyParts.get(slot);
    }

    public removeBodyPart(slot: BodySlot): void {
        const part = this.bodyParts.get(slot);
        if (part) {
            this.mesh.remove(part.getMesh());
            this.bodyParts.delete(slot);
        }
    }

    public getMesh(): THREE.Group {
        return this.mesh;
    }

    public getAnimationController(): AnimationController {
        return this.animationController;
    }

    public getConfig(): ICharacterConfig {
        return this.config;
    }

    public update(deltaTime: number): void {
        this.animationController.update(deltaTime);
        this.bodyParts.forEach(part => part.update(deltaTime));
    }

    public dispose(): void {
        this.bodyParts.forEach(part => part.dispose());
        this.scene.remove(this.mesh);
    }
}