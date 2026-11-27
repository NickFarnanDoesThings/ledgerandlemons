// Tiny DOM + effects helpers.
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'style') el.style.cssText = v;
    else if (k === 'drag') makeDraggable(el, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c.nodeType ? c : String(c));
  return el;
}
// Pointer-based drag and drop (mouse + touch). Usage: h('div', { drag: { to: '.zone', drop: (zoneEl) => ... } })
// A ghost copy follows the pointer; zones under it get the `over` class.
function makeDraggable(el, { to, drop }) {
  el.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('button')) return;
    const sx = e.clientX, sy = e.clientY;
    let ghost = null, over = null;
    const move = (ev) => {
      if (!ghost) {
        if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 5) return; // small moves stay clicks
        const r = el.getBoundingClientRect();
        ghost = el.cloneNode(true);
        ghost.classList.add('drag-ghost');
        ghost.style.width = `${r.width}px`;
        document.body.append(ghost);
        el.classList.add('dragging');
      }
      ghost.style.left = `${ev.clientX}px`;
      ghost.style.top = `${ev.clientY}px`;
      const zone = document.elementFromPoint(ev.clientX, ev.clientY)?.closest(to) || null;
      if (zone !== over) { over?.classList.remove('over'); zone?.classList.add('over'); over = zone; }
    };
    const up = () => {
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      if (!ghost) return;
      ghost.remove();
      el.classList.remove('dragging');
      over?.classList.remove('over');
      if (over) drop(over);
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
  });
}
export const $ = (sel) => document.querySelector(sel);
export const mount = (el, ...kids) => { el.replaceChildren(...kids.flat(Infinity).filter(Boolean)); return el; };

export function toast(msg, kind = '') {
  const t = h('div', { class: `toast ${kind}` }, msg);
  $('#toasts').append(t);
  setTimeout(() => t.classList.add('out'), 2600);
  setTimeout(() => t.remove(), 3100);
}

export function floatText(anchor, text, kind = 'good') {
  if (!anchor) return;
  const r = anchor.getBoundingClientRect();
  const f = h('div', { class: `floater ${kind}`, style: `left:${r.left + r.width / 2}px;top:${r.top}px` }, text);
  document.body.append(f);
  setTimeout(() => f.remove(), 1200);
}

export function modal(content, { onClose } = {}) {
  const root = $('#modal');
  const close = () => { root.classList.remove('open'); root.replaceChildren(); onClose?.(); };
  mount(root, h('div', { class: 'modal-card' }, typeof content === 'function' ? content(close) : content));
  root.classList.add('open');
  return close;
}

let confettiFn;
export async function confetti(opts = {}) {
  try {
    confettiFn ||= (await import('https://cdn.jsdelivr.net/npm/canvas-confetti@1.9.3/dist/confetti.module.mjs')).default;
    confettiFn({ particleCount: 120, spread: 80, origin: { y: 0.6 }, ...opts });
  } catch { /* offline: no confetti, no problem */ }
}
