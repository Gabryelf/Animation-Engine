// packages/editor/src/editor.ts
import {
  ConfigManager, LocalStorageAdapter, normalizeConfig,
} from '@anim/engine';
import { makeDefaultConfig } from './configs/default';
import { EditorState } from './state/EditorState';
import { Viewport } from './viewport/Viewport';
import { PartsPanel } from './panels/PartsPanel';
import { SettingsPanel } from './panels/SettingsPanel';
import { AnimationPanel } from './panels/AnimationPanel';
import { TimelinePanel } from './panels/TimelinePanel';
import { SequencePanel } from './panels/SequencePanel';
import { KeyframeInspector } from './panels/KeyframeInspector';
import { el } from './ui/dom';

const TABS = [
  { id: 'parts', icon: 'fa-solid fa-bone', title: 'Скелет / части' },
  { id: 'anim',  icon: 'fa-solid fa-film', title: 'Анимации' },
  { id: 'keys',  icon: 'fa-solid fa-key',  title: 'Кадры (keyframes)' },
] as const;

const TOP_BTN =
  'background:#242832;border:1px solid #3a4150;color:#e8eaed;padding:5px 10px;border-radius:6px;cursor:pointer;font-size:12px;display:inline-flex;align-items:center;gap:6px;';
const TOP_BTN_ACTIVE =
  'background:#2e4a7a;border:1px solid #3a6ec7;color:#cfe4ff;padding:5px 10px;border-radius:6px;cursor:pointer;font-size:12px;display:inline-flex;align-items:center;gap:6px;';

export async function runEditor() {
  const cm = new ConfigManager(new LocalStorageAdapter());
  const stored = await cm.loadCharacter('editor_humanoid');
  const config = normalizeConfig((stored ?? makeDefaultConfig()) as any);
  if (!stored) await cm.saveCharacter(config);

  const root = el('div', {
    style: 'position:fixed;inset:0;display:flex;background:#161a20;color:#e8eaed;font:13px system-ui;overflow:hidden;',
  });
  document.body.appendChild(root);

  // Левая панель иконок
  const rail = el('div', {
    style: 'width:52px;background:#14171d;border-right:1px solid #2a2f38;display:flex;flex-direction:column;align-items:center;padding-top:8px;gap:4px;flex-shrink:0;',
  });
  root.appendChild(rail);

  const state = new EditorState(config);

  // Центр: сцена + нижняя панель (кадры ИЛИ таймлайн — по режиму клипа)
  const center = el('div', { style: 'flex:1;display:flex;flex-direction:column;min-width:0;' });
  const viewportHost = el('div', { style: 'flex:1;position:relative;min-height:0;' });
  center.appendChild(viewportHost);

  const bottomHost = el('div', { style: 'flex:0 0 auto;' });
  center.appendChild(bottomHost);
  root.appendChild(center);

  const viewport = new Viewport(viewportHost, state);
  const playById = (id: string | null) => (id ? viewport.playClip(id) : viewport.stopAll());

  const timelinePanel = new TimelinePanel(state);
  const sequencePanel = new SequencePanel(state, playById);

  const renderBottom = () => {
    bottomHost.innerHTML = '';
    bottomHost.appendChild(
      state.getSelectedClipMode() === 'sequence' ? sequencePanel.root : timelinePanel.root,
    );
  };
  state.subscribe((kind) => { if (kind === 'structure') renderBottom(); });
  renderBottom();

  // Панель настроек: между сценой и правой панелью. Открывается и
  // закрывается ТОЛЬКО вручную — кнопкой в топбаре или крестиком.
  const settingsHost = el('div', {
    style: 'width:280px;display:none;flex-direction:column;background:#1c2027;border-left:1px solid #2a2f38;border-right:1px solid #2a2f38;overflow:hidden;flex-shrink:0;',
  });
  root.appendChild(settingsHost);

  const settingsPanel = new SettingsPanel(state, () => setSettingsOpen(false));
  settingsHost.appendChild(settingsPanel.root);

  // Правая панель (вкладки)
  const rightHost = el('div', {
    className: 'side-panel',
    style: 'width:320px;display:flex;flex-direction:column;background:#1e2229;border-left:1px solid #2a2f38;overflow-y:auto;overflow-x:hidden;flex-shrink:0;',
  });
  root.appendChild(rightHost);

  const panels = {
    parts: new PartsPanel(state).root,
    anim: new AnimationPanel(state, playById).root,
    keys: new KeyframeInspector(state).root,
  };
  const renderTab = (id: keyof typeof panels) => {
    rightHost.innerHTML = '';
    rightHost.appendChild(panels[id]);
    rail.querySelectorAll<HTMLButtonElement>('button').forEach((b) => {
      const active = b.dataset.tab === id;
      b.style.background = active ? '#2e333f' : 'transparent';
      b.style.color = active ? '#9fd4ff' : '#c9ced6';
    });
  };
  for (const t of TABS) {
    const b = document.createElement('button');
    b.dataset.tab = t.id;
    b.title = t.title;
    b.innerHTML = `<i class="${t.icon}"></i>`;
    b.style.cssText = 'width:38px;height:38px;border-radius:8px;border:none;background:transparent;color:#c9ced6;font-size:16px;cursor:pointer;';
    b.onclick = () => renderTab(t.id as keyof typeof panels);
    rail.appendChild(b);
  }

  // Верхняя панель над viewport
  const topbar = el('div', {
    style: 'position:absolute;top:8px;left:8px;display:flex;gap:6px;background:rgba(30,34,41,.85);padding:6px 10px;border-radius:8px;backdrop-filter:blur(6px);z-index:5;',
  });
  viewportHost.appendChild(topbar);

  const mkTop = (icon: string, label: string, fn: () => void) => {
    const b = document.createElement('button');
    b.innerHTML = `<i class="${icon}"></i> ${label}`;
    b.style.cssText = TOP_BTN;
    b.onclick = fn;
    topbar.appendChild(b);
    return b;
  };

  mkTop('fa-solid fa-play', 'Play', () => {
    const id = state.getSelectedClipId();
    if (id) viewport.playClip(id);
  });
  mkTop('fa-solid fa-stop', 'Stop', () => viewport.stopAll());
  mkTop('fa-solid fa-floppy-disk', 'Save', async () => {
    await cm.saveCharacter(state.getConfig() as any);
  });

  // Переключатель настроек: единственная точка управления панелью.
  let settingsOpen = false;
  const setSettingsOpen = (v: boolean) => {
    if (settingsOpen === v) return;
    settingsOpen = v;
    settingsHost.style.display = v ? 'flex' : 'none';
    settingsToggle.style.cssText = v ? TOP_BTN_ACTIVE : TOP_BTN;
    // Вьюпорт занял новую ширину — сообщить ему об изменении размеров.
    window.dispatchEvent(new Event('resize'));
  };
  const settingsToggle = mkTop('fa-solid fa-sliders', 'Настройки', () => {
    setSettingsOpen(!settingsOpen);
  });

  renderTab('parts');
}
