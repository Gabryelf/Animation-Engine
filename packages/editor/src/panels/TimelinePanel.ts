// packages/editor/src/panels/TimelinePanel.ts
import { EditorState } from '../state/EditorState';
import { el } from '../ui/dom';
import type { IAnimationTrackData, IKeyframe, AnimatableProperty } from '@anim/engine';

const btnStyle =
  'padding:3px 8px;border-radius:4px;border:1px solid #3a4150;background:#242832;color:#e8eaed;cursor:pointer;font-size:11px;';

export class TimelinePanel {
  readonly root: HTMLElement;
  private canvas: HTMLCanvasElement;
  private header: HTMLElement;
  private toolbar: HTMLElement;
  private notice: HTMLElement;
  private padding = 24;
  private rowH = 20;
  private headH = 18;
  private dragging: 'cursor' | { track: IAnimationTrackData; kf: IKeyframe } | null = null;

  constructor(private readonly state: EditorState) {
    this.root = el('div', {
      style: 'border-top:1px solid #2a2f38;background:#14171d;flex:0 0 auto;',
    });
    this.header = el('div', { style: 'padding:4px 10px;font:11px ui-monospace;color:#8b93a1;' });
    this.root.appendChild(this.header);

    this.toolbar = el('div', { style: 'display:flex;gap:6px;padding:2px 10px;align-items:center;' });
    this.root.appendChild(this.toolbar);

    this.canvas = document.createElement('canvas');
    this.canvas.style.cssText = 'display:block;width:100%;height:160px;';
    this.root.appendChild(this.canvas);

    this.notice = el('div', {
      textContent: 'Выбран покадровый клип — редактируйте кадры в панели ниже. Таймлайн здесь неактивен.',
      style: 'padding:10px;font:12px system-ui;color:#8b93a1;display:none;',
    });
    this.root.appendChild(this.notice);

    this.buildToolbar();
    this.bindCanvas();
    state.subscribe(() => this.render());
    this.render();
  }

  private buildToolbar() {
    const t = this.toolbar;
    t.innerHTML = '';
    const mk = (label: string, fn: () => void, title?: string) => {
      const b = el('button', { textContent: label, title: title ?? label, style: btnStyle });
      b.addEventListener('click', fn);
      t.appendChild(b);
    };
    mk('＋ key', () => {
      const slot = this.state.getSelectedSlot();
      if (!slot) return;
      this.state.addKeyframeAtCursor(slot, this.state.getSelectedProperty());
    }, 'Добавить ключ выбранной части/свойства в позицию курсора');
    mk('− key', () => {
      const sel = this.state.getSelectedKeyframe();
      if (!sel) return;
      this.state.removeKeyframe(sel.track, sel.kf);
    }, 'Удалить выбранный ключ');
    mk('⏱ 0.1', () => {
      const t0 = this.state.getCursorTime();
      this.state.setCursorTime(Math.round(t0 * 10) / 10);
    }, 'Округлить курсор до 0.1с');
    const propSel = document.createElement('select');
    propSel.style.cssText =
      'padding:3px 6px;border-radius:4px;border:1px solid #3a4150;background:#242832;color:#e8eaed;font-size:11px;';
    for (const p of ['rotation', 'position', 'scale'] as const) {
      const o = document.createElement('option');
      o.value = p; o.textContent = p;
      if (p === this.state.getSelectedProperty()) o.selected = true;
      propSel.appendChild(o);
    }
    propSel.onchange = () => this.state.setSelectedProperty(propSel.value as AnimatableProperty);
    t.appendChild(propSel);
  }

  private render() {
    const clip = this.state.getSelectedClip();
    const isSequence = !!clip && clip.mode === 'sequence';
    this.canvas.style.display = isSequence ? 'none' : 'block';
    this.toolbar.style.display = isSequence ? 'none' : 'flex';
    this.notice.style.display = isSequence ? 'block' : 'none';
    if (!clip) {
      this.header.textContent = 'Timeline — клип не выбран';
      return;
    }
    if (isSequence) {
      this.header.textContent = `Timeline — ${clip.name} · покадровый режим`;
      return;
    }
    this.header.textContent =
      `Timeline — ${clip.name} · ${clip.duration.toFixed(2)}s · ${clip.loop ? 'loop' : 'once'} · ` +
      `${clip.tracks.length} tracks · t=${this.state.getCursorTime().toFixed(2)}`;
    this.draw();
  }

  private toTime(x: number): number {
    const w = this.canvas.clientWidth;
    const usable = w - this.padding * 2;
    const clip = this.state.getSelectedClip();
    if (!clip) return 0;
    return Math.max(0, Math.min(clip.duration, ((x - this.padding) / Math.max(1, usable)) * clip.duration));
  }

  private hitTest(x: number, y: number): { track: IAnimationTrackData; kf: IKeyframe } | null {
    const clip = this.state.getSelectedClip();
    if (!clip || clip.mode === 'sequence') return null;
    const w = this.canvas.clientWidth;
    const usable = w - this.padding * 2;
    const xOf = (t: number) => this.padding + (t / Math.max(0.01, clip.duration)) * usable;
    for (const track of clip.tracks) {
      const rowY = this.headH + clip.tracks.indexOf(track) * this.rowH;
      for (const kf of track.keyframes) {
        const kx = xOf(kf.time);
        const ky = rowY + this.rowH / 2;
        if (Math.hypot(x - kx, y - ky) <= 7) return { track, kf };
      }
    }
    return null;
  }

  private bindCanvas() {
    const c = this.canvas;
    c.addEventListener('pointerdown', (e) => {
      const rect = c.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const hit = this.hitTest(x, y);
      if (hit) {
        this.state.selectKeyframe(hit.track, hit.kf);
        this.dragging = { track: hit.track, kf: hit.kf };
      } else {
        this.state.setCursorTime(this.toTime(x));
        this.dragging = 'cursor';
      }
      c.setPointerCapture(e.pointerId);
      this.draw();
    });
    c.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      const rect = c.getBoundingClientRect();
      const t = this.toTime(e.clientX - rect.left);
      if (this.dragging === 'cursor') {
        this.state.setCursorTime(t);
      } else {
        const clip = this.state.getSelectedClip();
        const dur = clip?.duration ?? t;
        this.state.updateKeyframe(this.dragging.track, this.dragging.kf, {
          time: Math.max(0, Math.min(dur, t)),
        });
      }
      this.draw();
    });
    c.addEventListener('pointerup', (e) => {
      this.dragging = null;
      try { c.releasePointerCapture(e.pointerId); } catch {}
    });
  }

  private draw() {
    const clip = this.state.getSelectedClip();
    const c = this.canvas;
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, c.clientWidth);
    const h = 160;
    c.width = Math.floor(w * dpr);
    c.height = Math.floor(h * dpr);
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#14171d';
    ctx.fillRect(0, 0, w, h);
    if (!clip || clip.mode === 'sequence') return;

    const usable = w - this.padding * 2;
    const xOf = (t: number) => this.padding + (t / Math.max(0.01, clip.duration)) * usable;

    // Сетка времени
    const step = clip.duration > 4 ? 1 : clip.duration > 1.5 ? 0.5 : 0.25;
    ctx.strokeStyle = '#2a2f38';
    ctx.fillStyle = '#6f7682';
    ctx.font = '10px ui-monospace';
    ctx.lineWidth = 1;
    for (let t = 0; t <= clip.duration + 1e-6; t += step) {
      const x = xOf(t);
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      ctx.fillText(`${t.toFixed(2)}s`, x + 2, this.headH - 4);
    }

    // Строки треков
    clip.tracks.forEach((track, i) => {
      const y = this.headH + i * this.rowH;
      if (i % 2 === 1) {
        ctx.fillStyle = '#181c23';
        ctx.fillRect(0, y, w, this.rowH);
      }
      ctx.fillStyle = '#8b93a1';
      ctx.font = '10px system-ui';
      ctx.fillText(`${track.target}.${track.property}`, 4, y + this.rowH - 6);
      for (const kf of track.keyframes) {
        const kx = xOf(kf.time);
        const ky = y + this.rowH / 2;
        const sel = this.state.getSelectedKeyframe();
        const isSel = sel?.track === track && sel?.kf === kf;
        ctx.beginPath();
        ctx.arc(kx, ky, isSel ? 5 : 3.5, 0, Math.PI * 2);
        ctx.fillStyle = isSel ? '#9fd4ff' : '#e8a33d';
        ctx.fill();
        ctx.strokeStyle = '#14171d';
        ctx.stroke();
      }
    });

    // Курсор
    const cx = xOf(this.state.getCursorTime());
    ctx.strokeStyle = '#9fd4ff';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, h); ctx.stroke();
    ctx.lineWidth = 1;
  }
}
