// packages/editor/src/state/EditorState.ts
import {
  ICharacterConfig, IAnimationClipData, IAnimationFrameData, AnimationMode,
  BodySlot, IBodyPartConfig, IAnimationTrackData, IKeyframe,
  AnimatableProperty, EasingType, AnimationType,
  EQUIPMENT_SLOTS, type CharacterLayer, layerOfSlot,
} from '@anim/engine';
import type { Vec3 } from '@anim/engine';
import { cloneDeep } from '../ui/dom';

export type StateChangeKind = 'structure' | 'value';
type Listener = (kind: StateChangeKind) => void;

interface PoseSnapshot { slot: BodySlot; position: Vec3; rotation: Vec3; scale: Vec3; }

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

  // --- покадровый режим ---
  private selectedFrameIndex: number | null = null;
  /** Базовые трансформы частей, сохранённые на время правки sequence-клипа. */
  private savedBaseParts: PoseSnapshot[] | null = null;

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
  getSelectedClipMode(): AnimationMode {
    return this.getSelectedClip()?.mode ?? 'timeline';
  }
  isSequenceEditing(): boolean {
    return this.getSelectedClipMode() === 'sequence';
  }
  getSelectedFrameIndex(): number | null { return this.selectedFrameIndex; }
  getSelectedFrame(): IAnimationFrameData | null {
    const clip = this.getSelectedClip();
    if (!clip || clip.mode !== 'sequence' || this.selectedFrameIndex === null) return null;
    return clip.frames?.[this.selectedFrameIndex] ?? null;
  }

  /** Список слотов активного слоя, в порядке отображения. */
  getSlotsOfActiveLayer(): BodySlot[] {
    if (this.activeLayer === 'base') {
      return this.config.bodyParts
        .filter((p) => !layerOfSlot(p.slot).includes('equipment') as unknown as boolean)
        .map((p) => p.slot);
    }
    return EQUIPMENT_SLOTS.filter((s) => this.config.bodyParts.some((p) => p.slot === s));
  }

  selectSlot(slot: BodySlot) {
    this.selectedSlot = slot;
    this.emit('structure');
  }
  setActiveLayer(layer: CharacterLayer) {
    this.activeLayer = layer;
    this.selectedSlot = null;
    this.emit('structure');
  }

  selectClip(id: string | null) {
    const prev = this.getSelectedClip();
    if (prev && prev.mode === 'sequence') this.restoreBasePose();
    this.selectedClipId = id;
    this.selectedTrack = null;
    this.selectedKeyframe = null;
    this.selectedFrameIndex = null;
    const next = this.config.animations.find((a) => a.id === id);
    if (next && next.mode === 'sequence') {
      this.saveBasePose();
      next.frames = next.frames ?? [];
      if (next.frames.length === 0) next.frames.push(this.captureCurrentPose());
      this.selectedFrameIndex = 0;
      this.applyFrameToParts(next, 0);
    }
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
    const clip = this.getSelectedClip();
    if (clip && clip.mode === 'sequence') {
      this.syncFramePose(clip, slot);
    } else if (autoKey) {
      this.addKeyframeAtCursor(slot, this.selectedProperty);
    }
    this.emit('value');
  }

  addEquipmentPart(slot: BodySlot): boolean {
    if (!EQUIPMENT_SLOTS.includes(slot)) return false;
    if (this.config.bodyParts.some((p) => p.slot === slot)) return false;
    const type = slot;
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
    for (const clip of this.config.animations) {
      clip.tracks = clip.tracks.filter((t) => t.target !== slot);
      if (clip.frames) {
        for (const f of clip.frames) f.pose = f.pose.filter((e) => e.slot !== slot);
      }
    }
    if (this.selectedSlot === slot) this.selectedSlot = null;
    this.emit('structure');
  }

  updateClip(id: string, patch: Partial<IAnimationClipData>) {
    const idx = this.config.animations.findIndex((a) => a.id === id);
    if (idx < 0) return;
    this.config.animations[idx] = { ...this.config.animations[idx], ...patch };
    this.recalcClipDuration(this.config.animations[idx]);
    this.emit('value');
  }
  updateClipMeta(patch: Partial<Pick<IAnimationClipData, 'name' | 'duration' | 'loop' | 'type'>>) {
    if (this.selectedClipId) this.updateClip(this.selectedClipId, patch);
  }

  /** Новый клип по умолчанию — покадровый (mode: 'sequence'). */
  createClip(name: string, type: AnimationType = AnimationType.CUSTOM, mode: AnimationMode = 'sequence') {
    const id = `clip_${Date.now().toString(36)}`;
    const clip: IAnimationClipData = {
      id, name, type, duration: 1, loop: true, mode,
      tracks: [],
      frames: mode === 'sequence' ? [this.captureCurrentPose()] : undefined,
      editor: {},
    };
    this.config.animations.push(clip);
    this.selectClip(id);
  }

  /** Удалить клип. Builtin (дефолтные) удалить нельзя — вернёт false. */
  removeClip(id: string): boolean {
    const idx = this.config.animations.findIndex((a) => a.id === id);
    if (idx < 0) return false;
    if (this.config.animations[idx].builtin) return false;
    const removed = this.config.animations[idx];
    this.config.animations.splice(idx, 1);
    if (removed.mode === 'sequence' && this.selectedClipId === id) this.restoreBasePose();
    if (this.selectedClipId === id) {
      this.selectClip(this.config.animations[0]?.id ?? null);
    } else {
      this.emit('structure');
    }
    return true;
  }

  /** Почистить все созданные пользователем анимации, оставить только дефолтные. */
  removeUserClips() {
    const removedSeqSelected = this.config.animations.some(
      (a) => a.id === this.selectedClipId && a.mode === 'sequence',
    );
    this.config.animations = this.config.animations.filter((a) => a.builtin === true);
    if (removedSeqSelected) this.restoreBasePose();
    this.selectClip(this.config.animations[0]?.id ?? null);
  }

  addKeyframeAtCursor(slot: BodySlot, property: AnimatableProperty) {
    const clip = this.getSelectedClip();
    if (!clip || clip.mode === 'sequence') return;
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
    if (!clip || clip.mode === 'sequence') return;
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
    const clip = this.getSelectedClip();
    if (patch.time !== undefined) {
      kf.time = Math.max(0, clip ? Math.min(clip.duration, patch.time) : patch.time);
    }
    if (patch.value !== undefined) kf.value = { ...patch.value };
    if (patch.easing !== undefined) kf.easing = patch.easing;
    track.keyframes.sort((a, b) => a.time - b.time);
    this.emit('value');
  }

  // ===== Покадровый режим =====

  /** Добавить кадр (по умолчанию после выбранного или в конец). */
  addFrame(afterIndex: number | null = null) {
    const clip = this.getSelectedClip();
    if (!clip || clip.mode !== 'sequence') return;
    clip.frames = clip.frames ?? [];
    const at = afterIndex === null ? clip.frames.length : afterIndex + 1;
    clip.frames.splice(at, 0, this.captureCurrentPose());
    this.selectedFrameIndex = at;
    this.recalcClipDuration(clip);
    this.emit('structure');
  }

  duplicateFrame(index: number | null = null) {
    const clip = this.getSelectedClip();
    if (!clip || clip.mode !== 'sequence' || !clip.frames) return;
    const i = index ?? this.selectedFrameIndex;
    if (i === null) return;
    const src = clip.frames[i];
    if (!src) return;
    const copy: IAnimationFrameData = {
      duration: src.duration,
      pose: src.pose.map((e) => ({
        slot: e.slot,
        position: { ...e.position },
        rotation: { ...e.rotation },
        scale: { ...e.scale },
      })),
      thumbnail: src.thumbnail,
    };
    clip.frames.splice(i + 1, 0, copy);
    this.selectedFrameIndex = i + 1;
    this.recalcClipDuration(clip);
    this.emit('structure');
  }

  removeFrame(index: number | null = null) {
    const clip = this.getSelectedClip();
    if (!clip || clip.mode !== 'sequence' || !clip.frames) return;
    if (clip.frames.length <= 1) return; // минимум один кадр
    const i = index ?? this.selectedFrameIndex;
    if (i === null) return;
    clip.frames.splice(i, 1);
    this.selectedFrameIndex = Math.max(0, Math.min(this.selectedFrameIndex ?? 0, clip.frames.length - 1));
    this.recalcClipDuration(clip);
    this.emit('structure');
  }

  setFrameDuration(index: number, seconds: number) {
    const clip = this.getSelectedClip();
    if (!clip || clip.mode !== 'sequence' || !clip.frames) return;
    const f = clip.frames[index];
    if (!f) return;
    f.duration = Math.max(0.05, seconds);
    this.recalcClipDuration(clip);
    this.emit('value');
  }

  /** Задать одинаковый временной промежуток всем кадрам. */
  setAllFrameDurations(seconds: number) {
    const clip = this.getSelectedClip();
    if (!clip || clip.mode !== 'sequence' || !clip.frames) return;
    const d = Math.max(0.05, seconds);
    for (const f of clip.frames) f.duration = d;
    this.recalcClipDuration(clip);
    this.emit('value');
  }

  selectFrame(index: number) {
    const clip = this.getSelectedClip();
    if (!clip || clip.mode !== 'sequence') return;
    const len = clip.frames?.length ?? 1;
    this.selectedFrameIndex = Math.max(0, Math.min(index, len - 1));
    this.applyFrameToParts(clip, this.selectedFrameIndex);
    this.emit('structure');
  }

  // ===== Вспомогательное =====

  private captureCurrentPose(): IAnimationFrameData {
    return {
      duration: 0.2,
      pose: this.config.bodyParts.map((p) => ({
        slot: p.slot,
        position: { ...p.position },
        rotation: { ...p.rotation },
        scale: { ...p.scale },
      })),
    };
  }

  private applyFrameToParts(clip: IAnimationClipData, idx: number) {
    const frame = clip.frames?.[idx];
    if (!frame) return;
    const bySlot = new Map(frame.pose.map((e) => [e.slot, e]));
    for (const p of this.config.bodyParts) {
      const e = bySlot.get(p.slot);
      if (!e) continue;
      p.position = { ...e.position };
      p.rotation = { ...e.rotation };
      p.scale = { ...e.scale };
    }
  }

  private syncFramePose(clip: IAnimationClipData, slot: BodySlot) {
    if (this.selectedFrameIndex === null) return;
    const frame = clip.frames?.[this.selectedFrameIndex];
    const part = this.config.bodyParts.find((p) => p.slot === slot);
    if (!frame || !part) return;
    const entry = frame.pose.find((e) => e.slot === slot);
    const snap: PoseSnapshot = {
      slot,
      position: { ...part.position },
      rotation: { ...part.rotation },
      scale: { ...part.scale },
    };
    if (!entry) frame.pose.push(snap);
    else {
      entry.position = snap.position;
      entry.rotation = snap.rotation;
      entry.scale = snap.scale;
    }
  }

  private saveBasePose() {
    this.savedBaseParts = this.config.bodyParts.map((p) => ({
      slot: p.slot,
      position: { ...p.position },
      rotation: { ...p.rotation },
      scale: { ...p.scale },
    }));
  }

  private restoreBasePose() {
    if (!this.savedBaseParts) return;
    const bySlot = new Map(this.savedBaseParts.map((e) => [e.slot, e]));
    for (const p of this.config.bodyParts) {
      const e = bySlot.get(p.slot);
      if (!e) continue;
      p.position = { ...e.position };
      p.rotation = { ...e.rotation };
      p.scale = { ...e.scale };
    }
    this.savedBaseParts = null;
  }

  private recalcClipDuration(clip: IAnimationClipData) {
    if (clip.mode === 'sequence' && clip.frames && clip.frames.length > 0) {
      clip.duration = clip.frames.reduce((s, f) => s + f.duration, 0);
    }
  }

  replaceConfig(config: ICharacterConfig) {
    this.restoreBasePose();
    this.config = cloneDeep(config);
    this.selectedSlot = config.bodyParts[0]?.slot ?? null;
    this.selectedClipId = config.animations[0]?.id ?? null;
    this.playingClipId = null;
    this.selectedTrack = null;
    this.selectedKeyframe = null;
    this.selectedFrameIndex = null;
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
