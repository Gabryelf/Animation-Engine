// packages/editor/src/panels/AnimationPanel.ts
import {
  ConfigManager, LocalStorageAdapter, normalizeConfig,
  findMissingHumanoidSlots, makePartFromTemplate,
} from '@anim/engine';
import { EditorState } from '../state/EditorState';
import { el, button } from '../ui/dom';

export class AnimationPanel {
  readonly root: HTMLElement;
  private listHost: HTMLElement;
  private status: HTMLElement;
  private cm: ConfigManager;

  constructor(
    private readonly state: EditorState,
    private readonly onPlay: (id: string | null) => void,
  ) {
    this.cm = new ConfigManager(new LocalStorageAdapter());
    this.root = el('div', {
      style: 'flex:1;display:flex;flex-direction:column;overflow:hidden;',
    });
    this.root.appendChild(el('div', {
      textContent: 'Animations',
      style: 'padding:8px 12px;font:600 12px system-ui;color:#e8eaed;border-bottom:1px solid #2a2f38;',
    }));
    this.listHost = el('div', {
      style: 'flex:1;overflow-y:auto;overflow-x:hidden;padding:8px;display:flex;flex-direction:column;gap:4px;',
    });
    this.root.appendChild(this.listHost);

    const footer = el('div', {
      style: 'padding:8px;display:flex;flex-direction:column;gap:6px;border-top:1px solid #2a2f38;',
    });
    this.root.appendChild(footer);

    footer.appendChild(button('➕ новый клип (кадры)', () => {
      const name = prompt('Имя клипа', 'New Clip') ?? '';
      if (!name) return;
      this.state.createClip(name); // по умолчанию mode: 'sequence'
    }));
    footer.appendChild(button('➕ новый клип (таймлайн)', () => {
      const name = prompt('Имя клипа', 'New Clip') ?? '';
      if (!name) return;
      this.state.createClip(name, undefined, 'timeline');
    }));
    footer.appendChild(button('▶ Play selected', () => {
      const id = this.state.getSelectedClipId();
      if (id) this.onPlay(id);
    }));
    footer.appendChild(button('⏹ Stop', () => this.onPlay(null)));
    footer.appendChild(button('🧹 Удалить мои анимации', () => {
      if (!confirm('Удалить все созданные вами анимации? Дефолтные (Idle/Walk/Attack) останутся.')) return;
      this.state.removeUserClips();
      this.status.textContent = 'user clips removed';
    }));
    footer.appendChild(button('➕ Дополнить скелет', () => {
      const cfg = this.state.getConfig() as any;
      const missing = findMissingHumanoidSlots(cfg);
      if (missing.length === 0) { this.status.textContent = 'skeleton already complete'; return; }
      const newConfig = { ...cfg, bodyParts: [...cfg.bodyParts] };
      for (const slot of missing) {
        const part = makePartFromTemplate(slot);
        if (part) newConfig.bodyParts.push(part);
      }
      this.state.replaceConfig(newConfig);
      this.status.textContent = `added: ${missing.join(', ')}`;
    }));
    this.status = el('div', { style: 'font:11px ui-monospace;color:#8b93a1;padding:0 2px;' });
    footer.appendChild(this.status);
    footer.appendChild(button('💾 Save character', async () => {
      await this.cm.saveCharacter(this.state.getConfig() as any);
      this.status.textContent = 'saved.';
    }));
    footer.appendChild(button('📂 Load latest', async () => {
      const ids = await this.cm.listCharacters();
      if (!ids.length) { this.status.textContent = 'nothing saved'; return; }
      const cfg = await this.cm.loadCharacter(ids[0]);
      if (!cfg) { this.status.textContent = 'load failed'; return; }
      this.state.replaceConfig(normalizeConfig(cfg as any));
      this.status.textContent = `loaded ${ids[0]}`;
    }));
    footer.appendChild(button('⬇ Export JSON', () => {
      const json = this.state.exportJSON();
      const blob = new Blob([json], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${this.state.getConfig().id}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
    }));
    footer.appendChild(button('⬆ Import JSON', () => {
      const inp = document.createElement('input');
      inp.type = 'file';
      inp.accept = '.json,application/json';
      inp.onchange = async () => {
        const file = inp.files?.[0];
        if (!file) return;
        const text = await file.text();
        if (this.state.importJSON(text)) this.status.textContent = `imported ${file.name}`;
        else this.status.textContent = 'import failed: bad JSON';
      };
      inp.click();
    }));

    state.subscribe(() => this.render());
    this.render();
  }

  private render() {
    this.listHost.innerHTML = '';
    const config = this.state.getConfig();
    const sel = this.state.getSelectedClipId();
    const playing = this.state.getPlayingClipId();
    for (const clip of config.animations) {
      const isSel = clip.id === sel;
      const isPlaying = clip.id === playing;
      const modeLabel = clip.mode === 'sequence' ? 'кадры' : (clip.builtin ? 'дефолт' : 'таймлайн');
      const row = el('div', {
        style: `
          padding:7px 9px;border-radius:6px;cursor:pointer;font:12px system-ui;
          display:flex;justify-content:space-between;align-items:center;gap:6px;
          color:${isSel ? '#fff' : '#c9ced6'};
          background:${isSel ? '#3a6ec7' : '#242832'};
        `,
      }, [
        el('span', { style: 'display:flex;align-items:center;gap:6px;min-width:0;' }, [
          el('i', { className: isPlaying ? 'fa-solid fa-play' : 'fa-solid fa-circle-nodes', style: 'width:12px;text-align:center;opacity:.8;' } as any),
          el('span', { textContent: clip.name, style: 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;' }),
          el('span', {
            textContent: modeLabel,
            style: `font-size:10px;padding:1px 5px;border-radius:8px;border:1px solid #3a4150;opacity:.85;flex-shrink:0;`,
          }),
        ]),
        el('span', {
          textContent: `${clip.duration.toFixed(2)}s${clip.loop ? ' ↻' : ''}`,
          style: 'opacity:.6;font-size:11px;flex-shrink:0;',
        }),
        clip.builtin ? el('span') : (() => {
          const del = el('button', {
            textContent: '🗑',
            title: 'Удалить клип',
            style: 'background:transparent;border:none;color:#c98a7a;cursor:pointer;font-size:12px;flex-shrink:0;',
          });
          del.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!confirm(`Удалить клип «${clip.name}»?`)) return;
            if (this.state.removeClip(clip.id)) this.onPlay(null);
            else this.status.textContent = 'дефолтные клипы удалить нельзя';
          });
          return del;
        })(),
      ]);
      row.addEventListener('click', () => this.state.selectClip(clip.id));
      this.listHost.appendChild(row);
    }
  }
}
