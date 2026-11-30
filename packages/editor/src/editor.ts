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
import { KeyframeInspector } from './panels/KeyframeInspector';
import { el } from './ui/dom';

const TABS = [
  { id: 'parts', icon: '🦴', title: 'Скелет / части' },
  { id: 'anim',  icon: '🎬', title: 'Анимации' },
  { id: 'keys',  icon: '🎯', title: 'Кадры (keyframes)' },
] as const;

export async function runEditor() {
  const cm = new ConfigManager(new LocalStorageAdapter());
  const stored = await cm.loadCharacter('editor_humanoid');
  const config = normalizeConfig((stored ?? makeDefaultConfig()) as any);
  if (!stored) await cm.saveCharacter(config);

  const root = el('div', {
    style: 'position:fixed;inset:0;display:flex;background:#161a20;color:#e8eaed;font:13px system-ui;',
  });
  document.body.appendChild(root);

  // левый рейл иконок
  const rail = el('div', {
    style: 'width:52px;background:#14171d;border-right:1px solid #2a2f38;display:flex;flex-direction:column;align-items:center;padding-top:8px;gap:4px;',
  });
  root.appendChild(rail);

  const state = new EditorState(config);

  // сцена + таймлайн
  const center = el('div', { style: 'flex:1;display:flex;flex-direction:column;min-width:0;' });
  const viewportHost = el('div', { style: 'flex:1;position:relative;min-height:0;' });
  center.appendChild(viewportHost);
  const timeline = new TimelinePanel(state);
  center.appendChild(timeline.root);
  root.appendChild(center);

  const viewport = new Viewport(viewportHost, state);

  // правая панель — контейнер переключаемых вкладок
  const rightHost = el('div', {
    style: 'width:300px;display:flex;flex-direction:column;background:#1e2229;border-left:1px solid #2a2f38;overflow:hidden;',
  });
  root.appendChild(rightHost);

  const panels = {
    parts: new PartsPanel(state).root,
    anim: new AnimationPanel(state, (id) => id ? viewport.playClip(id) : viewport.stopAll()).root,
    keys: new KeyframeInspector(state).root,
  };

  const renderTab = (id: keyof typeof panels) => {
    rightHost.innerHTML = '';
    rightHost.appendChild(panels[id]);
    rail.querySelectorAll<HTMLButtonElement>('button').forEach((b) => {
      b.style.background = b.dataset.tab === id ? '#2e333f' : 'transparent';
    });
  };

  for (const t of TABS) {
    const b = document.createElement('button');
    b.dataset.tab = t.id;
    b.textContent = t.icon;
    b.title = t.title;
    b.style.cssText = 'width:38px;height:38px;border-radius:8px;border:none;background:transparent;color:#e8eaed;font-size:18px;cursor:pointer;';
    b.onclick = () => renderTab(t.id as keyof typeof panels);
    rail.appendChild(b);
  }

  // верхняя панель поверх вьюпорта
  const topbar = el('div', {
    style: 'position:absolute;top:8px;left:8px;display:flex;gap:6px;background:rgba(30,34,41,.8);padding:6px 10px;border-radius:8px;backdrop-filter:blur(6px);',
  });
  viewportHost.appendChild(topbar);

  const mkTop = (label: string, fn: () => void) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.style.cssText = 'background:#242832;border:1px solid #3a4150;color:#e8eaed;padding:4px 10px;border-radius:6px;cursor:pointer;font-size:12px;';
    b.onclick = fn;
    topbar.appendChild(b);
  };

  mkTop('▶ Play', () => {
    const id = state.getSelectedClipId();
    if (id) viewport.playClip(id);
  });
  mkTop('⏸ Stop', () => viewport.stopAll());
  mkTop('💾 Save', async () => {
    await cm.saveCharacter(state.getConfig() as any);
  });

  renderTab('parts');
}