/**
 * Bấm giờ làm việc. Hết giờ thì tự ghi vào nhật ký.
 * Giờ bắt đầu được nhớ trong trình duyệt nên đổi trang hay tải lại vẫn chạy tiếp.
 */
import { clock, duration } from '../lib/format.js';
import { fill, html } from '../lib/html.js';
import { act, state } from '../state.js';
import { showNote } from './note.js';

const KEY = 'thap-timer';
const place = document.querySelector('#timer');
const TITLE = document.title;

const read = () => JSON.parse(localStorage.getItem(KEY) ?? 'null');
const leftOf = (timer) => (timer.startedAt + timer.minutes * 60_000 - Date.now()) / 1000;
const nameOf = (blockId) => state.thesis?.blocks.find((block) => block.id === blockId)?.name;

function clear() {
  localStorage.removeItem(KEY);
  document.title = TITLE;
  drawTimer();
}

/** Tiếng chuông nhỏ, khỏi cần file âm thanh. */
function ring() {
  const audio = new AudioContext();
  for (const [start, pitch] of [[0, 880], [0.25, 660]]) {
    const sound = audio.createOscillator();
    const volume = audio.createGain();
    sound.frequency.value = pitch;
    volume.gain.setValueAtTime(0.15, audio.currentTime + start);
    volume.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + start + 0.9);
    sound.connect(volume).connect(audio.destination);
    sound.start(audio.currentTime + start);
    sound.stop(audio.currentTime + start + 1);
  }
}

const save = ({ text, blockId }, minutes) => act('log.add', { text, blockId, minutes, source: 'timer' });

async function finish(timer) {
  clear();
  await save(timer, timer.minutes);
  ring();
  showNote(`Hết ${timer.minutes} phút, cô ghi vào nhật ký rồi. Đứng dậy đi lại một chút đi em.`, [
    { label: 'Làm thêm một hiệp', click: 'timer.start', data: { minutes: timer.minutes, block: timer.blockId ?? '' } },
    { label: 'Nghỉ', click: 'note.close' },
  ]);
}

function tick() {
  const timer = read();
  if (!timer || timer.thesisId !== state.thesis?.id) return;
  const left = leftOf(timer);
  if (left <= 0) return finish(timer);
  place.querySelector('time').textContent = clock(left);
  document.title = `${clock(left)} ${TITLE}`;
}

export function drawTimer() {
  const timer = read();
  const running = timer && timer.thesisId === state.thesis?.id;
  place.hidden = !running;
  if (!running) return;
  fill(place, html`<time>${clock(Math.max(0, leftOf(timer)))}</time><span>${timer.text}</span>
    <button type="button" class="link" data-click="timer.stop">Dừng và ghi lại</button>
    <button type="button" class="link" data-click="timer.cancel">Bỏ</button>`);
}

/** Đóng trang giữa chừng thì app không biết bạn có làm tiếp không, nên hỏi lại thay vì tự ghi. */
export function resumeTimer() {
  const timer = read();
  if (timer?.thesisId === state.thesis?.id && timer && leftOf(timer) < -30) {
    localStorage.removeItem(KEY);
    showNote(`Lần trước em bấm giờ ${timer.minutes} phút rồi đóng trang. Có làm hết không?`, [
      { label: 'Có, ghi lại', click: 'timer.confirm', data: { minutes: timer.minutes, block: timer.blockId ?? '', text: timer.text } },
      { label: 'Không, bỏ qua', click: 'note.close' },
    ]);
  }
  drawTimer();
  setInterval(tick, 1000);
}

export const timerActions = {
  /** Bấm từ ô ghi việc thì lấy luôn tên việc và khối đang điền ở đó. */
  'timer.start'({ data, values, form }) {
    const blockId = data.block || values?.blockId || null;
    const text = values?.text.trim() || (blockId ? `Làm “${nameOf(blockId)}”` : 'Làm khóa luận');
    const timer = { thesisId: state.thesis.id, minutes: Number(data.minutes), blockId, text, startedAt: Date.now() };
    localStorage.setItem(KEY, JSON.stringify(timer));
    form?.reset();
    drawTimer();
  },
  async 'timer.stop'() {
    const timer = read();
    const minutes = Math.round(timer.minutes - leftOf(timer) / 60);
    clear();
    if (minutes >= 1) await act('log.add', { text: timer.text, blockId: timer.blockId, minutes, source: 'timer' }, { done: `Đã ghi ${duration(minutes)} vào nhật ký.`, undo: true });
  },
  'timer.cancel': clear,
  'timer.confirm': ({ data }) => save({ text: data.text, blockId: data.block || null }, Number(data.minutes)),
};
