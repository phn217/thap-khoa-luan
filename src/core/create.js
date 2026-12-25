/** Tạo khối và khóa luận mới với đủ mọi phần, để nơi khác không phải đoán phần nào có thể thiếu. */
import { TOP } from './tower.js';

export const newId = () => crypto.randomUUID().slice(0, 8);

export const newTask = (text, done = false) => ({ id: newId(), text, done });

export const newBlock = ({ id = newId(), name, kind, why = '', needs = [], tasks = [], percent = 0, proof = '', sessions = 3 }) => ({
  id,
  name,
  kind,
  why,
  needs,
  tasks: tasks.map((task) => (typeof task === 'string' ? newTask(task) : task)),
  percent,
  proof,
  sessions,
});

const topBlock = () =>
  newBlock({
    id: TOP,
    name: 'Khóa luận đứng vững',
    kind: 'thesis',
    why: 'Quyển hoàn chỉnh, mọi kết luận đều có chỗ dựa.',
    tasks: ['Viết đủ các chương', 'Người khác đọc soát một lượt', 'Làm slide và tập nói', 'Nộp quyển'],
    sessions: 17,
  });

/** Ghép đỉnh tháp vào danh sách khối. Giữ lại đỉnh cũ nếu có, để không mất việc đã đánh dấu. */
export const withTop = (blocks, oldTop) => [...blocks.filter((block) => block.id !== TOP), oldTop ?? topBlock()];

export const newThesis = ({ id = `kl-${newId()}`, title, dates, daysPerWeek = 5, blocks = [], today }) => ({
  version: 1,
  id,
  title,
  createdOn: today,
  dates: { proposal: null, defense: null, ...dates },
  daysPerWeek,
  watchFolder: '',
  blocks: withTop(blocks),
  documents: [],
  log: [],
  daysOff: [],
  practice: [],
  questions: [],
  aiLog: [],
});
