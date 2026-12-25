/** Chọn câu nào của cô để nói trong lúc này. Câu chữ nằm ở content/voices.js. */
import { REMARKS, VERDICTS, VOICES } from '../content/voices.js';
import { latestDocuments } from './documents.js';
import { progressOf } from './strength.js';
import { TOP, fallenWith } from './tower.js';

const NEAR = 14; // còn hai tuần thì nhắc theo hạn thay vì theo số ngày trống

const fill = (text, facts) => text.replace(/\{(\w+)\}/g, (_, name) => facts[name] ?? '');

/** Mỗi ngày một câu khác nhau, nhưng trong một ngày thì giữ nguyên câu đó. */
const turnOf = (today) => Number(today.replaceAll('-', '')) % 9973;
const pick = (list, today) => list[turnOf(today) % list.length];

/** Lời nhắc khi nghỉ lâu hoặc sắp tới hạn. Việc xong hết rồi thì chỉ còn rủ vào phòng hỏi. */
export function nagLine(summary, voice) {
  const { rhythm, steps, nextDeadline, today, chance } = summary;
  const lines = VOICES[voice] ?? VOICES.thang;
  const [first] = steps;
  const facts = {
    idle: rhythm.idle,
    khoi: first?.block.name,
    holds: first?.holds,
    now: chance,
    later: summary.chanceAfter(7),
    left: nextDeadline?.daysLeft,
    deadline: nextDeadline?.name.toLowerCase(),
  };
  const kind = !first ? 'ready' : facts.left > 0 && facts.left <= NEAR ? 'deadline' : 'quiet';
  // Câu nào nhắc tới một con số bằng 0 hoặc chưa có thì bỏ qua câu đó.
  const fits = (line) => ['idle', 'holds', 'now', 'left'].every((name) => facts[name] || !line.includes(`{${name}}`));
  const line = fill(pick(lines[kind].filter(fits), today), facts);
  return line[0].toUpperCase() + line.slice(1);
}

function towerRemark({ blocks, cracks, steps, unproven, thesis }) {
  const others = blocks.filter((block) => block.id !== TOP);
  if (others.length === 0) return REMARKS.empty;

  const cracked = steps.find((step) => step.cracked);
  if (cracked) return fill(REMARKS.cracked, { count: cracks.size, khoi: cracked.block.name });

  const base = others.filter((block) => block.needs.length === 0 && progressOf(block) < 1);
  const urgent = steps.find((step) => base.includes(step.block));
  if (urgent) return fill(base.length === 1 ? REMARKS.baseOne : REMARKS.baseMany, { count: base.length, khoi: urgent.block.name });

  if (unproven.length) return fill(REMARKS.unproven, { khoi: unproven[0].name });

  const next = others.find((block) => progressOf(block) < 1);
  if (next) {
    const step = steps[0];
    return fill(REMARKS.climbing, { khoi: step.block.name, count: step.holds });
  }
  return progressOf(thesis.blocks.find((block) => block.id === TOP)) < 1 ? REMARKS.finishing : REMARKS.standing;
}

export function pulledRemark(blocks, id) {
  const count = fallenWith(blocks, id).length;
  const khoi = blocks.find((block) => block.id === id).name;
  if (count === 0) return REMARKS.pulledTop;
  return fill(count > 4 ? REMARKS.pulledHard : REMARKS.pulled, { khoi, count });
}

function rhythmRemark(summary, voice, remindAfter) {
  const { rhythm } = summary;
  if (rhythm.idle >= remindAfter) return nagLine(summary, voice);
  if (rhythm.days.at(-1).units > 0) return REMARKS.workedToday;
  return fill(REMARKS.steady, { count: rhythm.active });
}

function documentsRemark({ thesis, unproven }) {
  const documents = latestDocuments(thesis); // bản cũ không gắn vào đâu là đúng rồi
  if (documents.length === 0) return REMARKS.noDocuments;
  if (unproven.length) return fill(REMARKS.unproven, { khoi: unproven[0].name });
  const loose = documents.filter((document) => document.blockIds.length === 0).length;
  return fill(loose ? REMARKS.looseDocuments : REMARKS.tidyDocuments, { count: loose || documents.length });
}

/** Lời phê cho một trang. Qua hết các mốc rồi thì cô thôi nhắc. */
export function pageRemark(page, { summary, thesis, voice, remindAfter }) {
  if (!summary.nextDeadline) return REMARKS.over;
  if (page === 'rhythm') return rhythmRemark(summary, voice, remindAfter);
  if (page === 'documents') return documentsRemark({ ...summary, thesis });
  return towerRemark({ ...summary, thesis });
}

export const practiceRemark = (name, facts = {}) => fill(REMARKS[name], facts);

/** Lời phê khi bạn tự chấm. `missing` là ý đầu tiên chưa nói được. */
export function verdictLine(passed, missing, seed) {
  const list = passed ? VERDICTS.passed : VERDICTS.failed;
  return fill(list[seed % list.length], { missing });
}
