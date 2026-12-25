/** Bản sao mang đi máy khác: một file zip gồm mọi đề tài và mọi file đã tải lên. Khóa AI không nằm trong này. */
import { line } from '../core/check.js';
import { newThesis } from '../core/create.js';
import { dayOf, isDay } from '../core/dates.js';
import { UserError } from '../core/errors.js';
import { summarize } from '../core/summary.js';
import { openZip } from '../readers/zip.js';
import { makeZip } from './zip-writer.js';

const APP = 'thap-khoa-luan';
const LIST = 'thap-khoa-luan.json';
const GOOD_ID = /^kl-[0-9a-f]{8}$/;
const LISTS = ['blocks', 'documents', 'log', 'daysOff', 'practice', 'questions', 'aiLog'];
const WRONG = 'File này không phải bản sao của Tháp Khóa Luận. Bạn chọn file .zip đã tải về từ nút “Lưu bản sao”.';

const fileName = (thesis, document) => `${thesis.id}/files/${document.id}-${document.name}`;
const textName = (thesis, document) => `${thesis.id}/text/${document.id}.txt`;

/**
 * @param theses các khóa luận
 * @param read { file, text } hàm lấy file và phần chữ của một tài liệu
 */
export async function packBackup({ theses, settings, read }) {
  const { voice, remindAfter, remindAt } = settings;
  const files = [{ name: LIST, data: JSON.stringify({ app: APP, version: 1, savedOn: dayOf(), settings: { voice, remindAfter, remindAt }, theses }, null, 2) }];
  for (const thesis of theses) {
    for (const document of thesis.documents) {
      const file = await read.file(thesis.id, document.id).catch(() => null);
      const text = await read.text(thesis.id, document.id);
      if (file) files.push({ name: fileName(thesis, document), data: file });
      if (text) files.push({ name: textName(thesis, document), data: text });
    }
  }
  return makeZip(files);
}

/** File có thể đã bị sửa tay, nên phần nào thiếu thì điền phần mặc định. */
function checked(raw) {
  if (!GOOD_ID.test(raw?.id) || !isDay(raw.dates?.submit) || !LISTS.every((name) => Array.isArray(raw[name] ?? []))) throw new UserError(WRONG);
  const { id, dates } = raw;
  const thesis = { ...newThesis({ id, title: line(raw.title, 160) || 'Chưa đặt tên', dates, today: dayOf() }), ...raw };
  try {
    summarize(thesis, [], dayOf()); // tính thử một lượt, để đề tài hỏng không lọt vào làm app khỏi mở
  } catch {
    throw new UserError(WRONG);
  }
  return thesis;
}

/** @returns {{ savedOn, settings, theses, documentsOf }} documentsOf(thesis) trả về từng file kèm phần chữ */
export async function openBackup(blob) {
  let zip;
  let list;
  try {
    zip = openZip(await blob.arrayBuffer());
    list = JSON.parse(await (await zip.get(LIST)()).text());
  } catch {
    throw new UserError(WRONG);
  }
  if (list.app !== APP || !Array.isArray(list.theses)) throw new UserError(WRONG);
  return {
    savedOn: isDay(list.savedOn) ? list.savedOn : null,
    settings: list.settings ?? {},
    theses: list.theses.map(checked),
    async *documentsOf(thesis) {
      for (const document of thesis.documents) {
        const [file, text] = [fileName(thesis, document), textName(thesis, document)].map((name) => zip.get(name));
        if (file) yield { document, file: await file(), text: text ? await (await text()).text() : '' };
      }
    },
  };
}
