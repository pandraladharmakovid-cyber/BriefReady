/**
 * DOM helpers. Security (F38): pasted client text is ALWAYS treated as plain
 * text — anything inserted as HTML goes through escapeHtml() first.
 */

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function el(id) {
  return document.getElementById(id);
}

export function clear(node) {
  while (node && node.firstChild) node.removeChild(node.firstChild);
}

export function span(cls, text) {
  const s = document.createElement('span');
  if (cls) s.className = cls;
  s.textContent = text ?? '';
  return s;
}

export function btn(label, cls, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = cls || 'btn';
  b.textContent = label;
  if (onClick) b.addEventListener('click', onClick);
  return b;
}

export function h(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}

/** Status badge with TEXT + symbol (never colour alone — F39). */
export function statusBadge(status) {
  const map = {
    confirmed: { cls: 'badge badge--confirmed', text: '✓ Confirmed' },
    unclear: { cls: 'badge badge--unclear', text: '? Unclear' },
    missing: { cls: 'badge badge--missing', text: '✗ Missing' },
  };
  const conf = map[status] || map.missing;
  return span(conf.cls, conf.text);
}
