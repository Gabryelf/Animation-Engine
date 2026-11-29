// src/editor/state/EditorState.ts
import {
    ICharacterConfig, IAnimationClipData, BodySlot, IBodyPartConfig,
  } from '@/core/interfaces/ICharacter';
  import { cloneDeep } from '@/editor/ui/dom';
  
  export type StateChangeKind = 'structure' | 'value';
  type Listener = (kind: StateChangeKind) => void;
  
  export class EditorState {
    private config: ICharacterConfig;
    private selectedSlot: BodySlot | null;
    private selectedClipId: string | null;
    private playingClipId: string | null = null;
    private cursorTime = 0;
    private listeners = new Set<Listener>();
  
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
  
    getSelectedPart(): IBodyPartConfig | null {
      if (!this.selectedSlot) return null;
      return this.config.bodyParts.find((p) => p.slot === this.selectedSlot) ?? null;
    }
  
    getSelectedClip(): IAnimationClipData | null {
      if (!this.selectedClipId) return null;
      return this.config.animations.find((a) => a.id === this.selectedClipId) ?? null;
    }
  
    selectSlot(slot: BodySlot | null) { this.selectedSlot = slot; this.emit('structure'); }
    selectClip(id: string | null) { this.selectedClipId = id; this.emit('structure'); }
    setPlaying(id: string | null) { this.playingClipId = id; this.emit('value'); }
    setCursorTime(t: number) { this.cursorTime = t; this.emit('value'); }
  
    patchPart(slot: BodySlot, mutator: (part: IBodyPartConfig) => void) {
      const part = this.config.bodyParts.find((p) => p.slot === slot);
      if (!part) return;
      mutator(part);
      this.emit('value');
    }
  
    updateClip(id: string, patch: Partial<IAnimationClipData>) {
      const idx = this.config.animations.findIndex((a) => a.id === id);
      if (idx < 0) return;
      this.config.animations[idx] = { ...this.config.animations[idx], ...patch };
      this.emit('value');
    }
  
    /**
     * Заменяет конфиг целиком. Нормализация — на вызывающей стороне
     * (editor.ts / AnimationPanel при загрузке). Здесь только клон.
     */
    replaceConfig(config: ICharacterConfig) {
      this.config = cloneDeep(config);
      this.selectedSlot = config.bodyParts[0]?.slot ?? null;
      this.selectedClipId = config.animations[0]?.id ?? null;
      this.playingClipId = null;
      this.emit('structure');
    }
  }