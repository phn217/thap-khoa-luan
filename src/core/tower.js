/**
 * Quan hệ giữa các khối: khối nào đứng trên khối nào, rút một khối thì khối nào sập.
 * Mỗi khối có `needs` là danh sách id các khối nó đứng lên.
 */

/** Id của khối trên đỉnh, chính là quyển khóa luận. Khối này luôn có và không xóa được. */
export const TOP = 'thesis';

/** Danh sách khối, trong đó đỉnh tháp tự đứng lên mọi khối chưa đỡ khối nào khác. */
export function towerOf(thesis) {
  const others = thesis.blocks.filter((block) => block.id !== TOP);
  const used = new Set(others.flatMap((block) => block.needs));
  const loose = others.filter((block) => !used.has(block.id)).map((block) => block.id);
  return thesis.blocks.map((block) => (block.id === TOP ? { ...block, needs: loose } : block));
}

/** Các khối sập theo khi rút khối `id`, xếp theo thứ tự trong danh sách. */
export function fallenWith(blocks, id) {
  const down = new Set([id]);
  for (let grew = true; grew; ) {
    grew = false;
    for (const block of blocks) {
      if (!down.has(block.id) && block.needs.some((need) => down.has(need))) {
        down.add(block.id);
        grew = true;
      }
    }
  }
  down.delete(id);
  return blocks.filter((block) => down.has(block.id)).map((block) => block.id);
}

/** Có hai khối nào đỡ vòng lẫn nhau không. */
export function hasLoop(blocks) {
  const byId = new Map(blocks.map((block) => [block.id, block]));
  const state = new Map(); // 1: đang xét, 2: đã xong
  const visit = (id) => {
    if (state.get(id) === 2) return false;
    if (state.get(id) === 1) return true;
    state.set(id, 1);
    const loop = (byId.get(id)?.needs ?? []).some(visit);
    state.set(id, 2);
    return loop;
  };
  return blocks.some((block) => visit(block.id));
}

/** Tầng của từng khối: khối nền ở tầng 0, khối khác cao hơn khối cao nhất nó đứng lên một tầng. */
export function levelsOf(blocks) {
  const byId = new Map(blocks.map((block) => [block.id, block]));
  const levels = {};
  const visit = (id) =>
    (levels[id] ??= byId.get(id).needs.reduce((high, need) => Math.max(high, visit(need) + 1), 0));
  blocks.forEach((block) => visit(block.id));
  return levels;
}
