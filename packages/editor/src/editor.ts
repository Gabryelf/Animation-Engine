// packages/editor/src/editor.ts
import {
  ConfigManager, LocalStorageAdapter, normalizeConfig,
} from '@anim/engine';
import { makeDefaultConfig } from './configs/default';
import { EditorState } from './state/EditorState';
import { Viewport } from './viewport/Viewport';
import { PartsPanel } from './panels/PartsPanel';
import { AnimationPanel } from './panels/AnimationPanel';
import { TimelinePanel } from './panels/TimelinePanel';
import { el } from './ui/dom';

export async function runEditor() {
  const cm = new ConfigManager(new LocalStorageAdapter());
  const stored = await cm.loadCharacter('editor_humanoid');
  const config = normalizeConfig((stored ?? makeDefaultConfig()) as any);
  if (!stored) await cm.saveCharacter(config);

  const root = el('div', {
    style: 'position:fixed;inset:0;display:flex;background:#161a20;',
  });
  document.body.appendChild(root);

  const center = el('div', {
    style: 'flex:1;display:flex;flex-direction:column;min-width:0;',
  });
  const viewportHost = el('div', {
    style: 'flex:1;position:relative;min-height:0;',
  });
  center.appendChild(viewportHost);

  const state = new EditorState(config);
  const viewport = new Viewport(viewportHost, state);
  const parts = new PartsPanel(state);
  const anim = new AnimationPanel(
    state,
    (id) => { if (id) viewport.playClip(id); else viewport.stopAll(); },
  );
  const timeline = new TimelinePanel(state);

  root.appendChild(parts.root);
  root.appendChild(center);
  root.appendChild(anim.root);
  center.appendChild(timeline.root);
}
