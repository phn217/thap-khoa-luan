/**
 * Viết HTML bằng chuỗi mẫu: html`<p>${chữ}</p>`.
 * Mọi giá trị chèn vào đều được khử mã, trừ những phần cũng viết bằng `html`.
 */
import { patch } from './patch.js';

class Markup {
  constructor(text) {
    this.text = text;
  }
  toString() {
    return this.text;
  }
}

const escape = (value) => String(value).replace(/[&<>"']/g, (letter) => `&#${letter.charCodeAt(0)};`);

function show(value) {
  if (value === null || value === undefined || value === false) return '';
  if (Array.isArray(value)) return value.map(show).join('');
  return value instanceof Markup ? value.text : escape(value);
}

export const html = (parts, ...values) => new Markup(String.raw({ raw: parts }, ...values.map(show)));

/**
 * Vẽ một vùng. Những lần sau chỉ sửa chỗ khác với lần trước.
 * `fresh` thì vẽ lại từ đầu, bỏ hết những gì đang gõ dở trong vùng đó.
 */
export function fill(node, markup, { fresh = false } = {}) {
  const template = document.createElement('template');
  template.innerHTML = show(markup);
  const next = template.content;
  if (fresh || !node.drawn) node.replaceChildren(next.cloneNode(true));
  else patch(node, node.drawn, next);
  node.drawn = next;
}
