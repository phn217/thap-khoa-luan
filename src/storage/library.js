/** Mọi việc app làm được với dữ liệu trong trình duyệt. Giao diện chỉ gọi những hàm ở đây. */
import { SAMPLE_READING, sampleFiles, sampleThesis } from '../content/sample.js';
import { TEMPLATES } from '../content/templates.js';
import { applyAction } from '../core/actions/index.js';
import { milestones, numberIn, required } from '../core/check.js';
import { newBlock, newThesis } from '../core/create.js';
import { dayOf } from '../core/dates.js';
import { cleanTower } from '../core/imports.js';
import { cleanReading, shortNames } from '../core/reading.js';
import { summarize } from '../core/summary.js';
import { openBackup, packBackup } from './backup.js';
import { createDocumentStore } from './documents.js';
import { createFolderStore } from './folders.js';
import { createSettings } from './settings.js';
import { createThesisStore } from './theses.js';

/** Một dòng trong danh sách đề tài ở trang đầu. */
function rowOf(thesis, today) {
  const { chance, hasCount, lackCount, steps } = summarize(thesis, [], today);
  return { id: thesis.id, title: thesis.title, submit: thesis.dates.submit, chance, hasCount, lackCount, blocks: thesis.blocks.length, urgent: steps[0]?.block.name };
}

export function createLibrary(shelf, { readText }) {
  const theses = createThesisStore(shelf);
  const documents = createDocumentStore(shelf, readText);
  const folders = createFolderStore(shelf);
  const settings = createSettings(shelf);

  /** Làm một thao tác trên khóa luận rồi lưu lại. */
  const act = (id, type, payload, { day = dayOf(), undoable = true } = {}) =>
    theses.edit(id, (thesis) => applyAction(thesis, type, payload, day), { undoable });

  async function addDocument(id, file, blockIds = [], day = dayOf()) {
    const { bytes, ...found } = await documents.inspect(file);
    const before = await theses.read(id);
    const twin = before.documents.findLast((document) => document.name === found.name);
    if (twin?.print === found.print) {
      const { thesis } = await act(id, 'document.attach', { documentId: twin.id, blockIds: [...twin.blockIds, ...blockIds] });
      return { thesis, documentId: twin.id, same: true };
    }
    const document = await documents.save(id, { ...found, bytes });
    const { thesis } = await act(id, 'document.add', { document: { ...document, blockIds } }, { day });
    return { thesis, documentId: document.id, same: false };
  }

  return {
    act,
    addDocument,
    folders,
    settings,
    file: documents.file,
    text: documents.text,
    undo: theses.undo,
    remove: theses.remove,
    restore: theses.restore,
    purge: theses.purge,
    history: theses.history,
    goBack: theses.goBack,

    async home() {
      const today = dayOf();
      const { kept, removed } = await theses.list();
      return { today, settings: await settings.read(), theses: kept.map((thesis) => rowOf(thesis, today)), removed: removed.map(({ id, title }) => ({ id, title })) };
    },

    open: theses.read,

    /** Gọi một lần lúc mở app: dọn những file đã xóa ở các buổi trước. */
    async tidyUp() {
      const { kept } = await theses.list();
      await Promise.all(kept.map((thesis) => documents.sweep(thesis)));
    },

    async create({ title, dates, daysPerWeek, template }) {
      const blocks = Object.hasOwn(TEMPLATES, template) ? cleanTower(TEMPLATES[template].blocks).map(newBlock) : [];
      const thesis = newThesis({
        title: required(title, 'tên đề tài', 160),
        dates: milestones(dates),
        daysPerWeek: numberIn(daysPerWeek, 1, 7, 'Số buổi mỗi tuần'),
        blocks,
        today: dayOf(),
      });
      await theses.put(thesis);
      return thesis;
    },

    async createSample() {
      const today = dayOf();
      const thesis = sampleThesis(today);
      await theses.put(thesis);
      const papers = [];
      for (const { name, text, blockIds, addedOn } of sampleFiles(today)) {
        const { documentId } = await addDocument(thesis.id, new File([text], name), blockIds, addedOn);
        papers.push({ id: documentId, text });
      }
      const reading = cleanReading(SAMPLE_READING, shortNames(thesis), papers);
      await act(thesis.id, 'reading.apply', { reading, documentIds: papers.map(({ id }) => id), model: 'bản đọc soạn sẵn' });
      return thesis;
    },

    async pack() {
      const { kept } = await theses.list();
      const blob = await packBackup({ theses: kept, settings: await settings.read(), read: documents });
      await settings.change({ savedOn: dayOf() });
      return blob;
    },

    /** Xem trong bản sao có gì, đề tài nào trùng với đề tài đang có ở đây. */
    async inspectBackup(blob) {
      const backup = await openBackup(blob);
      const clashes = [];
      for (const thesis of backup.theses) if (await theses.has(thesis.id)) clashes.push({ id: thesis.id, title: thesis.title });
      return { backup, clashes };
    },

    /** Đưa bản sao vào trình duyệt này. Đề tài trùng thì thay, bản cũ vẫn hoàn tác được. */
    async bringIn(backup) {
      for (const thesis of backup.theses) {
        for await (const { document, file, text } of backup.documentsOf(thesis)) await documents.bringIn(thesis.id, document.id, file, text);
        if (await theses.has(thesis.id)) {
          await theses.restore(thesis.id);
          await theses.edit(thesis.id, () => ({ thesis }));
        } else await theses.put(thesis);
      }
      await settings.change(backup.settings);
      return backup.theses[0]?.id ?? null;
    },
  };
}
