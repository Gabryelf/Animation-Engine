// packages/editor/src/state/EditorState.ts
import {
  ICharacterConfig, IAnimationClipData, BodySlot, IBodyPartConfig,
  IAnimationTrackData, IKeyframe, AnimatableProperty, EasingType, AnimationType,
  EQUIPMENT_SLOTS, type CharacterLayer, layerOfSlot,
} from '@anim/engine';
import type { Vec3 } from '@anim/engine';
import { cloneDeep } from '../ui/dom';

export type StateChangeKind = 'structure' | 'value';
type Listener = (kind: StateChangeKind) => void;

export class EditorState {
  private config: ICharacterConfig;
  private selectedSlot: BodySlot | null;
  private selectedClipId: string | null;
  private playingClipId: string | null = null;
  private cursorTime = 0;
  private listeners = new Set<Listener>();

  private selectedTrack: IAnimationTrackData | null = null;
  private selectedKeyframe: IKeyframe | null = null;
  private selectedProperty: AnimatableProperty = 'rotation';

  private activeLayer: CharacterLayer = 'base';

  constructor(config: ICharacterConfig) {
    this.config = config;
    this.selectedSlot = config.bodyParts[0]?.slot ?? null;
    this.selectedClipId = config.animations[0]?.id ?? null;
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => { this.listeners.delete(fn); };
  }

  private emit(kind: StateChangeKind) {
    for (const fn of this.listeners) fn(kind);
  }

  getConfig(): Readonly<ICharacterConfig> { return this.config; }
  getSelectedSlot(): BodySlot | null { return this.selectedSlot; }
  getSelectedClipId(): string | null { return this.selectedClipId; }
  getPlayingClipId(): string | null { return this.playingClipId; }
  getCursorTime(): number { return this.cursorTime; }
  getSelectedProperty(): AnimatableProperty { return this.selectedProperty; }
  getActiveLayer(): CharacterLayer { return this.activeLayer; }

  getSelectedKeyframe(): { track: IAnimationTrackData; kf: IKeyframe } | null {
    if (!this.selectedTrack || !this.selectedKeyframe) return null;
    return { track: this.selectedTrack, kf: this.selectedKeyframe };
  }

  getSelectedPart(): IBodyPartConfig | null {
    if (!this.selectedSlot) return null;
    return this.config.bodyParts.find((p) => p.slot === this.selectedSlot) ?? null;
  }

  getSelectedClip(): IAnimationClipData | null {
    if (!this.selectedClipId) return null;
    return this.config.animations.find((a) => a.id === this.selectedClipId) ?? null;
  }

  /** Список слотов активного слоя, в порядке отображения. */
  getSlotsOfActiveLayer(): BodySlot[] {
    if (this.activeLayer === 'base') {
      return this.config.bodyParts
        .filter((p) => layerOfSlot(p.slot) === 'base')
        .map((p) => p.slot);
    }
    // equipment: показываем все известные equipment-слоты, даже пустые
    return [...EQUIPMENT_SLOTS];
  }

  getPartsOfActiveLayer(): IBodyPartConfig[] {
    return this.config.bodyParts.filter((p) => layerOfSlot(p.slot) === this.activeLayer);
  }

  setActiveLayer(layer: CharacterLayer) {
    this.activeLayer = layer;
    // автоселект: первая часть слоя, иначе null
    const parts = this.getPartsOfActiveLayer();
    this.selectedSlot = parts[0]?.slot ?? (layer === 'equipment' ? EQUIPMENT_SLOTS[0] : null);
    this.selectedTrack = null;
    this.selectedKeyframe = null;
    this.emit('structure');
  }

  selectSlot(slot: BodySlot | null) {
    // автосмена слоя, если выбранный слот принадлежит другому слою
    if (slot) {
      const layer = layerOfSlot(slot);
      if (layer !== this.activeLayer) this.activeLayer = layer;
    }
    this.selectedSlot = slot;
    this.emit('structure');
  }

  selectClip(id: string | null) {
    this.selectedClipId = id;
    this.selectedTrack = null;
    this.selectedKeyframe = null;
    this.emit('structure');
  }

  setSelectedProperty(p: AnimatableProperty) { this.selectedProperty = p; this.emit('value'); }
  setPlaying(id: string | null) { this.playingClipId = id; this.emit('value'); }
  setCursorTime(t: number) {
    this.cursorTime = Math.max(0, t);
    this.emit('value');
  }

  selectKeyframe(track: IAnimationTrackData, kf: IKeyframe) {
    this.selectedTrack = track;
    this.selectedKeyframe = kf;
    this.cursorTime = kf.time;
    this.emit('structure');
  }

  clearKeyframeSelection() {
    this.selectedTrack = null;
    this.selectedKeyframe = null;
    this.emit('value');
  }

  patchPart(slot: BodySlot, mutator: (part: IBodyPartConfig) => void, autoKey = true) {
    const part = this.config.bodyParts.find((p) => p.slot === slot);
    if (!part) return;
    mutator(part);
    if (autoKey && this.selectedClipId) {
      const clip = this.config.animations.find((a) => a.id === this.selectedClipId);
      if (clip) {
        for (const prop of ['position', 'rotation', 'scale'] as const) {
          const track = clip.tracks.find((t) => t.target === slot && t.property === prop);
          if (!track) continue;
          let kf = track.keyframes.find((k) => Math.abs(k.time - this.cursorTime) < 1e-3);
          if (!kf) {
            kf = { time: this.cursorTime, value: { ...(part[prop] as Vec3) }, easing: EasingType.LINEAR };
            track.keyframes.push(kf);
            track.keyframes.sort((a, b) => a.time - b.time);
          } else {
            kf.value = { ...(part[prop] as Vec3) };
          }
        }
      }
    }
    this.emit('value');
  }

  /** Добавить часть в equipment-слой (или создать пустой слот). */
  addEquipmentPart(slot: BodySlot): boolean {
    if (!EQUIPMENT_SLOTS.includes(slot)) return false;
    if (this.config.bodyParts.some((p) => p.slot === slot)) return false;
  
    // Путь модели по умолчанию: <slot>/1.glb (например, weapon/1.glb).
    const type = slot; // slot совпадает с type для equipment
    const part: IBodyPartConfig = {
      id: `${type}_${Date.now().toString(36)}`,
      type,
      slot,
      parent: BodySlot.TORSO,
      mesh: { kind: 'model', path: `${type}/1.glb` },
      material: { color: '#bbbbbb' },
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    };
    this.config.bodyParts.push(part);
    this.activeLayer = 'equipment';
    this.selectedSlot = slot;
    this.emit('structure');
    return true;
  }

  removePart(slot: BodySlot) {
    const idx = this.config.bodyParts.findIndex((p) => p.slot === slot);
    if (idx < 0) return;
    this.config.bodyParts.splice(idx, 1);
    // Убрать из анимаций.
    for (const clip of this.config.animations) {
      clip.tracks = clip.tracks.filter((t) => t.target !== slot);
    }
    if (this.selectedSlot === slot) this.selectedSlot = null;
    this.emit('structure');
  }

  updateClip(id: string, patch: Partial<IAnimationClipData>) {
    const idx = this.config.animations.findIndex((a) => a.id === id);
    if (idx < 0) return;
    this.config.animations[idx] = { ...this.config.animations[idx], ...patch };
    this.emit('value');
  }

  updateClipMeta(patch: Partial<Pick<IAnimationClipData, 'name' | 'duration' | 'loop' | 'type'>>) {
    if (this.selectedClipId) this.updateClip(this.selectedClipId, patch);
  }

  createClip(name: string, type: AnimationType = AnimationType.CUSTOM) {
    const id = `clip_${Date.now().toString(36)}`;
    this.config.animations.push({
      id, name, type, duration: 1, loop: true, tracks: [], editor: {},
    });
    this.selectedClipId = id;
    this.emit('structure');
  }

  removeClip(id: string) {
    const idx = this.config.animations.findIndex((a) => a.id === id);
    if (idx < 0) return;
    this.config.animations.splice(idx, 1);
    if (this.selectedClipId === id) {
      this.selectedClipId = this.config.animations[0]?.id ?? null;
    }
    this.emit('structure');
  }

  addKeyframeAtCursor(slot: BodySlot, property: AnimatableProperty) {
    const clip = this.getSelectedClip();
    if (!clip) return;
    let track = clip.tracks.find((t) => t.target === slot && t.property === property);
    if (!track) {
      track = { target: slot, property, keyframes: [] };
      clip.tracks.push(track);
    }
    const part = this.config.bodyParts.find((p) => p.slot === slot);
    const base = part ? (part[property] as Vec3) : { x: 0, y: 0, z: 0 };
    const existing = track.keyframes.find((k) => Math.abs(k.time - this.cursorTime) < 1e-3);
    if (existing) existing.value = { ...base };
    else {
      track.keyframes.push({ time: this.cursorTime, value: { ...base }, easing: EasingType.LINEAR });
      track.keyframes.sort((a, b) => a.time - b.time);
    }
    this.emit('structure');
  }

  removeKeyframe(track: IAnimationTrackData, kf: IKeyframe) {
    const clip = this.getSelectedClip();
    if (!clip) return;
    const ti = clip.tracks.indexOf(track);
    if (ti < 0) return;
    const ki = track.keyframes.indexOf(kf);
    if (ki < 0) return;
    track.keyframes.splice(ki, 1);
    if (track.keyframes.length === 0) clip.tracks.splice(ti, 1);
    if (this.selectedKeyframe === kf) this.clearKeyframeSelection();
    this.emit('structure');
  }

  updateKeyframe(track: IAnimationTrackData, kf: IKeyframe, patch: Partial<IKeyframe>) {
    if (patch.time !== undefined) kf.time = Math.max(0, patch.time);
    if (patch.value !== undefined) kf.value = { ...patch.value };
    if (patch.easing !== undefined) kf.easing = patch.easing;
    track.keyframes.sort((a, b) => a.time - b.time);
    this.emit('value');
  }

  replaceConfig(config: ICharacterConfig) {
    this.config = cloneDeep(config);
    this.selectedSlot = config.bodyParts[0]?.slot ?? null;
    this.selectedClipId = config.animations[0]?.id ?? null;
    this.playingClipId = null;
    this.selectedTrack = null;
    this.selectedKeyframe = null;
    this.cursorTime = 0;
    this.activeLayer = 'base';
    this.emit('structure');
  }

  exportJSON(): string {
    return JSON.stringify(this.config, null, 2);
  }

  importJSON(json: string): boolean {
    try {
      const parsed = JSON.parse(json) as ICharacterConfig;
      this.replaceConfig(parsed);
      return true;
    } catch {
      return false;
    }
  }
}