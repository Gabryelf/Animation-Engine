// src/editor/panels/TimelinePanel.ts
import { EditorState } from '@/editor/state/EditorState';
import { el } from '@/editor/ui/dom';

export class TimelinePanel {
  readonly root: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private header: HTMLElement;

  constructor(private readonly state: EditorState) {
    this.root = el('div', {
      style: `
        height:180px;background:#1a1d24;border-top:1px solid #2a2f38;
        display:flex;flex-direction:column;
      `,
    });

    this.header = el('div', {
      style: 'padding:6px 12px;font:600 12px system-ui;color:#9aa3b2;border-bottom:1px solid #2a2f38;',
    });
    this.root.appendChild(this.header);

    this.canvas = el('canvas', { style: 'flex:1;width:100%;display:block;' });
    this.root.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d')!;

    state.subscribe(() => {
      const clip = state.getSelectedClip();
      this.header.textContent = clip
        ? `Timeline — ${clip.name} (${clip.duration}s, ${clip.loop ? 'loop' : 'once'}, ${clip.tracks.length} tracks)`
        : 'Timeline — no clip selected';
      this.draw();
    });

    const ro = new ResizeObserver(() => this.draw());
    ro.observe(this.root);
    this.draw();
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

    // clip — это IAnimationClipData (данные из state), не AnimationClip.
    const clip = this.state.getSelectedClip();
    if (!clip) return;

    const padding = 40;
    const usableW = w - padding * 2;
    const pxPerSec = usableW / clip.duration;

    // --- Линейка ---
    ctx.strokeStyle = '#2a2f38';
    ctx.fillStyle = '#8b93a1';
    ctx.font = '10px ui-monospace,monospace';
    ctx.beginPath();
    ctx.moveTo(padding, 0);
    ctx.lineTo(padding, h);
    ctx.moveTo(w - padding, 0);
    ctx.lineTo(w - padding, h);
    ctx.stroke();

    const ticks = Math.max(2, Math.floor(clip.duration * 4));
    for (let i = 0; i <= ticks; i++) {
      const t = (i / ticks) * clip.duration;
      const x = padding + t * pxPerSec;
      ctx.strokeStyle = i % 2 === 0 ? '#2a2f38' : '#232730';
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
      ctx.fillText(t.toFixed(2), x + 3, 11);
    }

    // --- Дорожки ---
    const rowH = Math.max(18, (h - 16) / Math.max(1, clip.tracks.length));

    clip.tracks.forEach((track, ti) => {
      const y = 16 + ti * rowH + rowH / 2;

      // подпись дорожки
      ctx.fillStyle = '#c9ced6';
      ctx.font = '11px system-ui';
      ctx.fillText(`${track.target}.${track.property}`, 4, y + 3);

      // линия дорожки
      ctx.strokeStyle = '#3a4150';
      ctx.beginPath();
      ctx.moveTo(padding, y);
      ctx.lineTo(w - padding, y);
      ctx.stroke();

      // ключи — track это IAnimationTrackData, поле keyframes публичное
      for (const kf of track.keyframes) {
        const x = padding + kf.time * pxPerSec;
        ctx.fillStyle = '#ffcc00';
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // --- Курсор ---
    const cursorX = padding + this.state.getCursorTime() * pxPerSec;
    ctx.strokeStyle = '#3a6ec7';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cursorX, 0);
    ctx.lineTo(cursorX, h);
    ctx.stroke();
    ctx.lineWidth = 1;
  }
}