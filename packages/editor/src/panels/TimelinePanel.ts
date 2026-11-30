// packages/editor/src/panels/TimelinePanel.ts
import { EditorState } from '../state/EditorState';
import { el } from '../ui/dom';
import type { IAnimationTrackData, IKeyframe, AnimatableProperty } from '@anim/engine';

export class TimelinePanel {
  readonly root: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private header: HTMLElement;
  private toolbar: HTMLElement;
  private padding = 44;
  private dragging: 'cursor' | { track: IAnimationTrackData; kf: IKeyframe } | null = null;

  constructor(private readonly state: EditorState) {
    this.root = el('div', {
      style: 'height:220px;background:#1a1d24;border-top:1px solid #2a2f38;display:flex;flex-direction:column;',
    });

    this.header = el('div', {
      style: 'display:flex;gap:6px;align-items:center;padding:6px 12px;font:600 12px system-ui;color:#9aa3b2;border-bottom:1px solid #2a2f38;',
    });
    this.root.appendChild(this.header);

    this.toolbar = el('div', { style: 'display:flex;gap:4px;padding:4px 8px;border-bottom:1px solid #232730;flex-wrap:wrap;' });
    this.root.appendChild(this.toolbar);

    this.canvas = el('canvas', { style: 'flex:1;width:100%;display:block;cursor:crosshair;' });
    this.root.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d')!;

    this.buildToolbar();
    this.bindCanvas();
    state.subscribe(() => { this.renderHeader(); this.draw(); });
    new ResizeObserver(() => this.draw()).observe(this.root);
    this.renderHeader();
    this.draw();
  }

  private buildToolbar() {
    const t = this.toolbar;
    const mk = (label: string, fn: () => void, title = '') => {
      const b = document.createElement('button');
      b.textContent = label;
      b.title = title;
      b.style.cssText = 'padding:3px 8px;border-radius:4px;border:1px solid #3a4150;background:#242832;color:#e8eaed;cursor:pointer;font-size:11px;';
      b.onclick = fn;
      t.appendChild(b);
    };

    mk('⏮ 0', () => this.state.setCursorTime(0), 'В начало клипа');
    mk('+ key', () => {
      const part = this.state.getSelectedPart();
      if (!part) return;
      this.state.addKeyframeAtCursor(part.slot, this.state.getSelectedProperty());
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
    propSel.style.cssText = 'padding:3px 6px;border-radius:4px;border:1px solid #3a4150;background:#242832;color:#e8eaed;font-size:11px;';
    for (const p of ['rotation', 'position', 'scale'] as const) {
      const o = document.createElement('option');
      o.value = p; o.textContent = p;
      if (p === this.state.getSelectedProperty()) o.selected = true;
      propSel.appendChild(o);
    }
    propSel.onchange = () => this.state.setSelectedProperty(propSel.value as AnimatableProperty);
    t.appendChild(propSel);
  }

  private renderHeader() {
    const clip = this.state.getSelectedClip();
    this.header.textContent = clip
      ? `Timeline — ${clip.name} · ${clip.duration.toFixed(2)}s · ${clip.loop ? 'loop' : 'once'} · ${clip.tracks.length} tracks · t=${this.state.getCursorTime().toFixed(2)}`
      : 'Timeline — no clip selected';
  }

  private toTime(x: number): number {
    const w = this.canvas.clientWidth;
    const usable = w - this.padding * 2;
    const clip = this.state.getSelectedClip();
    if (!clip) return 0;
    return Math.max(0, Math.min(clip.duration, ((x - this.padding) / usable) * clip.duration));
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

  private hitTest(x: number, y: number): { track: IAnimationTrackData; kf: IKeyframe } | null {
    const clip = this.state.getSelectedClip();
    if (!clip) return null;
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    const pxPerSec = (w - this.padding * 2) / clip.duration;
    const rowH = Math.max(18, (h - 16) / Math.max(1, clip.tracks.length));
    for (let ti = 0; ti < clip.tracks.length; ti++) {
      const track = clip.tracks[ti];
      const cy = 16 + ti * rowH + rowH / 2;
      if (Math.abs(y - cy) > 10) continue;
      for (const kf of track.keyframes) {
        const kx = this.padding + kf.time * pxPerSec;
        if (Math.abs(x - kx) < 6) return { track, kf };
      }
    }
    return null;
  }

  private draw() {
    const c = this.canvas;
    const dpr = Math.min(devicePixelRatio, 2);
    const w = c.clientWidth;
    const h = c.clientHeight;
    c.width = w * dpr;
    c.height = h * dpr;
    const ctx = this.ctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const clip = this.state.getSelectedClip();
    if (!clip) return;
    const pad = this.padding;
    const usable = w - pad * 2;
    const pxPerSec = usable / clip.duration;

    // линейка
    ctx.strokeStyle = '#2a2f38';
    ctx.beginPath();
    ctx.moveTo(pad, 0); ctx.lineTo(pad, h);
    ctx.moveTo(w - pad, 0); ctx.lineTo(w - pad, h);
    ctx.stroke();

    const ticks = Math.max(2, Math.floor(clip.duration * 4));
    for (let i = 0; i <= ticks; i++) {
      const t = (i / ticks) * clip.duration;
      const x = pad + t * pxPerSec;
      ctx.strokeStyle = i % 2 === 0 ? '#2a2f38' : '#232730';
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      ctx.fillStyle = '#8b93a1';
      ctx.font = '10px ui-monospace,monospace';
      ctx.fillText(t.toFixed(2), x + 3, 11);
    }

    const sel = this.state.getSelectedKeyframe();
    const rowH = Math.max(18, (h - 16) / Math.max(1, clip.tracks.length));
    clip.tracks.forEach((track, ti) => {
      const y = 16 + ti * rowH + rowH / 2;
      ctx.fillStyle = '#c9ced6'; ctx.font = '11px system-ui';
      ctx.fillText(`${track.target}.${track.property}`, 4, y + 3);
      ctx.strokeStyle = '#3a4150';
      ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(w - pad, y); ctx.stroke();

      track.keyframes.forEach((kf) => {
        const x = pad + kf.time * pxPerSec;
        const isSel = sel?.kf === kf;
        ctx.fillStyle = isSel ? '#ffcc00' : '#e0a800';
        ctx.beginPath();
        ctx.arc(x, y, isSel ? 5 : 4, 0, Math.PI * 2);
        ctx.fill();
        if (isSel) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.lineWidth = 1;
        }
      });
    });

    const cx = pad + this.state.getCursorTime() * pxPerSec;
    ctx.strokeStyle = '#3a6ec7';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, h); ctx.stroke();
    ctx.lineWidth = 1;
  }
}