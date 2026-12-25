/** Phòng hỏi: chọn câu cho một buổi, từ dễ tới khó, và tự chấm khi chưa nối AI. */
import { crackedIds, solidityOf } from './strength.js';
import { TOP, fallenWith } from './tower.js';

export const LEVELS = ['Kể lại', 'Khái niệm', 'Vì sao', 'Phản biện', 'Xoáy'];

/** Bậc nào hợp hỏi loại khối nào nhất. */
const FAVOURITES = {
  2: ['data', 'people', 'measure', 'idea'],
  3: ['method', 'system', 'measure'],
  4: ['data', 'result', 'people', 'method'],
  5: ['claim', 'result', 'system'],
};

/** Điền tên khối và tên đề tài vào câu hỏi soạn chung. */
function fill(question, block, thesis) {
  const put = (text) => text.replaceAll('{khoi}', `“${block.name}”`).replaceAll('{detai}', `“${thesis.title}”`);
  return {
    ...question,
    id: `${block.id}/${question.id}`,
    blockId: block.id,
    ask: put(question.ask),
    points: question.points.map(put),
    easy: put(question.easy),
    term: put(question.term),
    council: put(question.council),
  };
}

/** Các câu ở một bậc cho một khối, gồm câu soạn riêng cho đề tài và câu soạn chung. */
function questionsFor(thesis, block, level, bank) {
  const own = thesis.questions.filter((question) => question.blockId === block.id && question.level === level);
  const shared = bank.filter((question) => question.kind === block.kind && question.level === level);
  return [...own, ...shared.map((question) => fill(question, block, thesis))];
}

/** Hỏi lại câu vừa trượt trước, rồi tới câu soạn riêng chưa hỏi, câu chung chưa hỏi, cuối cùng là câu qua đã lâu. */
function pickOne(thesis, questions) {
  const own = new Set(thesis.questions.map((question) => question.id));
  const past = new Map(thesis.practice.map((result, i) => [result.questionId, result.passed ? i : -3]));
  const rank = ({ id }) => past.get(id) ?? (own.has(id) ? -2 : -1);
  return questions.toSorted((a, b) => rank(a) - rank(b))[0];
}

/** Khối yếu và đỡ nhiều khối thì bị hỏi trước, giống cách hội đồng thật tìm chỗ hở. */
function byDanger(thesis, blocks) {
  const cracks = crackedIds(thesis);
  const danger = (block) =>
    fallenWith(blocks, block.id).length * (cracks.has(block.id) ? 1 : 1 - solidityOf(thesis, block));
  return blocks.filter((block) => block.id !== TOP).toSorted((a, b) => danger(b) - danger(a));
}

/**
 * Năm câu cho một buổi hỏi, mỗi bậc một câu.
 * Có `blockId` thì cả buổi xoáy vào khối đó, không thì mở đầu bằng cả đề tài rồi đi qua những chỗ yếu nhất của tháp.
 */
export function planSession(thesis, blocks, bank, blockId = null) {
  if (blockId) {
    const block = blocks.find((each) => each.id === blockId);
    return LEVELS.map((_, i) => pickOne(thesis, questionsFor(thesis, block, i + 1, bank))).filter(Boolean);
  }

  const weak = byDanger(thesis, blocks);
  const top = blocks.filter((block) => block.id === TOP);
  const asked = new Set();
  return LEVELS.map((_, i) => {
    const level = i + 1;
    const fresh = weak.filter((block) => !asked.has(block.id));
    const fits = fresh.filter((block) => FAVOURITES[level]?.includes(block.kind));
    const order = level === 1 ? [...top, ...weak] : [...fits, ...fresh, ...weak, ...top];
    const question = pickOne(thesis, order.map((block) => pickOne(thesis, questionsFor(thesis, block, level, bank))).filter(Boolean));
    asked.add(question?.blockId);
    return question;
  }).filter(Boolean);
}

/** Tự chấm: nói được từ hai phần ba số ý trở lên là qua. */
export const passesSelfCheck = (question, saidCount) => saidCount >= Math.ceil((question.points.length * 2) / 3);
