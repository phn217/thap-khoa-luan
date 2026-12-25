/** Cho cô đọc tài liệu: AI tìm việc đã xong và việc còn thiếu, rồi tháp tự đổi theo. */
import { fitDocuments } from '../../assistant/jobs.js';
import { latestDocuments } from '../../core/documents.js';
import { library, receive, say, set, state } from '../state.js';
import { askAI, openPaste, papersOf } from './assistant.js';
import { openConnect } from './connect.js';

const OFFERED = 'thap-khoa-luan-da-moi-noi-ai';
const NO_WORDS = 'App không lấy được chữ trong file này nên cô không đọc được. Nếu là bản chụp hay ảnh thì bạn tải file Word, hoặc PDF xuất thẳng từ Word.';

const listeners = new Set();
/** Gọi khi tháp vừa được sửa theo một bản đọc mới. */
export const onRead = (listener) => listeners.add(listener);

const report = ({ hasCount, lackCount, unsure }, cut) =>
  [
    `Cô đọc xong. Đã có ${hasCount} việc, còn thiếu ${lackCount} việc.`,
    unsure > 0 && `Có ${unsure} việc AI nói đã xong mà app không tìm thấy trong file, nên chưa đánh dấu.`,
    cut && 'Tài liệu dài quá nên cô chỉ đọc được phần đầu.',
  ].filter(Boolean).join(' ');

/** Đưa bản đọc vào tháp rồi mở trang Tháp cho thấy ngay. */
async function use({ thesisId, result: reading, model }, documents) {
  const { thesis, result } = await library.act(thesisId, 'reading.apply', { reading, documentIds: documents.map(({ id }) => id), model });
  if (!receive(thesis)) return say(`Cô đọc xong cho “${thesis.title}”. Mở đề tài đó là thấy.`);
  listeners.forEach((listener) => listener());
  if (state.page !== 'practice') location.hash = '#/tower';
  say(report(result, fitDocuments(documents).some(({ cut }) => cut)), { undo: true });
}

async function readable(documentIds) {
  const documents = await papersOf(documentIds);
  if (documents.length === 0) throw new Error(NO_WORDS);
  return documents;
}

async function read(documentIds) {
  const documents = await readable(documentIds);
  const names = documents.map(({ name }) => name).join(', ');
  await use(await askAI('read', { documents }, `Cô đang đọc ${names}, có thể mất vài phút`), documents);
}

/** Cô có đang đọc tài liệu nào của đề tài đang mở không. */
export const isReading = () => state.thesis?.documents.some(({ id }) => state.reading.includes(id));

let last = Promise.resolve();
/** Tải lên liên tiếp nhiều lần thì cô đọc lần lượt, để lần sau thấy được tháp mà lần trước vừa sửa. */
export function readDocuments(documentIds) {
  const { id } = state.thesis;
  set({ reading: [...state.reading, ...documentIds] });
  const work = last
    .then(() => state.thesis?.id === id && read(documentIds))
    .finally(() => set({ reading: state.reading.filter((each) => !documentIds.includes(each)) }));
  last = work.catch(() => {}); // lần này hỏng thì lần sau vẫn đọc
  return work;
}

/** Tài liệu bản mới nhất, đọc được chữ, mà cô chưa đọc và cũng chưa bắt đầu đọc. */
export const unreadIds = () =>
  latestDocuments(state.thesis).filter(({ id, words, reading }) => words !== null && !reading && !state.reading.includes(id)).map(({ id }) => id);

const readOrConnect = (documentIds) => (state.ai ? readDocuments(documentIds) : openConnect(() => readDocuments(documentIds)));

/** Sau khi tải lên: đã nối AI thì đọc luôn, chưa nối thì mời nối, và chỉ tự mời một lần. */
export async function readIfAllowed(documentIds) {
  const unread = unreadIds().filter((id) => documentIds.includes(id));
  if (unread.length === 0 || !state.settings.autoRead) return;
  if (!state.ai && localStorage.getItem(OFFERED)) return;
  if (!state.ai) localStorage.setItem(OFFERED, 'yes');
  await readOrConnect(unread);
}

/** Nối AI xong thì cô đọc luôn những tài liệu đang chờ. */
const readWaiting = () => state.thesis && readIfAllowed(unreadIds());

export const readerActions = {
  'ai.open': () => openConnect(readWaiting),
  'reader.read': ({ data }) => readOrConnect([data.id]),
  'reader.unread': () => readOrConnect(unreadIds()),
  async 'reader.paste'({ data }) {
    const documents = await readable([data.id]);
    openPaste('read', { documents }, (answer) => use(answer, documents));
  },
};
