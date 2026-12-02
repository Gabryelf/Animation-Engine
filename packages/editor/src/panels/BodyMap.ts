// packages/editor/src/panels/BodyMap.ts
import { BodySlot, EQUIPMENT_SLOTS, type CharacterLayer, layerOfSlot } from '@anim/engine';
import { EditorState } from '../state/EditorState';
import { el } from '../ui/dom';

interface SlotIcon {
  icon: string;
  label: string;
}

const SLOT_ICONS: Record<string, SlotIcon> = {
  [BodySlot.HEAD]:            { icon: 'fa-solid fa-head-side-virus', label: 'Голова' },
  [BodySlot.NECK]:            { icon: 'fa-solid fa-user',             label: 'Шея' },
  [BodySlot.TORSO]:           { icon: 'fa-solid fa-shirt',            label: 'Торс' },
  [BodySlot.HIPS]:            { icon: 'fa-solid fa-person',           label: 'Таз' },
  [BodySlot.LEFT_UPPER_ARM]:  { icon: 'fa-solid fa-hand-back-fist',   label: 'Левое плечо' },
  [BodySlot.LEFT_FOREARM]:    { icon: 'fa-solid fa-hand',             label: 'Левое предплечье' },
  [BodySlot.LEFT_HAND]:       { icon: 'fa-solid fa-hand-fist',        label: 'Левая кисть' },
  [BodySlot.RIGHT_UPPER_ARM]: { icon: 'fa-solid fa-hand-back-fist',   label: 'Правое плечо' },
  [BodySlot.RIGHT_FOREARM]:   { icon: 'fa-solid fa-hand',             label: 'Правое предплечье' },
  [BodySlot.RIGHT_HAND]:      { icon: 'fa-solid fa-hand-fist',        label: 'Правая кисть' },
  [BodySlot.LEFT_THIGH]:      { icon: 'fa-solid fa-child-reaching',   label: 'Левое бедро' },
  [BodySlot.LEFT_SHIN]:       { icon: 'fa-solid fa-person-walking',   label: 'Левая голень' },
  [BodySlot.LEFT_FOOT]:       { icon: 'fa-solid fa-shoe-prints',      label: 'Левая стопа' },
  [BodySlot.RIGHT_THIGH]:     { icon: 'fa-solid fa-child-reaching',   label: 'Правое бедро' },
  [BodySlot.RIGHT_SHIN]:      { icon: 'fa-solid fa-person-walking',   label: 'Правая голень' },
  [BodySlot.RIGHT_FOOT]:      { icon: 'fa-solid fa-shoe-prints',      label: 'Правая стопа' },
  [BodySlot.WEAPON]:          { icon: 'fa-solid fa-gavel',            label: 'Оружие' },
  [BodySlot.HELMET]:          { icon: 'fa-solid fa-hat-cowboy',       label: 'Шлем' },
  [BodySlot.ARMOR]:           { icon: 'fa-solid fa-shield-halved',    label: 'Броня' },
  [BodySlot.ACCESSORY]:       { icon: 'fa-solid fa-ring',             label: 'Аксессуар' },
  [BodySlot.EFFECT]:          { icon: 'fa-solid fa-wand-magic-sparkles', label: 'Эффект' },
};

type Cell = { slot: BodySlot; row: number; col: number };
/** Раскладка карты тела. col 1..5 — от левой руки к правой. */
const BODY_LAYOUT: Cell[] = [
  { slot: BodySlot.HEAD, row: 0, col: 3 },
  { slot: BodySlot.NECK, row: 1, col: 3 },
  { slot: BodySlot.LEFT_UPPER_ARM, row: 2, col: 1 },
  { slot: BodySlot.TORSO, row: 2, col: 3 },
  { slot: BodySlot.RIGHT_UPPER_ARM, row: 2, col: 5 },
  { slot: BodySlot.LEFT_FOREARM, row: 3, col: 1 },
  { slot: BodySlot.RIGHT_FOREARM, row: 3, col: 5 },
  { slot: BodySlot.LEFT_HAND, row: 4, col: 1 },
  { slot: BodySlot.RIGHT_HAND, row: 4, col: 5 },
  { slot: BodySlot.HIPS, row: 4, col: 3 },
  { slot: BodySlot.LEFT_THIGH, row: 5, col: 2 },
  { slot: BodySlot.RIGHT_THIGH, row: 5, col: 4 },
  { slot: BodySlot.LEFT_SHIN, row: 6, col: 2 },
  { slot: BodySlot.RIGHT_SHIN, row: 6, col: 4 },
  { slot: BodySlot.LEFT_FOOT, row: 7, col: 2 },
  { slot: BodySlot.RIGHT_FOOT, row: 7, col: 4 },
];

export class BodyMap {
  readonly root: HTMLElement;
  private grid: HTMLElement;
  private equipmentHost: HTMLElement;
  private deleteBar: HTMLElement;
  private selectedLayer: CharacterLayer = 'base';

  constructor(private readonly state: EditorState) {
    this.root = el('div', {
      style: 'display:flex;flex-direction:column;gap:6px;padding:8px;',
    });
    // Переключатель слоя
    const layerTabs = el('div', { style: 'display:flex;gap:4px;' });
    for (const layer of ['base', 'equipment'] as CharacterLayer[]) {
      const b = el('button', {
        textContent: layer === 'base' ? 'Тело' : 'Экипировка',
        style: `flex:1;padding:6px 8px;border-radius:6px;border:1px solid #2a2f38;background:#1a1d24;color:#e8eaed;cursor:pointer;font:11px system-ui;`,
      });
      b.dataset.layer = layer;
      b.addEventListener('click', () => this.setLayer(layer));
      layerTabs.appendChild(b);
    }
    this.root.appendChild(layerTabs);

    this.grid = el('div', {
      style: `
        display:grid;
        grid-template-columns: repeat(5, 1fr);
        grid-template-rows: repeat(8, 28px);
        gap: 4px;
        padding: 6px;
        background: #14171d;
        border-radius: 8px;
      `,
    });
    this.root.appendChild(this.grid);

    this.equipmentHost = el('div', { style: 'display:none;flex-direction:column;gap:4px;' });
    this.root.appendChild(this.equipmentHost);

    // Строка удаления выбранной части
    this.deleteBar = el('div', { style: 'display:none;gap:6px;align-items:center;' });
    this.root.appendChild(this.deleteBar);

    state.subscribe((kind) => { if (kind === 'structure') this.render(); });
    this.render();
  }

  private setLayer(layer: CharacterLayer) {
    this.selectedLayer = layer;
    this.state.setActiveLayer(layer);
  }

  private render() {
    this.root.querySelectorAll<HTMLButtonElement>('button[data-layer]').forEach((b) => {
      const active = b.dataset.layer === this.selectedLayer;
      b.style.background = active ? '#2a3a5a' : '#1a1d24';
      b.style.borderColor = active ? '#3a6ec7' : '#2a2f38';
    });
    if (this.selectedLayer === 'base') {
      this.grid.style.display = 'grid';
      this.equipmentHost.style.display = 'none';
      this.renderBase();
    } else {
      this.grid.style.display = 'none';
      this.equipmentHost.style.display = 'flex';
      this.renderEquipment();
    }
    this.renderDeleteBar();
  }

  private renderBase() {
    this.grid.innerHTML = '';
    const selected = this.state.getSelectedSlot();
    const partsBySlot = new Map(this.state.getConfig().bodyParts.map((p) => [p.slot, p]));
    for (const cell of BODY_LAYOUT) {
      const part = partsBySlot.get(cell.slot);
      if (!part) continue;
      const isSel = cell.slot === selected;
      const meta = SLOT_ICONS[cell.slot];
      const btn = el('button', {
        innerHTML: `<i class="${meta?.icon ?? 'fa-solid fa-circle'}"></i>`,
        title: meta?.label ?? cell.slot,
        style: `
          grid-row: ${cell.row + 1};
          grid-column: ${cell.col};
          padding: 0;
          border-radius: 6px;
          border: 1px solid ${isSel ? '#3a6ec7' : '#2a2f38'};
          background: ${isSel ? '#2a3a5a' : '#242832'};
          color: #e8eaed;
          cursor: pointer;
          font-size: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
        `,
      });
      btn.addEventListener('click', () => this.state.selectSlot(cell.slot));
      this.grid.appendChild(btn);
    }
  }

  private renderEquipment() {
    this.equipmentHost.innerHTML = '';
    const partsBySlot = new Map(this.state.getConfig().bodyParts.map((p) => [p.slot, p]));
    const selected = this.state.getSelectedSlot();
    for (const slot of EQUIPMENT_SLOTS) {
      const part = partsBySlot.get(slot);
      const meta = SLOT_ICONS[slot];
      const isSel = slot === selected;
      const row = el('div', {
        style: `
          display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:6px;
          cursor:pointer;font:12px system-ui;border:1px solid ${isSel ? '#3a6ec7' : '#2a2f38'};
          background: ${isSel ? '#2a3a5a' : part ? '#242832' : '#181b21'};
          color: ${part ? '#e8eaed' : '#6f7682'};
        `,
      }, [
        el('i', { className: meta?.icon ?? 'fa-solid fa-circle', style: 'width:16px;text-align:center;' } as any),
        el('span', { textContent: meta?.label ?? slot }),
        el('span', {
          textContent: part ? '' : '(не задано)',
          style: 'margin-left:auto;font-size:11px;opacity:.6;',
        }),
      ]);
      row.title = meta?.label ?? slot;
      row.addEventListener('click', () => {
        if (part) this.state.selectSlot(slot);
        else this.state.addEquipmentPart(slot);
      });

      // Кнопка удаления прямо в строке экипировки
      if (part) {
        const del = el('button', {
          innerHTML: '<i class="fa-solid fa-trash"></i>',
          title: `Удалить ${meta?.label ?? slot}`,
          style: 'background:transparent;border:none;color:#c98a7a;cursor:pointer;font-size:12px;flex-shrink:0;',
        });
        del.addEventListener('click', (e) => {
          e.stopPropagation();
          this.confirmRemove(slot, meta?.label ?? slot);
        });
        row.appendChild(del);
      }
      this.equipmentHost.appendChild(row);
    }
  }

  private renderDeleteBar() {
    this.deleteBar.innerHTML = '';
    const slot = this.state.getSelectedSlot();
    const part = slot ? this.state.getConfig().bodyParts.find((p) => p.slot === slot) : null;
    if (!slot || !part) {
      this.deleteBar.style.display = 'none';
      return;
    }
    this.deleteBar.style.display = 'flex';
    const label = SLOT_ICONS[slot]?.label ?? slot;
    const isEquipment = layerOfSlot(slot) === 'equipment';
    const btn = el('button', {
      innerHTML: `<i class="fa-solid fa-trash"></i> Удалить «${label}»`,
      title: isEquipment
        ? 'Удалить этот элемент экипировки'
        : 'Удалить часть (потом можно вернуть кнопкой «Дополнить скелет»)',
      style: `
        flex:1;padding:5px 8px;border-radius:6px;cursor:pointer;font:11px system-ui;
        border:1px solid #5a3a3a;background:#3a2428;color:#e8a9a0;
        display:flex;align-items:center;justify-content:center;gap:6px;
      `,
    });
    btn.addEventListener('click', () => this.confirmRemove(slot, label, !isEquipment));
    this.deleteBar.appendChild(btn);
  }

  private confirmRemove(slot: BodySlot, label: string, isBase = false) {
    const msg = isBase
      ? `Удалить часть «${label}»? Анимации для неё будут очищены. Вернуть можно кнопкой «Дополнить скелет».`
      : `Удалить «${label}»? Анимации для неё будут очищены.`;
    if (!confirm(msg)) return;
    this.state.removePart(slot);
  }
}
