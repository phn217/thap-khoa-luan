/** Khởi động app: đọc dữ liệu, chọn trang, vẽ, và chuyển mỗi cú bấm tới đúng hàm xử lý. */
import { READING_REMARK } from '../content/voices.js';
import { reminderFor } from '../core/reminder.js';
import { assistantActions } from './components/assistant.js';
import { connectActions } from './components/connect.js';
import { copyActions } from './components/copies.js';
import { closeDialog, dialogActions, isDialogOpen, openDialog } from './components/dialog.js';
import { uploadFiles, watchDrops } from './components/files.js';
import { footer } from './components/footer.js';
import { commonGrade } from './components/grade.js';
import { noteActions } from './components/note.js';
import { fileActions } from './components/open-file.js';
import { isReading, onRead, readIfAllowed, readerActions } from './components/reader.js';
import { thesisFormActions } from './components/thesis-form.js';
import { drawTimer, resumeTimer, timerActions } from './components/timer.js';
import { createTowerView } from './components/tower-view.js';
import { fill, html } from './lib/html.js';
import { documentsPage, showDocument } from './pages/documents.js';
import { practicePage } from './pages/practice.js';
import { rhythmPage, showNag } from './pages/rhythm.js';
import { startPage } from './pages/start.js';
import { pickBlock, towerPage } from './pages/tower.js';
import { act, hush, library, loadHome, onChange, openThesis, receive, say, set, state, undo } from './state.js';

const PAGES = { start: startPage, tower: towerPage, rhythm: rhythmPage, documents: documentsPage, practice: practicePage };
const NAV = { tower: 'Tháp', rhythm: 'Nhịp làm', documents: 'Tài liệu', practice: 'Phòng hỏi' };
const REFRESH_AFTER = 5 * 60_000;

const $ = (id) => document.getElementById(id);
const pageNow = () => PAGES[state.page];

/* ---------- vẽ ---------- */

const towerView = createTowerView($('tower').querySelector('.stage'), (id) => pageNow().onPick?.(id));
let justRead = false; // cô vừa đọc xong thì lần vẽ tới cho các khối xếp lại từ nền lên
onRead(() => (justRead = true));

const masthead = () => html`
  <div><h1><a href="#/start">Tháp Khóa Luận</a></h1>
  ${state.thesis && html`<p><button type="button" class="title" data-click="thesis.open" title="Sửa tên đề tài và các ngày">${state.thesis.title}</button> <a href="#/start">Đề tài khác</a></p>`}</div>
  ${state.thesis && html`<nav aria-label="Các phần">${Object.entries(NAV).map(([page, name]) => html`<a href="#/${page}" ${page === state.page && html`aria-current="page"`}>${name}</a>`)}</nav>`}`;

function gradeSheet(page) {
  const { voice, remindAfter } = state.settings;
  const tone = { summary: state.summary, thesis: state.thesis, voice, remindAfter };
  const { value, label } = page.grade?.() ?? commonGrade(state);
  return html`<div><span>Điểm</span><strong>${value}</strong><small>${label}</small></div><div><span>Lời phê</span><p>${isReading() && page !== practicePage ? READING_REMARK : page.remark(tone)}</p></div>`;
}

const waitingPart = (text) => html`<div class="message"><p>${text}</p></div>`;
const messagePart = ({ text, undo: canUndo, tone }) => html`<div class="message ${tone}"><p>${text}</p>
  <div>${canUndo && html`<button type="button" class="link" data-click="message.undo">Hoàn tác</button>`}
  <button type="button" class="cross" data-click="message.close" aria-label="Đóng">×</button></div></div>`;

let drawnPage = null;

function draw() {
  if (!state.today) return; // chưa đọc xong dữ liệu
  const page = pageNow();
  const fresh = page !== drawnPage;
  drawnPage = page;
  if (state.thesis) practicePage.check();
  document.body.dataset.page = state.page;
  fill($('masthead'), masthead());
  fill($('sheet'), gradeSheet(page));

  const tower = state.thesis && page.tower?.();
  $('tower').hidden = !tower;
  if (tower) {
    towerView.draw({ thesis: state.thesis, blocks: state.summary.blocks, cracks: state.summary.cracks, ...tower });
    if (justRead) towerView.stack();
    justRead = false;
  }
  fill($('left'), page.left?.(), { fresh });
  fill($('side'), page.side(), { fresh });
  fill($('footer'), footer());
  const words = html`${state.waiting && waitingPart(state.waiting)}${state.message && messagePart(state.message)}`;
  fill($('message'), !isDialogOpen() && words);
  fill($('dialog-message'), isDialogOpen() && words);
  drawTimer();
}

/* ---------- thao tác ---------- */

const actions = {
  ...dialogActions,
  ...noteActions,
  ...timerActions,
  ...thesisFormActions,
  ...assistantActions,
  ...connectActions,
  ...copyActions,
  ...fileActions,
  ...readerActions,
  ...Object.assign({}, ...Object.values(PAGES).map((page) => page.actions)),

  'message.undo': undo,
  'message.close': hush,

  'nag.work'({ data }) {
    actions['timer.start']({ data });
    if (data.block) pickBlock(data.block);
    location.hash = '#/tower';
  },
  'nag.off': () =>
    openDialog('Hôm nay nghỉ', html`<form class="stack" data-submit="nag.save"><label>Lý do<input name="reason" maxlength="80" required placeholder="Ví dụ: ốm, thi, về quê"></label>
      <div class="row"><button class="button">Ghi ngày nghỉ</button></div></form>`),
  async 'nag.save'({ values }) {
    await act('dayOff.add', { from: state.today, reason: values.reason }, { done: 'Ghi nhận. Nghỉ có lý do thì cô không tính là lười.', undo: true });
    closeDialog();
  },
};

const running = new Set(); // nút nào đang làm việc thì bấm thêm lần nữa không có tác dụng

async function perform(kind, name, context) {
  const key = name + JSON.stringify(context.data);
  const once = kind === 'click' || kind === 'submit';
  if (once && running.has(key)) return;
  running.add(key);
  try {
    await actions[name](context);
  } catch (error) {
    fail(error);
    // Dấu tích chưa lưu được thì trả về như cũ, để màn hình không nói khác dữ liệu.
    if (context.target.matches('input:is([type="checkbox"], [type="radio"])')) context.target.checked = context.target.defaultChecked;
  } finally {
    running.delete(key);
  }
}

function fail(error) {
  console.error(error);
  say(error.message, { tone: 'error' });
}

for (const kind of ['click', 'submit', 'change', 'input']) {
  document.addEventListener(kind, (event) => {
    const target = event.target.closest?.(`[data-${kind}]`);
    if (!target || target.disabled) return;
    if (kind === 'submit') event.preventDefault();
    const form = target.matches('form') ? target : target.form;
    const fields = form ? new FormData(form) : null;
    perform(kind, target.dataset[kind], {
      target,
      form,
      data: { ...target.dataset },
      values: fields && Object.fromEntries(fields),
      list: (field) => fields.getAll(field),
    });
  });
}

/** Thả file lên một khối thì gắn vào khối đó, thả chỗ khác thì cất vào Tài liệu. Cất xong thì cô đọc. */
async function store(files, blockId) {
  if (pageNow().onFiles) return pageNow().onFiles(files);
  const ids = await uploadFiles(files, blockId ? [blockId] : []);
  if (blockId) pickBlock(blockId);
  else {
    location.hash = '#/documents';
    await showDocument(ids.at(-1));
  }
  await readIfAllowed(ids);
}

watchDrops((files, blockId) => store(files, blockId).catch(fail));

/* ---------- chuyển trang và khởi động ---------- */

function route() {
  const wanted = location.hash.slice(2);
  const page = Object.hasOwn(PAGES, wanted) && (state.thesis || wanted === 'start') ? wanted : state.thesis ? 'tower' : 'start';
  if (page !== state.page) scrollTo(0, 0);
  set({ page });
  if (page === 'start' && state.thesis) loadHome().catch(fail); // đề tài đang mở có thể vừa đổi
  maybeNag();
}

/** Cô nhắc trong app tối đa mỗi ngày một lần. */
function maybeNag() {
  const key = `thap-nagged-${state.today}`;
  if (!state.thesis || localStorage.getItem(key) || !reminderFor(state.thesis, state.summary, state.settings)) return;
  localStorage.setItem(key, 'yes');
  showNag();
}

let refreshedAt = Date.now();
/** Quay lại trang thì đọc lại, vì có thể vừa sửa ở thẻ khác. Đi lâu thì đọc cả ngày mới, bản Word và Git mới. */
async function refresh() {
  if (document.hidden) return;
  if (Date.now() - refreshedAt < REFRESH_AFTER) return state.thesis && receive(await library.open(state.thesis.id));
  refreshedAt = Date.now();
  await loadHome();
  if (state.thesis) await openThesis(state.thesis.id);
}

async function start() {
  onChange(draw);
  await loadHome();
  await library.tidyUp();
  if (state.settings.currentId) await openThesis(state.settings.currentId);
  route();
  addEventListener('hashchange', route);
  document.addEventListener('visibilitychange', () => refresh().catch(fail));
  resumeTimer();
  if (state.theses.length) await navigator.storage?.persist?.(); // xin trình duyệt đừng tự dọn dữ liệu khi máy đầy
}

start().catch((error) => {
  state.today ||= 'chưa rõ';
  $('side').textContent = error.message;
});
