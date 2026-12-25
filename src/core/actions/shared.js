/** Những việc nhỏ mà nhiều nhóm thao tác cùng cần. */
import { newId } from '../create.js';

export const unique = (list) => (Array.isArray(list) ? [...new Set(list)] : []);

export function addLog(thesis, entry) {
  thesis.log.push({ id: newId(), minutes: 0, blockId: null, ...entry });
}

/** Sau khi bỏ khối thì gỡ mọi thứ còn trỏ tới khối đó. Nhật ký và tài liệu vẫn giữ lại. */
export function forgetMissing(thesis) {
  const kept = new Set(thesis.blocks.map((block) => block.id));
  thesis.practice = thesis.practice.filter((result) => kept.has(result.blockId));
  thesis.questions = thesis.questions.filter((question) => kept.has(question.blockId));
  for (const document of thesis.documents) document.blockIds = document.blockIds.filter((id) => kept.has(id));
  for (const entry of thesis.log) if (!kept.has(entry.blockId)) entry.blockId = null;
}
