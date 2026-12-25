/**
 * Bản đọc của AI: tài liệu cho thấy việc nào đã xong, việc nào còn thiếu.
 * AI chỉ đề nghị. Ở đây app kiểm từng câu trích rồi mới tin, và không đụng vào những gì bạn tự làm.
 */
import { KINDS } from '../content/kinds.js';
import { TEMPLATES } from '../content/templates.js';
import { line } from './check.js';
import { UserError } from './errors.js';
import { bare, findQuote, indexText, numbersMatch } from './quotes.js';
import { TOP } from './tower.js';

const MOST_ITEMS = 24;
const MOST_TASKS = 8;
const NOT_FOUND = 'AI nói đã xong nhưng app không tìm thấy câu trích trong tài liệu. Bạn xem lại.';

const models = Object.values(TEMPLATES).flatMap((template) => template.blocks);

/** Khối mẫu app dựng sẵn mà bạn chưa sửa, chưa làm gì. Chỉ những khối này AI mới được viết lại hoặc bỏ. */
export function isPlaceholder(thesis, block) {
  const model = models.find((each) => each.name === block.name && each.why === block.why);
  if (!model) return false;
  const sameTasks = block.tasks.length === model.tasks.length && block.tasks.every((task, i) => !task.done && task.text === model.tasks[i]);
  const used = [thesis.log, thesis.practice].some((list) => list.some((entry) => entry.blockId === block.id));
  const attached = thesis.documents.some((document) => document.blockIds.includes(block.id));
  return sameTasks && !block.percent && !block.proof && !used && !attached;
}

/** Tên ngắn cho từng khối, từng việc (b1, t1…), để AI khỏi chép nhầm mã dài. Đỉnh tháp là b0. */
export function shortNames(thesis) {
  let blocks = 0;
  let tasks = 0;
  return thesis.blocks.map((block) => ({
    key: block.id === TOP ? 'b0' : `b${++blocks}`,
    block,
    placeholder: isPlaceholder(thesis, block),
    tasks: block.tasks.map((task) => ({ key: `t${++tasks}`, task })),
  }));
}

const sessionsOf = (value) => Math.min(40, Math.max(1, Math.round(Number(value)) || 3));

/**
 * Dọn câu trả lời của AI.
 * @param raw phần JSON AI viết
 * @param names kết quả của shortNames lúc hỏi
 * @param documents [{ id, text }] những tài liệu AI đã đọc
 */
export function cleanReading(raw, names, documents) {
  const indexed = documents.map(({ id, text }) => ({ id, index: indexText(text) }));
  const everything = documents.map(({ text }) => text).join('\n');
  const known = new Map(names.map((name) => [name.key, name]));
  const titled = new Map(names.map((name) => [bare(name.block.name), name])); // AI hay quên mã mà chép lại tên khối cũ
  const keys = new Set();
  const taken = new Set(); // khối cũ và tên khối mới đã nhận, để không thêm một khối hai lần
  let unsure = 0;

  const locate = (quote) => {
    for (const { id, index } of indexed) {
      const found = findQuote(quote, index);
      if (found) return { documentId: id, page: found.page, quote: line(quote, 240) };
    }
    return null;
  };

  function cleanTask(item, name) {
    const old = name?.tasks.find((each) => each.key === line(item?.id));
    const text = line(name?.placeholder ? item?.text : (old?.task.text ?? item?.text), 160);
    if (!text) return null;
    const seen = item.done === true ? locate(item.quote) : null;
    const doubtful = item.done === true && !seen;
    if (doubtful) unsure++;
    return { taskId: old?.task.id ?? null, text, seen, note: seen ? '' : doubtful ? NOT_FOUND : line(item.note, 200) };
  }

  const items = (Array.isArray(raw?.blocks) ? raw.blocks : []).slice(0, MOST_ITEMS);
  const levels = new Map(items.map((item) => [line(item?.id, 20), Number(item?.level)]));
  /** Khối chỉ đứng lên khối ở tầng thấp hơn. AI hay nối ngược từ dưới lên, để vậy thì tháp bị lộn. */
  const needsOf = (item) =>
    (Array.isArray(item.needs) ? item.needs : []).map((need) => line(need, 20)).filter((need) => need && !(levels.get(need) >= Number(item.level)));

  /** AI hay để trống mã khối mới, hoặc đặt trùng. Khi đó lấy số n đầu tiên mà chưa khối nào dùng. */
  function keyFor(asked) {
    let key = keys.has(asked) ? '' : asked;
    for (let next = 1; !key; next++) if (!keys.has(`n${next}`) && !levels.has(`n${next}`)) key = `n${next}`;
    keys.add(key);
    return key;
  }

  const blocks = items
    .map((item) => {
      const asked = line(item?.id, 20);
      const title = line(item?.name, 60);
      const name = known.get(asked) ?? titled.get(bare(title));
      const self = name ?? bare(title);
      if (!self || taken.has(self)) return null;
      taken.add(self);
      const proof = line(item.proof, 300);
      return {
        key: keyFor(asked),
        blockId: name?.block.id ?? null,
        name: title || name.block.name,
        kind: Object.hasOwn(KINDS, item.kind) && item.kind !== 'thesis' ? item.kind : (name?.block.kind ?? 'method'),
        why: line(item.why, 200),
        needs: needsOf(item),
        sessions: sessionsOf(item.sessions),
        proof: proof && numbersMatch(proof, everything) ? proof : '',
        tasks: (Array.isArray(item.tasks) ? item.tasks : []).slice(0, name ? 40 : MOST_TASKS).map((task) => cleanTask(task, name)).filter(Boolean),
      };
    })
    .filter(Boolean);
  if (blocks.length === 0) throw new UserError('AI có trả lời nhưng không có khối nào dùng được. Bạn thử lại nhé.');

  return { about: line(raw.about, 200), title: line(raw.title, 160), verdict: line(raw.verdict, 260), blocks, unsure };
}

/** Việc đã có và còn thiếu của cả tháp, gom theo khối. Khối không chia việc thì tính cả khối là một việc. */
export function findings(blocks) {
  const pick = (wanted) =>
    blocks
      .map((block) => ({ block, tasks: block.tasks.filter((task) => task.done === wanted) }))
      .filter(({ block, tasks }) => tasks.length > 0 || (block.tasks.length === 0 && (block.percent === 100) === wanted));
  const count = (list) => list.reduce((sum, { tasks }) => sum + Math.max(1, tasks.length), 0);
  const [has, lacks] = [pick(true), pick(false)];
  return { has, lacks, hasCount: count(has), lackCount: count(lacks) };
}
