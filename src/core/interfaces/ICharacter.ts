// src/core/interfaces/ICharacter.ts
import * as THREE from 'three';

export interface ICharacterConfig {
    id: string;
    name: string;
    type: 'humanoid' | 'animal' | 'monster';
    bodyParts: IBodyPartConfig[];
    animations: IAnimationConfig[];
}

export interface IBodyPartConfig {
    id: string;
    type: string;
    slot: BodySlot;
    geometry: {
        type: 'box' | 'sphere' | 'cylinder' | 'custom';
        params: any;
    };
    material: {
        color: string;
        metalness?: number;
        roughness?: number;
    };
    position: { x: number; y: number; z: number };
    rotation: { x: number; y: number; z: number };
    scale: { x: number; y: number; z: number };
}

export enum BodySlot {
    HEAD = 'head',
    TORSO = 'torso',
    LEFT_ARM = 'left_arm',
    RIGHT_ARM = 'right_arm',
    LEFT_LEG = 'left_leg',
    RIGHT_LEG = 'right_leg',
    WEAPON = 'weapon',
    HELMET = 'helmet',
    ARMOR = 'armor',
    ACCESSORY = 'accessory'
}

export interface IAnimationConfig {
    id: string;
    name: string;
    type: AnimationType;
    duration: number;
    keyframes: IKeyframe[];
    loop: boolean;
}

export enum AnimationType {
    IDLE = 'idle',
    WALK = 'walk',
    RUN = 'run',
    ATTACK = 'attack',
    JUMP = 'jump',
    CUSTOM = 'custom'
}

export interface IKeyframe {
    time: number;
    target: string;
    property: 'position' | 'rotation' | 'scale';
    value: { x: number; y: number; z: number };
    easing?: EasingType;
}

export enum EasingType {
    LINEAR = 'linear',
    EASE_IN = 'easeIn',
    EASE_OUT = 'easeOut',
    EASE_IN_OUT = 'easeInOut'
}