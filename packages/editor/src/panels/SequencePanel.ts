// packages/editor/src/panels/SequencePanel.ts
import { EditorState } from '../state/EditorState';
import { el } from '../ui/dom';

const btnStyle =
  'padding:4px 8px;border-radius:4px;border:1px solid #3a4150;background:#242832;color:#e8eaed;cursor:pointer;font-size:11px;';
const inputStyle =
  'background:#242832;border:1px solid #3a4150;color:#e8eaed;border-radius:4px;padding:3px 5px;font-size:11px;width:64px;';

export class SequencePanel {
  readonly root: HTMLElement;
  private strip: HTMLElement;
  private header: HTMLElement;
  private frameDurHost: HTMLElement;

  constructor(
    private readonly state: EditorState,
    private readonly onPlay: (id: string | null) => void,
  ) {
    this.root = el('div', {
      style: 'border-top:1px solid #2a2f38;background:#14171d;display:flex;flex-direction:column;flex:0 0 auto;',
    });
    this.header = el('div', { style: 'padding:4px 10px;font:11px ui-monospace;color:#8b93a1;' });
    this.root.appendChild(this.header);

    const toolbar = el('div', { style: 'display:flex;gap:6px;padding:2px 10px;align-items:center;flex-wrap:wrap;' });
    this.root.appendChild(toolbar);

    const mk = (label: string, fn: () => void, title?: string) => {
      const b = el('button', { textContent: label, title: title ?? label, style: btnStyle });
      b.addEventListener('click', fn);
      toolbar.appendChild(b);
    };

    mk('➕ кадр', () => this.state.addFrame(), 'Добавить кадр после выбранного');
    mk('⧉ дублировать', () => this.state.duplicateFrame(), 'Дублировать выбранный кадр');
    mk('🗑 удалить', () => this.state.removeFrame(), 'Удалить выбранный кадр');

    const allLabel = el('span', { textContent: '⏱ всем кадрам:', style: 'font:11px system-ui;color:#8b93a1;' });
    toolbar.appendChild(allLabel);
    const allInput = el('input', { type: 'number', step: '0.05', min: '0.05', value: '0.2', style: inputStyle });
    allInput.onchange = () => this.state.setAllFrameDurations(+allInput.value || 0.2);
    toolbar.appendChild(allInput);

    mk('▶', () => {
      const id = this.state.getSelectedClipId();
      if (id) this.onPlay(id);
    }, 'Проиграть клип');
    mk('⏹', () => this.onPlay(null), 'Остановить');

    // Ввод длительности выбранного кадра подгружается в render()
    this.frameDurHost = el('div', { style: 'padding:2px 10px;display:flex;gap:6px;align-items:center;' });
    this.root.appendChild(this.frameDurHost);

    this.strip = el('div', {
      style: 'display:flex;gap:6px;padding:8px 10px;overflow-x:auto;overflow-y:hidden;',
    });
    this.root.appendChild(this.strip);

    state.subscribe(() => this.render());
    this.render();
  }

  private render() {
    const clip = this.state.getSelectedClip();
    this.strip.innerHTML = '';
    this.frameDurHost.innerHTML = '';
    if (!clip || clip.mode !== 'sequence') {
      this.header.textContent = 'Кадры — покадровый клип не выбран';
      return;
    }
    const frames = clip.frames ?? [];
    const total = clip.duration;
    this.header.textContent =
      `Кадры — ${clip.name} · ${frames.length} кадров · ${total.toFixed(2)}s${clip.loop ? ' · loop' : ''}`;

    const selIdx = this.state.getSelectedFrameIndex();
    for (let i = 0; i < frames.length; i++) {
      const isSel = i === selIdx;
      const cell = el('div', {
        style: `
          flex:0 0 auto;width:84px;padding:6px;border-radius:6px;cursor:pointer;font:11px system-ui;
          border:1px solid ${isSel ? '#3a6ec7' : '#2a2f38'};
          background:${isSel ? '#2a3a5a' : '#242832'};
          color:#e8eaed;text-align:center;
        `,
      }, [
        el('div', { textContent: `#${i + 1}`, style: 'font-weight:600;margin-bottom:2px;' }),
        el('div', { textContent: `${frames[i].duration.toFixed(2)}s`, style: 'opacity:.7;' }),
      ]);
      cell.addEventListener('click', () => this.state.selectFrame(i));
      this.strip.appendChild(cell);
    }

    if (selIdx !== null) {
      const f = frames[selIdx];
      if (f) {
        const label = el('span', { textContent: `⏱ длительность кадра #${selIdx + 1}:`, style: 'font:11px system-ui;color:#8b93a1;' });
        this.frameDurHost.appendChild(label);
        const inp = el('input', { type: 'number', step: '0.05', min: '0.05', value: String(f.duration), style: inputStyle });
        inp.onchange = () => this.state.setFrameDuration(selIdx, +inp.value || 0.2);
        this.frameDurHost.appendChild(inp);
      }
    }
  }
}
