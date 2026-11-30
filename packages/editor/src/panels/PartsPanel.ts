// packages/editor/src/panels/PartsPanel.ts
import GUI from 'lil-gui';
import { EditorState } from '../state/EditorState';
import { BodySlot } from '@anim/engine';
import { el } from '../ui/dom';

export class PartsPanel {
  readonly root: HTMLElement;
  private listHost: HTMLElement;
  private inspectorHost: HTMLElement;
  private gui: GUI | null = null;

  constructor(private readonly state: EditorState) {
    this.root = el('div', {
      style: 'width:280px;display:flex;flex-direction:column;background:#1e2229;border-right:1px solid #2a2f38;overflow:hidden;',
    });
    this.root.appendChild(el('div', {
      textContent: 'Parts',
      style: 'padding:10px 12px;font:600 13px system-ui;color:#e8eaed;border-bottom:1px solid #2a2f38;',
    }));
    this.listHost = el('div', { style: 'padding:8px;display:flex;flex-direction:column;gap:4px;border-bottom:1px solid #2a2f38;' });
    this.root.appendChild(this.listHost);
    this.inspectorHost = el('div', { style: 'flex:1;overflow:auto;padding:10px;' });
    this.root.appendChild(this.inspectorHost);

    state.subscribe((kind) => {
      if (kind === 'structure') this.renderAll();
    });
    this.renderAll();
  }

  private renderAll() {
    this.renderList();
    this.renderInspector();
  }

  private renderList() {
    this.listHost.innerHTML = '';
    const selected = this.state.getSelectedSlot();
    for (const part of this.state.getConfig().bodyParts) {
      const isSel = part.slot === selected;
      const meshLabel = part.mesh.kind === 'primitive' ? part.mesh.type : `model: ${part.mesh.path}`;
      const item = el('div', {
        textContent: `${part.slot} · ${meshLabel}`,
        style: `
          padding:6px 8px;border-radius:6px;cursor:pointer;font:12px system-ui;
          color:${isSel ? '#fff' : '#c9ced6'};
          background:${isSel ? '#3a6ec7' : '#242832'};
        `,
      });
      item.addEventListener('click', () => this.state.selectSlot(part.slot));
      this.listHost.appendChild(item);
    }
  }

  private renderInspector() {
    if (this.gui) { this.gui.destroy(); this.gui = null; }
    this.inspectorHost.innerHTML = '';
    const part = this.state.getSelectedPart();
    if (!part) return;

    this.inspectorHost.appendChild(el('div', {
      textContent: `Inspector: ${part.slot}`,
      style: 'font:600 12px system-ui;color:#9aa3b2;margin-bottom:6px;',
    }));
    const host = el('div');
    this.inspectorHost.appendChild(host);
    this.gui = new GUI({ container: host, width: 260 });

    // --- Transform ---
    const tf = this.gui.addFolder('Transform');
    for (const kind of ['position', 'rotation', 'scale'] as const) {
      const isLocal = !!part.parent && kind === 'position';
      const isInherited = kind === 'scale' && this.state.getConfig().bodyParts.some(
        (p) => p.parent === part.slot,
      );
      const label = `${kind}${isLocal ? ' (local)' : ''}${isInherited ? ' !' : ''}`;
      const sub = tf.addFolder(label);
      for (const axis of ['x', 'y', 'z'] as const) {
        sub.add(part[kind], axis, -5, 5, 0.01).onChange((v: number) => {
          this.state.patchPart(part.slot, (p) => {
            (p[kind] as any)[axis] = v;
          });
        });
      }
      if (kind !== 'position') sub.close();
      if (kind === 'scale' && isInherited) {
        sub.domElement.title = 'Изменение scale влияет на дочерние части. Меняйте mesh.params, чтобы изменить только эту часть.';
      }
    }

    // --- Hierarchy ---
    const hf = this.gui.addFolder('Hierarchy');
    const allSlots = this.state.getConfig().bodyParts
      .map((p) => p.slot)
      .filter((s) => s !== part.slot);
    const hierarchyProxy = { parent: (part.parent ?? null) as BodySlot | null };
    hf.add(hierarchyProxy, 'parent', [null, ...allSlots] as any).onChange((v: BodySlot | null) => {
      this.state.patchPart(part.slot, (p) => {
        if (v == null) delete p.parent;
        else p.parent = v;
      });
      // структурное изменение — перерисовываемся (и это же эмитит structure)
      this.state.selectSlot(part.slot);
    });
    hf.close();

    // --- Mesh (примитив или модель) ---
    const mf = this.gui.addFolder('Mesh');
    const mesh = part.mesh;
    if (mesh.kind === 'primitive') {
      const geoProxy = { type: mesh.type };
      mf.add(geoProxy, 'type', ['box', 'sphere', 'cylinder']).onChange((v: any) => {
        this.state.patchPart(part.slot, (p) => {
          if (p.mesh.kind === 'primitive') p.mesh = { kind: 'primitive', type: v, params: defaultParamsFor(v) };
        });
        this.renderInspector(); // params изменились — пересобрать GUI
      });
      const paramsProxy: Record<string, number> = { ...mesh.params };
      for (const k of Object.keys(paramsProxy)) {
        mf.add(paramsProxy, k, 0.05, 3, 0.01).onChange((nv: number) => {
          this.state.patchPart(part.slot, (p) => {
            if (p.mesh.kind === 'primitive') p.mesh.params[k] = nv;
          });
        });
      }
    } else {
      const modelProxy = { path: mesh.path, nodeName: mesh.nodeName ?? '' };
      mf.add(modelProxy, 'path').onChange((v: string) => {
        this.state.patchPart(part.slot, (p) => {
          if (p.mesh.kind === 'model') p.mesh.path = v;
        });
      });
      mf.add(modelProxy, 'nodeName').onChange((v: string) => {
        this.state.patchPart(part.slot, (p) => {
          if (p.mesh.kind === 'model') p.mesh.nodeName = v || undefined;
        });
      });
    }
    mf.close();

    // --- Material ---
    const mat = this.gui.addFolder('Material');
    const matProxy = {
      color: part.material.color,
      metalness: part.material.metalness ?? 0,
      roughness: part.material.roughness ?? 0.5,
    };
    mat.addColor(matProxy, 'color').onChange((v: string) => {
      this.state.patchPart(part.slot, (p) => { p.material.color = v; });
    });
    mat.add(matProxy, 'metalness', 0, 1, 0.01).onChange((v: number) => {
      this.state.patchPart(part.slot, (p) => { p.material.metalness = v; });
    });
    mat.add(matProxy, 'roughness', 0, 1, 0.01).onChange((v: number) => {
      this.state.patchPart(part.slot, (p) => { p.material.roughness = v; });
    });
    mat.close();
  }
}

function defaultParamsFor(type: string): Record<string, number> {
  switch (type) {
    case 'box': return { width: 0.5, height: 0.5, depth: 0.5 };
    case 'sphere': return { radius: 0.3 };
    case 'cylinder': return { radiusTop: 0.2, radiusBottom: 0.2, height: 0.8 };
    default: return {};
  }
}
