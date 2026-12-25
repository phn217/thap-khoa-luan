/** Trạng thái của cả app. Mỗi lần đổi thì gọi các hàm vẽ đã đăng ký. */
import { savedConnection } from '../assistant/connection.js';
import { dayOf } from '../core/dates.js';
import { summarize } from '../core/summary.js';
import { readText } from '../readers/text.js';
import { createLibrary } from '../storage/library.js';
import { openShelf } from '../storage/shelf.js';

export const library = createLibrary(openShelf(), { readText });

const NOTHING_SEEN = { traces: [], git: null, writing: null, problem: '' };

export const state = {
  page: 'start',
  today: '',
  settings: {},
  theses: [],
  removed: [], // đề tài đã bỏ, còn lấy lại được trong 30 ngày
  thesis: null,
  seen: NOTHING_SEEN, // dấu vết Git và Word trong thư mục đang theo dõi
  summary: null,
  ai: savedConnection(), // { key, models } hoặc null khi chưa nối AI
  reading: [], // id những tài liệu cô đang đọc hoặc đang chờ đọc
  waiting: null, // việc đang chạy lâu, ví dụ 'Cô đang đọc de-cuong.docx'
  message: null, // { text, undo, tone }
};

const listeners = new Set();
export const onChange = (listener) => listeners.add(listener);
export const changed = () => listeners.forEach((listener) => listener());

/** Sửa trạng thái rồi vẽ lại. */
export function set(changes) {
  Object.assign(state, changes);
  if (state.thesis && ('thesis' in changes || 'seen' in changes || 'today' in changes)) {
    state.summary = summarize(state.thesis, state.seen.traces, state.today);
  }
  changed();
}

const READING = 80; // mili giây để đọc một chữ cái
let hiding;

export function hush() {
  clearTimeout(hiding);
  set({ message: null });
}

/** Báo một câu ở góc màn hình. `undo` là true thì kèm nút Hoàn tác bước vừa làm, hoặc đưa hàm hoàn tác riêng. */
export function say(text, { undo = false, tone = 'calm' } = {}) {
  clearTimeout(hiding);
  set({ message: { text, undo, tone } });
  hiding = setTimeout(hush, Math.max(undo || tone === 'error' ? 12_000 : 5000, text.length * READING));
}

/** Trong lúc `work` chưa xong thì hiện một dòng chờ có đếm giây. Xong nhanh quá thì khỏi hiện. */
export async function waitFor(text, work) {
  const since = Date.now();
  const show = () => set({ waiting: `${text}. Đã ${Math.round((Date.now() - since) / 1000)} giây.` });
  const first = setTimeout(show, 400);
  const ticking = setInterval(show, 1000);
  try {
    return await work;
  } finally {
    clearTimeout(first);
    clearInterval(ticking);
    set({ waiting: null });
  }
}

export async function loadHome() {
  set(await library.home());
}

/** Nhận bản mới của khóa luận. Trong lúc chờ mà đã chuyển sang đề tài khác thì bỏ qua, để không đè nhầm. */
export function receive(thesis) {
  const current = state.thesis?.id === thesis.id;
  if (current) set({ thesis });
  return current;
}

/** Đọc thư mục có thể mất vài giây nên chạy sau, không bắt trang phải chờ. */
export async function loadTraces() {
  const { id, watchFolder } = state.thesis;
  const seen = watchFolder ? await library.folders.traces(id, state.today) : NOTHING_SEEN;
  if (state.thesis?.id === id) set({ seen });
}

export async function openThesis(id) {
  set({ today: dayOf(), thesis: await library.open(id), seen: NOTHING_SEEN, message: null });
  if (state.settings.currentId !== id) await saveSettings({ currentId: id });
  await loadTraces();
}

/** Làm một thao tác trên khóa luận đang mở. `form` thì được xóa trắng khi lưu xong. */
export async function act(type, payload, { form, done, undo = false } = {}) {
  const { thesis, result } = await library.act(state.thesis.id, type, payload);
  form?.reset();
  receive(thesis);
  if (done) say(done, { undo });
  else hush();
  return result;
}

export async function undo() {
  const { undo: own } = state.message;
  if (typeof own === 'function') await own();
  else receive(await library.undo(state.thesis.id));
  say('Đã trả lại như trước.');
}

export async function saveSettings(changes) {
  set({ settings: await library.settings.change(changes) });
}
