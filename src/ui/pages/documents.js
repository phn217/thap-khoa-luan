/** Trang Tài liệu: tải lên, cho cô đọc, xem nhanh, gắn làm bằng chứng, nhật ký dùng AI. */
import { TEMPLATES, guessTemplate } from '../../content/templates.js';
import { latestDocuments } from '../../core/documents.js';
import { pageRemark } from '../../core/mentor.js';
import { takeFiles, uploadFiles } from '../components/files.js';
import { download } from '../components/open-file.js';
import { readIfAllowed, unreadIds } from '../components/reader.js';
import { dayName, fileSize, longDay, number } from '../lib/format.js';
import { html } from '../lib/html.js';
import { act, changed, library, say, state } from '../state.js';

const PEEK = 3000;
const ui = { selected: null, text: null }; // text: { id, text } phần chữ của tài liệu đang xem

/** Chọn một tài liệu để xem bên cạnh. */
export async function showDocument(id) {
  Object.assign(ui, { selected: id, text: null });
  changed();
  if (!id) return;
  const text = await library.text(state.thesis.id, id);
  if (ui.selected !== id) return;
  ui.text = { id, text };
  changed();
}

const nameOf = (id) => state.thesis.blocks.find((block) => block.id === id)?.name;
const wordsOf = ({ words, size }) => (words === null ? fileSize(size) : `${number(words)} chữ`);

/** Bản này thêm hay bớt bao nhiêu chữ so với bản trước. */
function growth({ words, earlier }) {
  const before = earlier[0]?.words;
  if (words === null || before == null || words === before) return '';
  return words > before ? `, thêm ${number(words - before)}` : `, bớt ${number(before - words)}`;
}

const usesOf = ({ blockIds }) => {
  if (blockIds.length === 0) return 'Chưa gắn vào khối nào.';
  return `Bằng chứng cho ${blockIds.length > 3 ? `${blockIds.length} khối` : blockIds.map(nameOf).join(', ')}.`;
};

function shelfRow(document) {
  const read = state.reading.includes(document.id) ? 'Cô đang đọc.' : document.reading ? 'Cô đã đọc.' : document.words === null ? '' : 'Cô chưa đọc.';
  return html`<li><button type="button" data-click="document.show" data-id="${document.id}" data-key="doc-${document.id}" aria-pressed="${String(ui.selected === document.id)}">
    <b>${document.name}</b>
    <small>${wordsOf(document)}${growth(document)}. ${document.earlier.length > 0 && `Bản thứ ${document.earlier.length + 1}. `}${dayName(document.addedOn, state.today)}. ${read} ${usesOf(document)}</small></button></li>`;
}

function readingPart({ id, reading }) {
  if (state.reading.includes(id)) return html`<h3>Cô đang đọc tài liệu này</h3><p>Có thể mất vài phút. Bạn cứ sang trang khác làm tiếp, cô đọc xong thì tháp tự đổi.</p>`;
  const buttons = html`<div class="row">
    <button type="button" class="${reading ? 'link' : 'button'}" data-click="reader.read" data-id="${id}" data-key="read">${reading ? 'Cho cô đọc lại' : 'Cho cô đọc'}</button>
    <button type="button" class="link" data-click="reader.paste" data-id="${id}">Nhờ AI khác đọc</button>
    ${!reading && html`<button type="button" class="link" data-click="document.guess">Dùng mẫu gần giống nhất</button>`}</div>`;
  if (!reading) {
    return html`<h3>Cô chưa đọc tài liệu này</h3>
      <p>Cô đọc xong thì tháp tự đổi: việc nào đã có thì đánh dấu kèm câu trích, việc nào thiếu thì ghi rõ thiếu gì.</p>${buttons}`;
  }
  const renamed = reading.title && reading.title !== state.thesis.title;
  return html`<h3>Cô đã đọc</h3>
    ${reading.verdict && html`<p class="verdict">${reading.verdict}</p>`}
    <p>${reading.about} <small>${dayName(reading.day, state.today)}, ${reading.model}.</small></p>
    ${reading.unsure > 0 && html`<p>Có ${reading.unsure} việc AI nói đã xong mà app không tìm thấy trong file, nên chưa đánh dấu.</p>`}
    ${renamed && html`<p>Tên đề tài trong tài liệu: “${reading.title}”. <button type="button" class="link" data-click="document.title" data-title="${reading.title}">Dùng tên này</button></p>`}
    ${buttons}`;
}

const olderPart = (earlier) => html`<details id="older"><summary>${earlier.length} bản trước</summary><ul class="plain">${earlier.map((old) => html`<li>
  <button type="button" class="link" data-click="file.open" data-id="${old.id}">${dayName(old.addedOn, state.today)}, ${wordsOf(old)}</button>
  <button type="button" class="cross" data-click="document.remove" data-id="${old.id}" aria-label="Xóa bản ${dayName(old.addedOn, state.today)}">×</button></li>`)}</ul></details>`;

function documentPart(document) {
  const readable = document.words !== null;
  const text = ui.text?.id === document.id ? ui.text.text : '';
  return html`
    <h2>${document.name}</h2>
    <p>${wordsOf(document)}, ${fileSize(document.size)}, tải lên ${dayName(document.addedOn, state.today).toLowerCase()}.</p>
    <div class="row">
      <button type="button" class="link" data-click="file.open" data-id="${document.id}">Mở file</button>
      <button type="button" class="link" data-click="document.remove" data-id="${document.id}" data-every="yes">Xóa</button>
    </div>
    ${document.earlier.length > 0 && olderPart(document.earlier)}
    ${readable ? readingPart(document) : html`<p>App cất được file này nhưng không lấy được chữ bên trong, nên cô không đọc được. Nếu là bản chụp thì bạn tải file Word, hoặc PDF xuất thẳng từ Word.</p>`}
    <h3>Là bằng chứng cho khối nào?</h3>
    <div class="checks">${state.thesis.blocks.map((block) => html`<label><input type="checkbox" value="${block.id}" data-change="document.attach" data-id="${document.id}" data-key="attach-${block.id}" ${document.blockIds.includes(block.id) && 'checked'}>${block.name}</label>`)}</div>
    ${text && html`<details id="peek"><summary>Xem nhanh phần chữ</summary><div class="peek">${text.slice(0, PEEK)}${text.length > PEEK && '…'}</div></details>`}`;
}

function aiLogPart() {
  const { aiLog } = state.thesis;
  return html`<details id="ai-log"><summary>Nhật ký dùng AI (${aiLog.length} lần)</summary>
    <p>Nếu trường yêu cầu khai báo việc dùng AI thì tải danh sách này về để nộp kèm. App ghi tự động mỗi lần bạn nhờ AI ở đây, những lần dùng AI bên ngoài thì bạn tự thêm.</p>
    ${aiLog.length > 0 && html`<ul class="plain">${aiLog.toReversed().slice(0, 12).map((entry) => html`<li>${dayName(entry.day, state.today)}: ${entry.purpose} <small>${entry.model}</small></li>`)}</ul>
    <div class="row"><button type="button" class="link" data-click="ai.export">Tải nhật ký về</button></div>`}</details>`;
}

/** Ghi nhật ký dùng AI thành một file chữ để chép vào phụ lục. */
function exportAiLog() {
  const { title, aiLog } = state.thesis;
  const rows = aiLog.map((entry, i) => `${i + 1}. Ngày ${longDay(entry.day)}: ${entry.purpose}. Công cụ: ${entry.model}.`);
  const note = 'Danh sách này do app Tháp Khóa Luận ghi tự động, chỉ gồm những lần nhờ AI trong app. Những lần dùng AI ở nơi khác, ghi thêm vào dưới đây:';
  const text = ['NHẬT KÝ SỬ DỤNG AI', `Đề tài: ${title}`, '', ...rows, '', note, ''].join('\r\n');
  download(new Blob(['\ufeff', text], { type: 'text/plain' }), 'Nhat ky dung AI.txt');
}

/** Tải lên rồi thì chuyện gì xảy ra tiếp. */
function uploadHint() {
  if (!state.ai) return 'Nối AI rồi thì tải lên là cô đọc ngay.';
  return state.settings.autoRead ? 'Cô đọc ngay rồi sửa tháp cho bạn.' : 'Tải xong thì bấm “Cho cô đọc”.';
}

function unreadPart() {
  const count = unreadIds().length;
  return count > 0 && html`<p class="row"><span>${count === 1 ? 'Có một tài liệu' : `Có ${count} tài liệu`} cô chưa đọc.</span> <button type="button" class="link" data-click="reader.unread">Cho cô đọc${count > 1 && ' hết'}</button></p>`;
}

export const documentsPage = {
  grade() {
    const { hasCount, lackCount } = state.summary;
    return { value: `${hasCount}/${hasCount + lackCount}`, label: 'việc đã có' };
  },
  remark: (tone) => pageRemark('documents', tone),

  left() {
    const documents = latestDocuments(state.thesis);
    return html`
      <h2>Tài liệu</h2>
      <label class="dropzone"><span>Thả file vào đây, hoặc <u>chọn file trên máy</u></span>
        <small>${uploadHint()} Nhận Word, PowerPoint, PDF, LaTeX, bảng tính, ảnh, tối đa 100 MB mỗi file. Tải lại file cùng tên thì app giữ cả bản cũ.</small>
        <input type="file" multiple data-change="document.pick"></label>
      ${unreadPart()}
      <ul class="shelf">${documents.map(shelfRow)}</ul>
      ${aiLogPart()}`;
  },

  side() {
    const document = latestDocuments(state.thesis).find((each) => each.id === ui.selected);
    if (document) return documentPart(document);
    return html`<h2>Tài liệu dùng để làm gì?</h2>
      <p>Tải đề cương, báo cáo hay bản nháp lên. Cô đọc xong thì đánh dấu việc bạn đã làm được, kèm câu trích và số trang, rồi chỉ ra việc còn thiếu.</p>
      <p>Bấm vào một tài liệu để xem cô nói gì về nó, hoặc tự gắn nó vào một khối.</p>`;
  },

  actions: {
    'document.show': ({ data }) => showDocument(data.id),
    async 'document.pick'({ target }) {
      const ids = await uploadFiles(takeFiles(target));
      if (ids.length === 0) return;
      await showDocument(ids.at(-1));
      await readIfAllowed(ids);
    },
    'document.remove': async ({ data }) => {
      const everyVersion = data.every === 'yes';
      if (everyVersion) ui.selected = null;
      await act('document.remove', { documentId: data.id, everyVersion }, { done: 'Đã xóa khỏi danh sách.', undo: true });
    },
    'document.attach'({ data, target }) {
      const blockIds = [...target.closest('.checks').querySelectorAll('input:checked')].map((input) => input.value);
      return act('document.attach', { documentId: data.id, blockIds });
    },
    'document.title': ({ data }) => act('thesis.edit', { ...state.thesis, title: data.title }, { done: 'Đã đổi tên đề tài.', undo: true }),
    async 'document.guess'() {
      const { key, signs } = guessTemplate(ui.text.text);
      const { name, blocks } = TEMPLATES[key];
      await act('tower.replace', { blocks });
      say(signs.length ? `Đã dựng theo mẫu “${name}”, vì tài liệu nhắc tới ${signs.slice(0, 3).join(', ')}.` : `Tài liệu chưa rõ thuộc loại nào nên app dùng tạm mẫu “${name}”.`, { undo: true });
      location.hash = '#/tower';
    },
    'ai.export': exportAiLog,
  },
};
