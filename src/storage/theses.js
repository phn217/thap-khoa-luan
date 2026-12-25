/** Cất các khóa luận: sửa, hoàn tác, bản lưu mỗi ngày, và thùng rác giữ 30 ngày. */
import { addDays, dayOf } from '../core/dates.js';
import { UserError } from '../core/errors.js';

const KEEP_DAYS = 14;
const KEEP_UNDO = 30;
const KEEP_REMOVED = 30;

/** Quay về bản cũ thì vẫn giữ mọi tài liệu và nhật ký dùng AI đang có. */
function returnTo(before, now) {
  const old = new Map(before.documents.map((document) => [document.id, document]));
  return { ...before, aiLog: now.aiLog, documents: now.documents.map((document) => old.get(document.id) ?? { ...document, blockIds: [] }) };
}

export function createThesisStore(shelf) {
  const undo = new Map(); // id → các bản trước, bản mới nhất ở cuối

  const open = (record) => {
    if (!record) throw new UserError('Không tìm thấy khóa luận này trong trình duyệt.');
    return record.thesis;
  };

  /** Lần sửa đầu tiên trong ngày thì giữ lại bản trước đó. */
  async function backUp(thesis) {
    const key = `${thesis.id}/${dayOf()}`;
    if (await shelf.get('history', key)) return;
    await shelf.put('history', key, thesis);
    const kept = (await shelf.keys('history', `${thesis.id}/`)).sort();
    await Promise.all(kept.slice(0, -KEEP_DAYS).map((old) => shelf.remove('history', old)));
  }

  /** @param change nhận bản đang có, trả về { thesis, result } */
  async function edit(id, change, { undoable = true } = {}) {
    let before;
    let result;
    const record = await shelf.change('theses', id, (current) => {
      before = open(current);
      const next = change(before);
      result = next.result;
      return { ...current, thesis: next.thesis };
    });
    if (undoable) undo.set(id, [...(undo.get(id) ?? []), before].slice(-KEEP_UNDO));
    await backUp(before);
    return { thesis: record.thesis, result };
  }

  const purge = (id) => Promise.all([shelf.remove('theses', id), ...['files', 'texts', 'history', 'folders'].map((drawer) => shelf.removeAll(drawer, `${id}/`))]);
  const mark = (id, removedOn) => shelf.change('theses', id, (record) => ({ thesis: open(record), removedOn }));

  return {
    edit,
    purge,
    read: async (id) => open(await shelf.get('theses', id)),
    has: async (id) => Boolean(await shelf.get('theses', id)),
    put: (thesis) => shelf.put('theses', thesis.id, { thesis, removedOn: null }),
    remove: (id) => mark(id, dayOf()),
    restore: (id) => mark(id, null),

    /** @returns {Promise<{ kept: object[], removed: object[] }>} */
    async list() {
      const records = await shelf.all('theses');
      const old = records.filter(({ removedOn }) => removedOn && removedOn < addDays(dayOf(), -KEEP_REMOVED));
      await Promise.all(old.map(({ thesis }) => purge(thesis.id)));
      const pick = (removed) => records.filter((record) => Boolean(record.removedOn) === removed && !old.includes(record)).map(({ thesis }) => thesis);
      return { kept: pick(false), removed: pick(true) };
    },

    async undo(id) {
      const before = undo.get(id)?.pop();
      if (!before) throw new UserError('Không còn gì để hoàn tác.');
      // Nhật ký dùng AI là để khai báo cho trung thực nên không hoàn tác.
      const { thesis } = await edit(id, (now) => ({ thesis: { ...before, aiLog: now.aiLog } }), { undoable: false });
      return thesis;
    },

    /** Những ngày còn bản lưu, mới nhất đứng trước. */
    history: async (id) => (await shelf.keys('history', `${id}/`)).map((key) => key.split('/')[1]).sort().reverse(),

    async goBack(id, day) {
      const before = await shelf.get('history', `${id}/${day}`);
      if (!before) throw new UserError('Không còn bản lưu của ngày này.');
      const { thesis } = await edit(id, (now) => ({ thesis: returnTo(before, now) }));
      return thesis;
    },
  };
}
