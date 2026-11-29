// src/animations/AnimationController.ts
import { CharacterBase } from '../core/base/CharacterBase';
import { IAnimationConfig, IKeyframe, EasingType } from '../core/interfaces/ICharacter';
import { Animation } from './Animation';

export class AnimationController {
    private character: CharacterBase;
    private currentAnimation: Animation | null = null;
    private animations: Map<string, Animation> = new Map();
    private currentTime: number = 0;

    constructor(character: CharacterBase) {
        this.character = character;
    }

    public addAnimation(config: IAnimationConfig): void {
        const animation = new Animation(config, this.character);
        this.animations.set(config.id, animation);
    }

    public play(animationId: string): void {
        const animation = this.animations.get(animationId);
        if (animation) {
            this.currentAnimation = animation;
            this.currentTime = 0;
        }
    }

    public stop(): void {
        this.currentAnimation = null;
        this.currentTime = 0;
    }

    public update(deltaTime: number): void {
        if (this.currentAnimation) {
            this.currentTime += deltaTime;
            this.currentAnimation.update(this.currentTime);
        }
    }

    public getCurrentAnimation(): Animation | null {
        return this.currentAnimation;
    }
}