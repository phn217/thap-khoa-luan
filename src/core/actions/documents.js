/** Thao tác ở trang Tài liệu: thêm bản mới, gắn làm bằng chứng, xóa, và nhật ký dùng AI. */
import { find } from '../check.js';
import { newId } from '../create.js';
import { addLog, unique } from './shared.js';

export const documentActions = {
  'document.add'(thesis, { document }, today) {
    const before = thesis.documents.findLast((each) => each.name === document.name);
    const known = new Set(thesis.blocks.map((block) => block.id));
    // Bản mới nhận luôn chỗ gắn của bản cũ.
    const blockIds = unique([...(document.blockIds ?? []), ...(before?.blockIds ?? [])]).filter((id) => known.has(id));
    if (before) before.blockIds = [];
    thesis.documents.push({ ...document, blockIds, addedOn: today });
    const change = before?.words != null && document.words != null ? document.words - before.words : null;
    const words = change == null ? '' : ` (${change >= 0 ? '+' : ''}${change.toLocaleString('vi-VN')} chữ)`;
    addLog(thesis, { day: today, blockId: blockIds[0] ?? null, mark: `document:${document.id}`, source: 'upload', text: `Tải lên ${document.name}${words}` });
  },

  'document.attach'(thesis, { documentId, blockIds }) {
    const known = new Set(thesis.blocks.map((block) => block.id));
    find(thesis.documents, documentId, 'tài liệu này').blockIds = unique(blockIds).filter((id) => known.has(id));
  },

  /** Xóa một bản, hoặc mọi bản cùng tên nếu có `everyVersion`. */
  'document.remove'(thesis, { documentId, everyVersion }) {
    const gone = find(thesis.documents, documentId, 'tài liệu này');
    const leaving = (each) => each.id === documentId || (everyVersion === true && each.name === gone.name);
    const marks = new Set(thesis.documents.filter(leaving).map((each) => `document:${each.id}`));
    thesis.documents = thesis.documents.filter((each) => !leaving(each));
    thesis.log = thesis.log.filter((entry) => !marks.has(entry.mark));
    const before = thesis.documents.findLast((each) => each.name === gone.name);
    if (before) before.blockIds = unique([...before.blockIds, ...gone.blockIds]);
    const kept = new Set(thesis.documents.map((each) => each.id));
    for (const task of thesis.blocks.flatMap((block) => block.tasks)) if (task.seen && !kept.has(task.seen.documentId)) delete task.seen;
  },

  'ai.log'(thesis, { purpose, sent, model }, today) {
    thesis.aiLog.push({ id: newId(), day: today, purpose, sent, model });
  },
};
