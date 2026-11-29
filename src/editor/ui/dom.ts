// src/editor/ui/dom.ts
export function el<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    props: Partial<HTMLElementTagNameMap[K]> & { style?: string; className?: string } = {},
    children: (Node | string)[] = [],
): HTMLElementTagNameMap[K] {
    const node = document.createElement(tag);
    if (props.style) node.setAttribute('style', props.style);
    if (props.className) node.className = props.className;
    for (const [k, v] of Object.entries(props)) {
        if (k === 'style' || k === 'className') continue;
        (node as any)[k] = v;
    }
    for (const c of children) node.append(c);
    return node;
}

export function button(label: string, onClick: () => void, style = ''): HTMLButtonElement {
    const b = el('button', {
        textContent: label,
        style: `
        padding:6px 10px;border-radius:6px;border:1px solid #3a4150;
        background:#242832;color:#e8eaed;cursor:pointer;${style}
      `,
    });
    b.addEventListener('click', onClick);
    return b;
}

export function cloneDeep<T>(v: T): T {
    return JSON.parse(JSON.stringify(v));
}