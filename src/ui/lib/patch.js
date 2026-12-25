/**
 * Sửa trang đang hiện từ bản vẽ cũ sang bản vẽ mới, chỉ chạm vào chỗ khác nhau.
 * Nhờ vậy chữ đang gõ, con trỏ, mục đang mở và thanh đang kéo đều còn nguyên.
 */

/** Hai thẻ cùng dấu hiệu này thì coi là một, đem sửa chứ không thay. */
const signOf = (node) =>
  node.nodeType === Node.ELEMENT_NODE ? [node.nodeName, node.id, node.dataset.key, node.dataset.submit].join('|') : node.nodeName;

/** Ghép thẻ mới với thẻ cũ sao cho giữ lại được nhiều nhất mà không đảo thứ tự. */
function pair(before, after) {
  const [olds, news] = [before.map(signOf), after.map(signOf)];
  const kept = Array.from({ length: olds.length + 1 }, () => new Array(news.length + 1).fill(0));
  for (let i = olds.length - 1; i >= 0; i--) {
    for (let j = news.length - 1; j >= 0; j--) {
      kept[i][j] = olds[i] === news[j] ? kept[i + 1][j + 1] + 1 : Math.max(kept[i + 1][j], kept[i][j + 1]);
    }
  }
  const pairs = new Map(); // vị trí mới → vị trí cũ
  for (let i = 0, j = 0; i < olds.length && j < news.length; ) {
    if (olds[i] === news[j]) pairs.set(j++, i++);
    else if (kept[i + 1][j] >= kept[i][j + 1]) i++;
    else j++;
  }
  return pairs;
}

/** Ô nhập mà người dùng đã chạm vào thì đổi thuộc tính chưa đủ, phải đổi cả giá trị đang hiện. */
function setAttribute(live, name, value) {
  if (value === null) live.removeAttribute(name);
  else live.setAttribute(name, value);
  if (name === 'value') live.value = value ?? '';
  if (name === 'checked' || name === 'selected') live[name] = value !== null;
}

function patchAttributes(live, before, after) {
  const names = new Set([...before.attributes, ...after.attributes].map((attribute) => attribute.name));
  for (const name of names) {
    const value = after.getAttribute(name);
    if (value !== before.getAttribute(name)) setAttribute(live, name, value);
  }
}

/**
 * @param live phần đang hiện trên trang
 * @param before bản vẽ đã tạo ra nó
 * @param after bản vẽ mới
 */
export function patch(live, before, after) {
  if (before.isEqualNode(after)) return;
  if (after.nodeType === Node.TEXT_NODE) {
    live.data = after.data;
    return;
  }
  if (after.nodeType === Node.ELEMENT_NODE) patchAttributes(live, before, after);

  const [shown, olds, news] = [live, before, after].map((node) => [...node.childNodes]);
  // Tiện ích dịch trang hay sửa chính tả có thể đã chèn thẻ lạ vào, khi đó vẽ lại cả phần này.
  if (shown.length !== olds.length) {
    live.replaceChildren(...news.map((node) => node.cloneNode(true)));
  } else {
    const pairs = pair(olds, news);
    const used = new Set(pairs.values());
    shown.forEach((node, i) => used.has(i) || node.remove());
    let last = null;
    news.forEach((next, j) => {
      const i = pairs.get(j);
      const node = i === undefined ? next.cloneNode(true) : shown[i];
      if (i === undefined) live.insertBefore(node, last ? last.nextSibling : live.firstChild);
      else patch(node, olds[i], next);
      last = node;
    });
  }
  if (after.nodeName === 'TEXTAREA' && after.value !== before.value) live.value = after.value;
}
