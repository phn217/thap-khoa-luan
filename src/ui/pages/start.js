/** Trang đầu: các đề tài đang có, tạo đề tài mới, hoặc xem đề tài ví dụ. */
import { TEMPLATES, guessTemplate } from '../../content/templates.js';
import { closeDialog, openDialog } from '../components/dialog.js';
import { uploadFiles } from '../components/files.js';
import { readDocuments, readIfAllowed } from '../components/reader.js';
import { thesisFields, thesisValues } from '../components/thesis-form.js';
import { longDay } from '../lib/format.js';
import { html } from '../lib/html.js';
import { act, changed, library, loadHome, openThesis, say, set, state } from '../state.js';

const FROM_FILE = 'file';
/** Lời của cô khi chưa có đề tài, có một, và có nhiều đề tài. */
const REMARKS = [
  'Chào em. Em định làm đề tài gì, bao giờ nộp? Nói cô nghe trước đã.',
  'Còn phân vân đề tài thì thêm một cái nữa vào đây, đặt cạnh nhau mà so.',
  'Cái nào nền chắc hơn, cái nào kịp hơn? Nhìn hai con số đó rồi hãy chọn.',
];
const ui = { file: '' }; // tên file vừa chọn

function standing({ submit, chance, hasCount, lackCount, blocks, urgent }) {
  const date = `Nộp ${longDay(submit)}${chance === null ? '' : `, khả năng kịp ${chance}%`}.`;
  if (blocks === 1) return `${date} Tháp chưa có khối nào.`;
  return `${date} Đã có ${hasCount} việc, còn thiếu ${lackCount} việc.${urgent ? ` Gấp nhất: ${urgent}.` : ''}`;
}

const thesisRow = (thesis) => html`<li>
  <button type="button" data-click="start.open" data-id="${thesis.id}"><b>${thesis.title}</b><small>${standing(thesis)}</small></button>
  <button type="button" class="cross" data-click="start.remove" data-id="${thesis.id}" aria-label="Bỏ đề tài ${thesis.title}">×</button></li>`;

const removedPart = () => state.removed.length > 0 && html`<details id="removed"><summary>Đề tài đã bỏ (${state.removed.length})</summary>
  <p>App giữ lại 30 ngày rồi mới xóa hẳn.</p>
  <ul class="plain">${state.removed.map(({ id, title }) => html`<li>${title}
    <button type="button" class="link" data-click="start.restore" data-id="${id}">Lấy lại</button>
    <button type="button" class="link" data-click="start.erase" data-id="${id}">Xóa hẳn</button></li>`)}</ul></details>`;

const fromFileHint = () => (state.ai ? 'Cô đọc rồi dựng tháp đúng theo đề tài của bạn.' : 'App chọn mẫu gần nhất. Nối AI rồi thì cô đọc và viết lại cho đúng đề tài.');

const templateChoices = () => html`<fieldset><legend>Dựng tháp từ đâu?</legend><div class="templates">
  <label><input type="radio" name="template" value="${FROM_FILE}" checked><span><b>Đề cương hoặc báo cáo có sẵn</b> ${fromFileHint()}</span></label>
  ${Object.entries(TEMPLATES).map(([key, { name, hint }]) => html`<label><input type="radio" name="template" value="${key}"><span><b>${name}</b> ${hint}.</span></label>`)}
  <label><input type="radio" name="template" value="empty"><span><b>Tháp trống</b> Tự đặt từng khối.</span></label></div></fieldset>
  <label class="dropzone outline"><span>${ui.file || html`Thả file vào đây, hoặc <u>chọn file trên máy</u>`}</span><small>Word, PowerPoint, PDF, LaTeX hoặc văn bản</small>
    <input id="start-file" name="file" type="file" accept=".docx,.pptx,.pdf,.tex,.txt,.md" data-change="start.file"></label>`;

/** Chưa nối AI thì đoán loại khóa luận từ các từ trong tài liệu rồi dùng mẫu của loại đó. Trả về câu báo kết quả. */
async function buildFromTemplate(documentId) {
  const text = await library.text(state.thesis.id, documentId);
  if (!text) return 'Đã cất tài liệu, nhưng app không đọc được chữ trong đó. Bạn chọn một mẫu hoặc tự đặt khối nhé.';
  const { key } = guessTemplate(text);
  await act('tower.replace', { blocks: TEMPLATES[key].blocks });
  return `App đã dựng tạm tháp theo mẫu “${TEMPLATES[key].name}”.`;
}

async function buildFromFile(file) {
  const ids = await uploadFiles([file]);
  if (!state.ai) {
    const built = await buildFromTemplate(ids[0]);
    await readIfAllowed(ids);
    return say(built); // hộp mời nối AI đang mở thì câu này hiện trong hộp
  }
  try {
    await readDocuments(ids);
  } catch (error) {
    await buildFromTemplate(ids[0]); // AI bận thì vẫn có tháp mẫu để làm tiếp
    throw error;
  }
}

export const startPage = {
  grade: () => ({ value: state.theses.length || 'Mới', label: state.theses.length ? 'đề tài đang có' : 'chưa có đề tài nào' }),
  remark: () => REMARKS[Math.min(state.theses.length, 2)],

  left: () => html`
    ${state.theses.length > 0 && html`<h2>Đề tài của bạn</h2><ul class="shelf theses">${state.theses.map(thesisRow)}</ul>`}
    ${removedPart()}
    <h2>${state.theses.length ? 'Thêm đề tài để so sánh' : 'Bắt đầu với đề tài của bạn'}</h2>
    <form class="stack" data-submit="start.create">${thesisFields(null)}${templateChoices()}
      <div class="row"><button class="button">Tạo đề tài</button></div></form>`,

  side: () => html`
    <h2>Muốn xem thử trước?</h2>
    <p>Mở một đề tài ví dụ đã làm dở: có tháp, có tài liệu, có mấy tuần nhật ký và bảy ngày bỏ trống. Bấm thoải mái, xem xong bỏ đi cũng được.</p>
    <div class="row"><button type="button" class="button" data-click="start.sample">Mở đề tài ví dụ</button></div>
    <h3>App này làm gì?</h3>
    <p><b>Tháp.</b> Mỗi khối là một điều phải đúng. Tải tài liệu lên thì cô đọc, đánh dấu việc đã có và chỉ ra việc còn thiếu.</p>
    <p><b>Nhịp làm.</b> Ghi việc, bấm giờ, đọc Git và Word trong thư mục của bạn. Nghỉ lâu quá thì cô nhắc.</p>
    <p><b>Tài liệu.</b> Giữ từng bản, gắn làm bằng chứng cho khối.</p>
    <p><b>Phòng hỏi.</b> Cô Hạnh hỏi từ dễ tới khó và giải thích chỗ chưa hiểu.</p>
    <h3>Đã dùng ở máy khác?</h3>
    <p>Sang máy đó bấm “Lưu bản sao”, chép file về đây rồi bấm “Mở bản sao” ở cuối trang.</p>`,

  /** Thả file ở đâu trên trang này cũng là đưa file vào ô chọn. */
  onFiles(files) {
    const chooser = document.querySelector('#start-file');
    chooser.form.elements.template.value = FROM_FILE;
    chooser.files = files;
    chooser.dispatchEvent(new Event('change', { bubbles: true }));
  },

  actions: {
    'start.file'({ target }) {
      ui.file = target.files[0]?.name ?? '';
      changed();
    },
    async 'start.open'({ data }) {
      await openThesis(data.id);
      location.hash = '#/tower';
    },
    async 'start.sample'() {
      const { id } = await library.createSample();
      await loadHome();
      await openThesis(id);
      location.hash = '#/tower';
    },
    async 'start.create'({ values, form }) {
      const fromFile = values.template === FROM_FILE;
      if (fromFile && !values.file.size) throw new Error('Bạn chọn file đề cương hoặc báo cáo, hoặc chọn một mẫu có sẵn.');
      const { id } = await library.create({ ...thesisValues(values), template: values.template });
      ui.file = '';
      form.reset();
      await loadHome();
      await openThesis(id);
      location.hash = '#/tower';
      if (fromFile) await buildFromFile(values.file);
    },
    async 'start.remove'({ data }) {
      await library.remove(data.id);
      if (state.thesis?.id === data.id) set({ thesis: null, summary: null });
      await loadHome();
      say('Đã bỏ đề tài. Đổi ý thì mở “Đề tài đã bỏ” để lấy lại.');
    },
    async 'start.restore'({ data }) {
      await library.restore(data.id);
      await loadHome();
      say('Đã lấy lại đề tài.');
    },
    'start.erase'({ data }) {
      const { title } = state.removed.find(({ id }) => id === data.id);
      openDialog('Xóa hẳn?', html`<p>Xóa “${title}” cùng mọi tài liệu đã tải lên trong đó. Xóa rồi thì không lấy lại được, trừ khi bạn có bản sao trên máy.</p>
        <div class="row"><button type="button" class="button" data-click="start.erase-now" data-id="${data.id}">Xóa hẳn</button><button type="button" class="link" data-click="dialog.close">Giữ lại</button></div>`);
    },
    async 'start.erase-now'({ data }) {
      await library.purge(data.id);
      await loadHome();
      closeDialog();
      say('Đã xóa hẳn.');
    },
  },
};
