/**
 * Dọn danh sách khối và câu hỏi từ bên ngoài (AI viết, hoặc bạn dán vào) trước khi dùng.
 * Bên ngoài có thể viết thiếu, viết thừa hoặc nối vòng, nên ở đây chỉ giữ phần dùng được.
 */
import { KINDS } from '../content/kinds.js';
import { line } from './check.js';
import { newId } from './create.js';
import { UserError } from './errors.js';
import { hasLoop } from './tower.js';

const MOST_BLOCKS = 24;
const between = (value, low, high, fallback) => {
  const number = Math.round(Number(value));
  return Number.isFinite(number) ? Math.min(high, Math.max(low, number)) : fallback;
};
const lines = (list, count, most) => (Array.isArray(list) ? list : []).map((each) => line(each, most)).filter(Boolean).slice(0, count);

/** Lấy phần JSON trong câu trả lời, kể cả khi AI viết thêm chữ hoặc bọc trong dấu ```. */
export function readJson(text) {
  const start = text.search(/[[{]/);
  const end = Math.max(text.lastIndexOf('}'), text.lastIndexOf(']'));
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    throw new UserError('Câu trả lời của AI thiếu hoặc sai dạng nên app không đọc được. Bạn thử lại nhé. Nếu dán tay thì chép từ dấu { đầu tiên tới dấu } cuối cùng.');
  }
}

/** @returns danh sách khối với id mới, chưa có đỉnh tháp */
export function cleanTower(raw) {
  const list = (Array.isArray(raw) ? raw : raw?.blocks) ?? [];
  const items = (Array.isArray(list) ? list : []).filter((item) => line(item?.id) && line(item?.name)).slice(0, MOST_BLOCKS);
  if (items.length < 3) throw new UserError('Chưa tách được khối nào từ tài liệu này. Tài liệu cần nói rõ dữ liệu, cách làm và kết quả mong đợi.');

  const ids = new Map(items.map((item) => [line(item.id), newId()]));
  const blocks = items.map((item) => ({
    id: ids.get(line(item.id)),
    name: line(item.name, 60),
    kind: Object.hasOwn(KINDS, item.kind) && item.kind !== 'thesis' ? item.kind : 'method',
    why: line(item.why, 200),
    needs: [],
    tasks: lines(item.tasks, 6, 160),
    sessions: between(item.sessions, 1, 40, 3),
  }));

  // Nối từng cặp một, bỏ mối nối nào làm hai khối đỡ vòng lẫn nhau.
  items.forEach((item, i) => {
    for (const need of Array.isArray(item.needs) ? item.needs : []) {
      const id = ids.get(line(need));
      if (!id || id === blocks[i].id || blocks[i].needs.includes(id)) continue;
      blocks[i].needs.push(id);
      if (hasLoop(blocks)) blocks[i].needs.pop();
    }
  });
  return blocks;
}

/** @param blockIds id các khối đang có, câu hỏi về khối lạ thì bỏ */
export function cleanQuestions(raw, blockIds) {
  const known = new Set(blockIds);
  const list = Array.isArray(raw) ? raw : raw?.questions;
  const questions = (Array.isArray(list) ? list : [])
    .map((item) => ({
      blockId: line(item?.blockId, 40),
      level: between(item?.level, 1, 5, 3),
      ask: line(item?.ask, 300),
      points: lines(item?.points, 5, 200),
      easy: line(item?.easy, 400),
      term: line(item?.term, 400),
      council: line(item?.council, 400),
    }))
    .filter((question) => known.has(question.blockId) && question.ask && question.points.length > 0)
    .slice(0, 30);
  if (questions.length === 0) throw new UserError('Chưa có câu hỏi nào dùng được trong đoạn này.');
  return questions;
}
