// src/editor/configs/normalize.ts
import {
    ICharacterConfig, IBodyPartConfig, BodySlot,
    EasingType, AnimationType,
} from '@/core/interfaces/ICharacter';

const DEFAULTS = {
    material: { color: '#cccccc', metalness: 0, roughness: 0.5 },
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
};

/** Гарантирует, что все опциональные поля заполнены и все числа — числа. */
export function normalizeConfig(cfg: ICharacterConfig): ICharacterConfig {
    return {
        version: 1,
        id: cfg.id,
        name: cfg.name,
        type: cfg.type,
        bodyParts: cfg.bodyParts.map(normalizePart),
        animations: (cfg.animations ?? []).map((a) => ({
            id: a.id,
            name: a.name,
            type: a.type ?? AnimationType.CUSTOM,
            duration: Math.max(0.01, a.duration || 1),
            loop: !!a.loop,
            tracks: (a.tracks ?? []).map((t) => ({
                target: t.target,
                property: t.property,
                keyframes: (t.keyframes ?? []).map((k) => ({
                    time: Math.max(0, k.time || 0),
                    value: {
                        x: num(k.value?.x, 0),
                        y: num(k.value?.y, 0),
                        z: num(k.value?.z, 0),
                    },
                    easing: k.easing ?? EasingType.LINEAR,
                })),
            })),
        })),
    };
}

function normalizePart(p: IBodyPartConfig): IBodyPartConfig {
    return {
        id: p.id ?? `part_${p.slot}`,
        type: p.type ?? 'part',
        slot: p.slot as BodySlot,
        geometry: {
            type: p.geometry?.type ?? 'box',
            params: normalizeParams(p.geometry?.type ?? 'box', p.geometry?.params ?? {}),
        },
        material: {
            color: p.material?.color ?? DEFAULTS.material.color,
            metalness: num(p.material?.metalness, DEFAULTS.material.metalness),
            roughness: num(p.material?.roughness, DEFAULTS.material.roughness),
        },
        position: vec3(p.position, DEFAULTS.position),
        rotation: vec3(p.rotation, DEFAULTS.rotation),
        scale: vec3(p.scale, DEFAULTS.scale),
    };
}

function normalizeParams(type: string, params: Record<string, number>): Record<string, number> {
    switch (type) {
        case 'box':
            return {
                width: num(params.width, 0.5),
                height: num(params.height, 0.5),
                depth: num(params.depth, 0.5),
            };
        case 'sphere':
            return { radius: num(params.radius, 0.3) };
        case 'cylinder':
            return {
                radiusTop: num(params.radiusTop, 0.2),
                radiusBottom: num(params.radiusBottom, 0.2),
                height: num(params.height, 0.8),
            };
        default:
            return { ...params };
    }
}

function num(v: unknown, fallback: number): number {
    return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function vec3(v: any, fallback: { x: number; y: number; z: number }) {
    return {
        x: num(v?.x, fallback.x),
        y: num(v?.y, fallback.y),
        z: num(v?.z, fallback.z),
    };
}