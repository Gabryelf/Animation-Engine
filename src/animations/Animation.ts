// src/animations/Animation.ts
import { CharacterBase } from '../core/base/CharacterBase';
import { IAnimationConfig, IKeyframe, EasingType } from '../core/interfaces/ICharacter';

export class Animation {
    private config: IAnimationConfig;
    private character: CharacterBase;
    private currentTime: number = 0;

    constructor(config: IAnimationConfig, character: CharacterBase) {
        this.config = config;
        this.character = character;
    }

    public update(time: number): void {
        this.currentTime = time;

        if (this.currentTime > this.config.duration) {
            if (this.config.loop) {
                this.currentTime = 0;
            } else {
                this.currentTime = this.config.duration;
                return;
            }
        }

        this.config.keyframes.forEach(keyframe => {
            this.applyKeyframe(keyframe);
        });
    }

    private applyKeyframe(keyframe: IKeyframe): void {
        const bodyPart = this.character.getBodyPart(keyframe.target as any);
        if (!bodyPart) return;

        const mesh = bodyPart.getMesh();
        const progress = this.calculateProgress(keyframe);
        const value = this.interpolateValue(keyframe, progress);

        switch (keyframe.property) {
            case 'position':
                mesh.position.set(value.x, value.y, value.z);
                break;
            case 'rotation':
                mesh.rotation.set(value.x, value.y, value.z);
                break;
            case 'scale':
                mesh.scale.set(value.x, value.y, value.z);
                break;
        }
    }

    private calculateProgress(keyframe: IKeyframe): number {
        const timeProgress = this.currentTime / keyframe.time;
        return Math.min(1, Math.max(0, timeProgress));
    }

    private interpolateValue(keyframe: IKeyframe, progress: number): { x: number; y: number; z: number } {
        const easedProgress = this.applyEasing(progress, keyframe.easing || EasingType.LINEAR);
        
        return {
            x: keyframe.value.x * easedProgress,
            y: keyframe.value.y * easedProgress,
            z: keyframe.value.z * easedProgress
        };
    }

    private applyEasing(t: number, easing: EasingType): number {
        switch (easing) {
            case EasingType.EASE_IN:
                return t * t;
            case EasingType.EASE_OUT:
                return t * (2 - t);
            case EasingType.EASE_IN_OUT:
                return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
            default:
                return t;
        }
    }

    public getConfig(): IAnimationConfig {
        return this.config;
    }
}