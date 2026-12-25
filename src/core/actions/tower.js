/** Thao tác ở trang Tháp: dựng tháp, thêm và nối khối, đánh dấu việc xong, ghi bằng chứng. */
import { KINDS } from '../../content/kinds.js';
import { find, line, numberIn, required } from '../check.js';
import { newBlock, newTask, withTop } from '../create.js';
import { UserError } from '../errors.js';
import { cleanTower } from '../imports.js';
import { progressOf } from '../strength.js';
import { TOP, hasLoop } from '../tower.js';
import { addLog, forgetMissing, unique } from './shared.js';

function kindOf(value) {
  if (!Object.hasOwn(KINDS, value) || value === 'thesis') throw new UserError('Bạn chưa chọn loại khối.');
  return value;
}

/** Nối khối với các khối nó đứng lên (`needs`) và các khối nó đỡ (`holds`). */
function connect(thesis, block, { needs, holds }) {
  const known = new Set(thesis.blocks.map((each) => each.id).filter((id) => id !== TOP && id !== block.id));
  const held = new Set(unique(holds));
  block.needs = unique(needs).filter((id) => known.has(id));
  for (const other of thesis.blocks) {
    if (!known.has(other.id)) continue;
    const rest = other.needs.filter((id) => id !== block.id);
    other.needs = held.has(other.id) ? [...rest, block.id] : rest;
  }
  if (hasLoop(thesis.blocks)) throw new UserError('Hai khối không thể đỡ vòng lẫn nhau. Bạn bỏ bớt một mối nối rồi lưu lại.');
}

export const towerActions = {
  'tower.replace'(thesis, { blocks }) {
    thesis.blocks = withTop(cleanTower(blocks).map(newBlock), thesis.blocks.find((block) => block.id === TOP));
    forgetMissing(thesis);
    return { count: thesis.blocks.length - 1 };
  },

  'block.add'(thesis, { name, kind, why, sessions, needs, holds }) {
    const block = newBlock({
      name: required(name, 'tên khối', 60),
      kind: kindOf(kind),
      why: line(why, 200),
      sessions: numberIn(sessions, 0, 100, 'Số buổi'),
    });
    thesis.blocks.splice(-1, 0, block); // đỉnh tháp luôn đứng cuối danh sách
    connect(thesis, block, { needs, holds });
    return { blockId: block.id };
  },

  'block.edit'(thesis, { blockId, name, kind, why, sessions, needs, holds }) {
    const block = find(thesis.blocks, blockId, 'khối này');
    block.name = required(name, 'tên khối', 60);
    block.why = line(why, 200);
    block.sessions = numberIn(sessions, 0, 100, 'Số buổi');
    if (blockId === TOP) return;
    block.kind = kindOf(kind);
    connect(thesis, block, { needs, holds });
  },

  'block.remove'(thesis, { blockId }) {
    if (blockId === TOP) throw new UserError('Đỉnh tháp là quyển khóa luận nên không xóa được.');
    const gone = find(thesis.blocks, blockId, 'khối này');
    thesis.blocks = thesis.blocks.filter((block) => block.id !== blockId);
    for (const block of thesis.blocks) {
      if (!block.needs.includes(blockId)) continue;
      // Khối bên trên hạ xuống đứng lên những khối từng đỡ khối vừa xóa.
      block.needs = unique([...block.needs.filter((id) => id !== blockId), ...gone.needs]);
    }
    forgetMissing(thesis);
  },

  'block.percent'(thesis, { blockId, percent }, today) {
    const block = find(thesis.blocks, blockId, 'khối này');
    if (block.tasks.length) throw new UserError('Khối này đã có danh sách việc, bạn đánh dấu từng việc nhé.');
    const before = block.percent;
    block.percent = Math.round(numberIn(percent, 0, 100, 'Phần trăm'));
    const mark = `percent:${blockId}`;
    thesis.log = thesis.log.filter((entry) => !(entry.mark === mark && entry.day === today));
    if (block.percent > before) addLog(thesis, { day: today, blockId, mark, source: 'task', text: `${block.name}: lên ${block.percent}%` });
  },

  'block.proof'(thesis, { blockId, proof }) {
    find(thesis.blocks, blockId, 'khối này').proof = line(proof, 300);
  },

  'task.add'(thesis, { blockId, text }) {
    const block = find(thesis.blocks, blockId, 'khối này');
    if (block.tasks.length >= 40) throw new UserError('Khối này nhiều việc quá rồi. Bạn tách thành hai khối cho dễ theo dõi.');
    block.tasks.push(newTask(required(text, 'tên việc', 160)));
  },

  'task.toggle'(thesis, { blockId, taskId }, today) {
    const block = find(thesis.blocks, blockId, 'khối này');
    const task = find(block.tasks, taskId, 'việc này');
    task.done = !task.done;
    delete task.seen; // tự đánh dấu thì câu trích cũ không còn làm chứng nữa
    const mark = `task:${taskId}`;
    thesis.log = thesis.log.filter((entry) => entry.mark !== mark);
    if (task.done) addLog(thesis, { day: today, blockId, mark, source: 'task', text: `Xong việc: ${task.text}` });
  },

  'task.remove'(thesis, { blockId, taskId }) {
    const block = find(thesis.blocks, blockId, 'khối này');
    find(block.tasks, taskId, 'việc này');
    const progress = progressOf(block);
    block.tasks = block.tasks.filter((task) => task.id !== taskId);
    if (block.tasks.length === 0) block.percent = Math.round(progress * 100);
  },
};
