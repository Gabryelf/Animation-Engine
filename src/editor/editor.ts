// src/editor/editor.ts
import { makeDefaultConfig } from './configs/default';
import { normalizeConfig } from './configs/normalize';
import { EditorState } from '@/editor/state/EditorState';
import { Viewport } from '@/editor/viewport/Viewport';
import { PartsPanel } from '@/editor/panels/PartsPanel';
import { AnimationPanel } from '@/editor/panels/AnimationPanel';
import { TimelinePanel } from '@/editor/panels/TimelinePanel';
import { ConfigManager } from '@/config/ConfigManager';
import { LocalStorageAdapter } from '@/config/storage/LocalStorageAdapter';
import { el } from '@/editor/ui/dom';
import { ICharacterConfig, BodySlot, AnimationType, EasingType } from '@/core/interfaces/ICharacter';

const HALF_PI = Math.PI / 2;

export async function runEditor() {
  // 1. Конфиг — из хранилища или дефолт
  const cm = new ConfigManager(new LocalStorageAdapter());
  const stored = await cm.loadCharacter('editor_humanoid');
  const config = normalizeConfig(stored ?? makeDefaultConfig());
  if (!stored) await cm.saveCharacter(config);

  // 2. Корневой layout: [PartsPanel] [Viewport + Timeline] [AnimationPanel]
  const root = el('div', { style: 'position:fixed;inset:0;display:flex;background:#161a20;' });
  document.body.appendChild(root);

  const center = el('div', { style: 'flex:1;display:flex;flex-direction:column;min-width:0;' });
  const viewportHost = el('div', { style: 'flex:1;position:relative;min-height:0;' });
  center.appendChild(viewportHost);

  const state = new EditorState(config);

  const viewport = new Viewport(viewportHost, state);
  const parts = new PartsPanel(state);
  const anim = new AnimationPanel(state, (id) => {
    if (id) viewport.character.getMixer().play(id, 0.2);
    else viewport.character.getMixer().stop(undefined, 0.2);
  });
  const timeline = new TimelinePanel(state);

  root.appendChild(parts.root);
  root.appendChild(center);
  root.appendChild(anim.root);
  center.appendChild(timeline.root);
}