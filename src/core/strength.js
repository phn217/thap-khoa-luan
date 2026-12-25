/** Một khối vững tới đâu: làm được bao nhiêu, có bằng chứng chưa, có bị hỏi trượt không. */
import { fallenWith, levelsOf } from './tower.js';

const WITHOUT_PROOF = 0.9; // làm xong mà chưa có bằng chứng thì chỉ tính chín phần mười

/** Từ 0 tới 1. Có danh sách việc thì đếm việc, không thì lấy số phần trăm tự khai. */
export function progressOf(block) {
  if (block.tasks.length === 0) return block.percent / 100;
  return block.tasks.filter((task) => task.done).length / block.tasks.length;
}

const documentsOf = (thesis, blockId) =>
  thesis.documents.filter((document) => document.blockIds.includes(blockId));

export const hasProof = (thesis, block) =>
  block.proof.trim() !== '' || documentsOf(thesis, block.id).length > 0;

export const solidityOf = (thesis, block) =>
  progressOf(block) * (hasProof(thesis, block) ? 1 : WITHOUT_PROOF);

/** Id các khối đang nứt: câu hỏi gần nhất về khối đó còn trả lời hỏng. */
export function crackedIds(thesis) {
  const latest = new Map();
  for (const result of thesis.practice) latest.set(result.questionId, result);
  return new Set([...latest.values()].filter((result) => !result.passed).map((result) => result.blockId));
}

function reasonFor(thesis, block, cracked) {
  if (cracked) return 'Cô hỏi mà chưa trả lời được.';
  const progress = progressOf(block);
  if (progress === 1) return 'Làm xong rồi mà chưa có bằng chứng.';
  const next = block.tasks.find((task) => !task.done);
  if (next) return `Việc tiếp theo: ${next.text}.`;
  return progress > 0 ? `Mới xong ${Math.round(progress * 100)}%.` : 'Chưa bắt đầu.';
}

/**
 * Khối nên làm trước. Càng yếu và càng đỡ nhiều khối thì càng gấp.
 * Chỉ xét khối mà phần bên dưới đã làm xong, cộng các khối đang nứt.
 */
export function nextSteps(thesis, blocks, limit = 4) {
  const cracks = crackedIds(thesis);
  const levels = levelsOf(blocks);
  const byId = new Map(blocks.map((block) => [block.id, block]));
  return blocks
    .map((block) => {
      const cracked = cracks.has(block.id);
      const holds = fallenWith(blocks, block.id).length;
      const weakness = cracked ? 1 : 1 - solidityOf(thesis, block);
      return { block, cracked, holds, danger: holds * weakness, reason: reasonFor(thesis, block, cracked), weakness };
    })
    .filter(({ block, cracked, weakness }) =>
      cracked || (weakness > 0 && block.needs.every((need) => progressOf(byId.get(need)) === 1)))
    .sort((a, b) => b.danger - a.danger || levels[a.block.id] - levels[b.block.id])
    .slice(0, limit);
}
