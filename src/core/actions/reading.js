/** Đưa bản đọc của AI vào tháp: đánh dấu, thêm việc thiếu, viết lại khối mẫu cho sát đề tài, đính tài liệu làm bằng chứng. */
import { newBlock, newTask } from '../create.js';
import { UserError } from '../errors.js';
import { findings, isPlaceholder } from '../reading.js';
import { TOP, hasLoop } from '../tower.js';
import { forgetMissing, unique } from './shared.js';

const FEWEST = 3; // AI trả về ít hơn chừng này khối thì đừng bỏ khối mẫu nào
const MOST_BLOCKS = 24;
const MOST_TASKS = 40;
const NEW_FOR_TOP = 3;

const taskFrom = ({ text, seen, note }) => ({ ...newTask(text, Boolean(seen)), ...(seen && { seen }), ...(note && { note }) });

/** Khối của bạn: giữ tên, giữ việc, không bỏ dấu nào bạn đã đánh. */
function update(block, advice) {
  const finishedByHand = block.tasks.length === 0 && block.percent === 100;
  let added = 0;
  for (const { taskId, ...item } of advice.tasks) {
    const task = block.tasks.find((each) => each.id === taskId || each.text === item.text);
    if (task && item.seen) Object.assign(task, { done: true, seen: item.seen, note: '' });
    else if (task && !task.done) task.note = item.note;
    else if (!task && !taskId && !finishedByHand && block.tasks.length < MOST_TASKS && (block.id !== TOP || added++ < NEW_FOR_TOP)) block.tasks.push(taskFrom(item));
  }
  if (block.id !== TOP) block.proof ||= advice.proof;
}

const rewrite = (block, { name, kind, why, sessions, proof, tasks }) =>
  Object.assign(block, { name, kind, why: why || block.why, sessions, proof, needs: [], tasks: tasks.map(taskFrom) });

/** Khối mẫu bị bỏ thì khối đứng trên nó hạ xuống những khối từng đỡ nó. */
function stepDown(id, dropped, seen = new Set()) {
  if (!dropped.has(id)) return [id];
  if (seen.has(id)) return [];
  seen.add(id);
  return dropped.get(id).needs.flatMap((need) => stepDown(need, dropped, seen));
}

export const readingActions = {
  'reading.apply'(thesis, { reading, documentIds, model }, today) {
    const adviceFor = new Map(reading.blocks.filter((item) => item.blockId).map((item) => [item.blockId, item]));
    const rebuild = reading.blocks.filter((item) => item.blockId !== TOP).length >= FEWEST;
    const doneBefore = findings(thesis.blocks).hasCount;
    const idOf = new Map(); // tên AI đặt → id thật
    const fresh = new Set(); // khối AI vừa viết, được nối lại theo ý AI
    const dropped = new Map();

    for (const block of thesis.blocks) {
      const advice = adviceFor.get(block.id);
      const free = isPlaceholder(thesis, block);
      if (advice) idOf.set(advice.key, block.id);
      if (free && !advice && rebuild) dropped.set(block.id, block);
      if (!advice) continue;
      if (free) fresh.add(rewrite(block, advice).id);
      else update(block, advice);
    }
    thesis.blocks = thesis.blocks.filter((block) => !dropped.has(block.id));

    for (const item of reading.blocks) {
      if (item.blockId || thesis.blocks.length > MOST_BLOCKS) continue;
      const block = newBlock({ ...item, needs: [], tasks: item.tasks.map(taskFrom) });
      idOf.set(item.key, block.id);
      fresh.add(block.id);
      thesis.blocks.splice(-1, 0, block);
    }
    if (thesis.blocks.length === 1) throw new UserError('Tài liệu này chưa đủ để dựng tháp. Bạn thử tải đề cương hoặc báo cáo lên.');

    const byId = new Map(thesis.blocks.map((block) => [block.id, block]));
    for (const block of thesis.blocks) block.needs = unique(block.needs.flatMap((id) => stepDown(id, dropped))).filter((id) => byId.has(id) && id !== block.id);
    for (const item of reading.blocks) {
      const block = byId.get(idOf.get(item.key));
      if (!block || block.id === TOP) continue;
      for (const key of item.needs) {
        const id = idOf.get(key);
        // Khối của bạn thì chỉ nối thêm vào khối mới, không nối lại những khối cũ.
        if (!id || id === TOP || id === block.id || block.needs.includes(id) || !(fresh.has(block.id) || fresh.has(id))) continue;
        block.needs.push(id);
        if (hasLoop(thesis.blocks)) block.needs.pop();
      }
    }

    for (const document of thesis.documents.filter((each) => documentIds.includes(each.id))) {
      const proves = thesis.blocks.filter((block) => block.tasks.some((task) => task.seen?.documentId === document.id));
      document.blockIds = unique([...document.blockIds, ...proves.map((block) => block.id)]);
      document.reading = { day: today, model, about: reading.about, title: reading.title, verdict: reading.verdict, unsure: reading.unsure };
    }
    forgetMissing(thesis);
    const { hasCount, lackCount } = findings(thesis.blocks);
    return { ticked: hasCount - doneBefore, hasCount, lackCount, unsure: reading.unsure };
  },
};
