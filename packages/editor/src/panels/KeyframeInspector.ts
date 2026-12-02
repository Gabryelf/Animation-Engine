// packages/editor/src/panels/KeyframeInspector.ts
import { EditorState } from '../state/EditorState';
import { el, button } from '../ui/dom';
import { EasingType, AnimationType } from '@anim/engine';

const inputStyle = 'background:#242832;border:1px solid #3a4150;color:#e8eaed;border-radius:4px;padding:4px 6px;font-size:12px;width:100%;';
const labelStyle = 'display:flex;flex-direction:column;gap:2px;font:11px ui-monospace;color:#8b93a1;';

export class KeyframeInspector {
  readonly root: HTMLElement;
  private host: HTMLElement;

  constructor(private readonly state: EditorState) {
    this.root = el('div', {
      style: 'flex:1;overflow:auto;padding:10px;display:flex;flex-direction:column;gap:8px;',
    });
    this.host = el('div', { style: 'display:flex;flex-direction:column;gap:8px;' });
    this.root.appendChild(this.host);
    state.subscribe(() => this.render());
    this.render();
  }

  private render() {
    this.host.innerHTML = '';
    const clip = this.state.getSelectedClip();
    if (!clip) {
      this.host.appendChild(el('div', { textContent: 'Клип не выбран', style: 'color:#8b93a1;font-size:12px;' }));
      return;
    }

    // --- Общие настройки клипа ---
    this.host.appendChild(el('div', { textContent: 'Clip', style: 'font:600 12px system-ui;color:#9aa3b2;' }));
    const name = el('input', { value: clip.name, style: inputStyle });
    name.oninput = () => this.state.updateClipMeta({ name: name.value });
    this.host.appendChild(el('label', { textContent: 'name', style: labelStyle }, [name]));

    const loop = el('input', { type: 'checkbox' });
    loop.checked = clip.loop;
    loop.onchange = () => this.state.updateClipMeta({ loop: loop.checked });
    this.host.appendChild(el('label', { textContent: 'loop', style: labelStyle }, [loop]));

    const typeSel = el('select', { style: inputStyle });
    for (const t of Object.values(AnimationType)) {
      const o = el('option', { value: t, textContent: t });
      if (t === clip.type) o.selected = true;
      typeSel.appendChild(o);
    }
    typeSel.onchange = () => this.state.updateClipMeta({ type: typeSel.value as AnimationType });
    this.host.appendChild(el('label', { textContent: 'type', style: labelStyle }, [typeSel]));

    if (clip.mode === 'sequence') {
      this.host.appendChild(el('div', {
        textContent:
          `Покадровый клип: ${clip.frames?.length ?? 0} кадров, ` +
          `суммарная длительность ${clip.duration.toFixed(2)}s. ` +
          `Длительность задаётся в панели кадров внизу; правка поз — на вкладке Parts.`,
        style: 'font:11px system-ui;color:#8b93a1;margin-top:6px;line-height:1.4;',
      }));
      return;
    }

    // --- timeline: длительность и ключи ---
    const dur = el('input', { type: 'number', value: String(clip.duration), step: '0.1', style: inputStyle });
    dur.onchange = () => this.state.updateClipMeta({ duration: Math.max(0.05, +dur.value) });
    this.host.appendChild(el('label', { textContent: 'duration (s)', style: labelStyle }, [dur]));

    const sel = this.state.getSelectedKeyframe();
    if (!sel) {
      this.host.appendChild(el('div', {
        textContent: 'Клик по ключу на таймлайне — здесь правка value.',
        style: 'color:#8b93a1;font-size:11px;margin-top:6px;',
      }));
      return;
    }
    const { track, kf } = sel;
    this.host.appendChild(el('div', {
      textContent: `Key @ ${kf.time.toFixed(2)}s · ${track.target}.${track.property}`,
      style: 'font:600 12px system-ui;color:#e8eaed;margin-top:6px;',
    }));
    const timeInput = el('input', { type: 'number', value: String(kf.time), step: '0.01', style: inputStyle });
    timeInput.onchange = () => {
      const max = clip.duration;
      this.state.updateKeyframe(track, kf, { time: Math.max(0, Math.min(max, +timeInput.value)) });
    };
    this.host.appendChild(el('label', { textContent: 'time (s)', style: labelStyle }, [timeInput]));
    for (const axis of ['x', 'y', 'z'] as const) {
      const inp = el('input', { type: 'number', value: String(kf.value[axis]), step: '0.01', style: inputStyle });
      inp.onchange = () => {
        this.state.updateKeyframe(track, kf, { value: { ...kf.value, [axis]: +inp.value } });
      };
      this.host.appendChild(el('label', { textContent: axis, style: labelStyle }, [inp]));
    }
    const easingSel = el('select', { style: inputStyle });
    for (const e of Object.values(EasingType)) {
      const o = el('option', { value: e, textContent: e });
      if (e === kf.easing) o.selected = true;
      easingSel.appendChild(o);
    }
    easingSel.onchange = () => this.state.updateKeyframe(track, kf, { easing: easingSel.value as EasingType });
    this.host.appendChild(el('label', { textContent: 'easing', style: labelStyle }, [easingSel]));
    this.host.appendChild(button('🗑 удалить ключ', () => this.state.removeKeyframe(track, kf)));
  }
}
