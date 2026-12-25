/**
 * Xếp các khối thành hình tòa tháp: mỗi khối nằm ở đâu, rộng bao nhiêu.
 *
 * Cách làm:
 * 1. Mỗi khối chọn một khối ngay bên dưới làm chỗ tựa chính. Khối phải đỡ nhiều thì được rộng hơn.
 * 2. Đặt mỗi khối gọn trong bề rộng của chỗ tựa chính, nên không bao giờ lơ lửng hay chồng nhau.
 * 3. Nới hai đầu cho nó phủ lên cả những khối đỡ còn lại. Hai khối giành nhau một khoảng thì chia đôi.
 * 4. Khối chỉ đỡ khối ở tầng cao hơn hẳn thì được kéo cao lên cho chạm tới, để giữa tháp không có lỗ hổng.
 */
import { TOP, levelsOf } from './tower.js';

export const STEP = 56; // cao một tầng
const GAP = 5; // khe giữa hai khối cùng tầng
const BASE = 88; // bề rộng một khối nền
const NARROW = 72; // hẹp hơn mức này thì khó đọc tên
const TOUCH = 24; // phải tựa lên khối dưới ít nhất chừng này
const TOP_WIDE = 220;
const LEAST_TOWER = 320;
const SHOULDER = 16; // tầng áp đỉnh thụt vào mỗi bên cho ra dáng tháp

/** Bề rộng ít nhất để một khối còn đủ chỗ cho mọi khối tựa lên nó. */
const roomFor = (weight) => weight * (NARROW + GAP) - GAP;

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

/** Đi từ đỉnh xuống để các khối cùng đỡ một khối nằm cạnh nhau. */
function visitOrder(blocks, byId) {
  const seen = new Set();
  const visit = (id) => {
    if (seen.has(id)) return;
    seen.add(id);
    byId.get(id).needs.forEach(visit);
  };
  if (byId.has(TOP)) visit(TOP);
  blocks.forEach((block) => visit(block.id));
  return [...seen];
}

/** Bước 1: chọn chỗ tựa chính, chia tải cho khối đang đỡ ít nhất. */
function shareLoad(rows, byId, levels) {
  const weight = {};
  const resting = {}; // các khối tựa chính lên một khối
  for (const row of rows.toReversed()) {
    for (const id of row) {
      weight[id] = Math.max(1, (resting[id] ?? []).reduce((sum, child) => sum + weight[child], 0));
    }
    for (const id of row) {
      const load = (support) => (resting[support] ?? []).reduce((sum, child) => sum + weight[child], 0);
      const under = byId.get(id).needs.filter((need) => levels[need] === levels[id] - 1);
      if (under.length === 0) continue;
      const support = under.reduce((best, each) => (load(each) < load(best) ? each : best));
      (resting[support] ??= []).push(id);
    }
  }
  return { weight, resting };
}

/** Bước 2: chia khoảng từ `left` tới `right` cho các khối theo tải của chúng. */
function divide(ids, left, right, weight) {
  const total = ids.reduce((sum, id) => sum + weight[id], 0);
  const each = (right - left - GAP * (ids.length - 1)) / total;
  let at = left;
  return ids.map((id) => {
    const item = { id, left: at, right: at + each * weight[id] };
    at = item.right + GAP;
    return item;
  });
}

/**
 * Bước 3: nới các khối trong một tầng.
 * `spans` là khoảng mỗi khối muốn phủ, `under` là các khối đỡ nằm ngay tầng dưới.
 */
function widen(items, { spans, under, weight }) {
  const room = (id) => roomFor(weight[id]);
  const lefts = items.map((item, i) => Math.min(spans[i].left, Math.max(item.left, item.right - room(item.id))));
  const rights = items.map((item, i) => Math.max(spans[i].right, item.right));

  for (let i = 0; i + 1 < items.length; i++) {
    const next = items[i + 1];
    if (rights[i] + GAP <= lefts[i + 1]) continue;
    // Khối bên trái phải còn đủ rộng và còn chạm một khối đỡ nó.
    const touches = under(items[i].id)
      .map((box) => ({ at: Math.max(box.x, lefts[i]) + TOUCH, end: box.x + box.width }))
      .filter((touch) => touch.at <= touch.end)
      .map((touch) => touch.at);
    const least = Math.min(items[i].right, Math.max(lefts[i] + room(items[i].id), Math.min(...touches, items[i].right)));
    const most = Math.max(next.left, next.right - room(next.id)) - GAP;
    const middle = (rights[i] + lefts[i + 1] - GAP) / 2;
    rights[i] = clamp(middle, least, most);
    lefts[i + 1] = rights[i] + GAP;
  }
  return items.map(({ id }, i) => ({ id, left: lefts[i], right: rights[i] }));
}

const spanOf = (boxes) => ({
  left: Math.min(...boxes.map((box) => box.x)),
  right: Math.max(...boxes.map((box) => box.x + box.width)),
});

/** Đỉnh tháp gọn ở giữa. Nếu ở giữa không có gì đỡ thì bắc ngang cho chạm hai bên. */
function topSpan(below) {
  const all = spanOf(below);
  const middle = (all.left + all.right) / 2;
  const half = Math.min(TOP_WIDE, all.right - all.left) / 2;
  const small = { left: middle - half, right: middle + half };
  const touches = below.some((box) => Math.min(box.x + box.width, small.right) - Math.max(box.x, small.left) >= TOUCH);
  return touches ? small : all;
}

/** Bước 4: kéo cao những khối đang đỡ ở xa, miễn là không đụng khối nào. */
function stretch(blocks, boxes, levels) {
  const all = Object.values(boxes);
  for (const block of blocks) {
    const box = boxes[block.id];
    const above = blocks.filter((other) => other.needs.includes(block.id)).map((other) => levels[other.id]);
    const reach = above.length ? Math.min(...above) : box.level + 1;
    const clash = (level) =>
      all.some((other) =>
        other !== box && other.level <= level && level < other.level + other.rise &&
        other.x < box.x + box.width && box.x < other.x + other.width);
    while (box.level + box.rise < reach && !clash(box.level + box.rise)) box.rise++;
  }
}

/**
 * @returns {{ width: number, rows: number, boxes: Record<string, { x: number, width: number, level: number, rise: number }> }}
 * `level` là tầng của khối tính từ nền, `rise` là số tầng khối chiếm theo chiều cao.
 */
export function layoutTower(blocks) {
  const byId = new Map(blocks.map((block) => [block.id, block]));
  const levels = levelsOf(blocks);
  const rows = [];
  for (const id of visitOrder(blocks, byId)) (rows[levels[id]] ??= []).push(id);

  const { weight, resting } = shareLoad(rows, byId, levels);
  const load = rows[0].reduce((sum, id) => sum + weight[id], 0);
  const width = Math.max(LEAST_TOWER, load * (BASE + GAP) - GAP, rows.length * STEP); // tháp cao thì chân cũng phải rộng
  const boxes = {};
  const put = (items, level) => {
    for (const { id, left, right } of items) boxes[id] = { x: left, width: right - left, level, rise: 1 };
  };

  const alone = rows.length === 1 && rows[0].length === 1;
  put(alone ? [{ id: rows[0][0], left: (width - TOP_WIDE) / 2, right: (width + TOP_WIDE) / 2 }] : divide(rows[0], 0, width, weight), 0);

  rows.slice(1).forEach((row, i) => {
    const level = i + 1;
    const supportsOf = (id) => byId.get(id).needs.map((need) => boxes[need]);
    const under = (id) => supportsOf(id).filter((box) => box.level === level - 1);
    if (level === rows.length - 1 && row.length === 1) {
      put([{ id: row[0], ...topSpan(under(row[0])) }], level);
      return;
    }
    const items = rows[level - 1]
      .toSorted((a, b) => boxes[a].x - boxes[b].x)
      .flatMap((support) => divide(resting[support] ?? [], boxes[support].x, boxes[support].x + boxes[support].width, weight));
    const inset = level > 1 && level === rows.length - 2 && row.length * BASE + 2 * SHOULDER <= width ? SHOULDER : 0;
    const spans = items.map(({ id }) => {
      const span = spanOf(supportsOf(id));
      return { left: Math.max(span.left, inset), right: Math.min(span.right, width - inset) };
    });
    put(widen(items, { spans, under, weight }), level);
  });

  stretch(blocks, boxes, levels);
  return { width, rows: rows.length, boxes };
}
