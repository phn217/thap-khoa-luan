/** Trang Nhịp làm: đã làm đều tới đâu, ghi việc vừa làm, bấm giờ, ngày nghỉ và lời nhắc. */
import { HOLIDAYS } from '../../content/holidays.js';
import { VOICES } from '../../content/voices.js';
import { calendarFile } from '../../core/calendar.js';
import { shortDay } from '../../core/dates.js';
import { sessionsForGoal } from '../../core/forecast.js';
import { nagLine, pageRemark } from '../../core/mentor.js';
import { canWatch } from '../../storage/folders.js';
import { dayChart } from '../components/day-chart.js';
import { showNote } from '../components/note.js';
import { download } from '../components/open-file.js';
import { ruler } from '../components/ruler.js';
import { dayName, duration, number } from '../lib/format.js';
import { html } from '../lib/html.js';
import { act, changed, library, loadTraces, say, saveSettings, state } from '../state.js';

const RECENT = 5;
const SOURCES = { manual: 'bạn ghi', timer: 'bấm giờ', task: 'xong việc', upload: 'tải tài liệu', practice: 'phòng hỏi', git: 'Git', writing: 'file đang viết' };
const ui = { day: null, rest: 0 };

const entryRow = (item) => html`<li>${item.text} <small>${[item.minutes > 0 && duration(item.minutes), SOURCES[item.source]].filter(Boolean).join(', ')}</small>
  ${item.entryId && html`<button type="button" class="cross" data-click="log.remove" data-id="${item.entryId}" aria-label="Xóa dòng: ${item.text}">×</button>`}</li>`;

function diary({ days }) {
  const chosen = days.find((day) => day.day === ui.day);
  const shown = chosen ? [chosen] : days.filter((day) => day.items.length).toReversed().slice(0, RECENT);
  return html`
    <h3>${chosen ? `Ngày ${shortDay(chosen.day)}` : 'Nhật ký gần đây'}</h3>
    ${chosen && html`<p><button type="button" class="link" data-click="day.pick" data-day="${chosen.day}">Xem lại những ngày gần đây</button></p>`}
    ${shown.length === 0 && html`<p>Chưa có dòng nào. Ghi việc đầu tiên ở ô bên cạnh nhé.</p>`}
    ${chosen && chosen.items.length === 0 && html`<p>${chosen.off ? 'Ngày nghỉ có lý do.' : 'Không có dấu vết nào. Nhớ ra có làm gì thì ghi bù ở ô bên cạnh, nhớ chọn đúng ngày.'}</p>`}
    ${shown.filter((day) => day.items.length).map((day) => html`<section class="diary"><h4>${dayName(day.day, state.today)}</h4><ul>${day.items.map(entryRow)}</ul></section>`)}`;
}

const blockOptions = () => html`<option value="">Việc chung</option>${state.thesis.blocks.map((block) => html`<option value="${block.id}">${block.name}</option>`)}`;

const logForm = () => html`
  <h2>Ghi việc vừa làm</h2>
  <form class="stack" data-submit="log.add">
    <label>Bạn vừa làm gì?<input id="log-text" name="text" maxlength="200" required placeholder="Ví dụ: gán thêm 200 tin"></label>
    <div class="fields">
      <label>Mấy phút<input id="log-minutes" name="minutes" type="number" min="0" max="960" step="5" value="30" required></label>
      <label>Ngày<input id="log-day" name="on" type="date" max="${state.today}" value="${ui.day ?? state.today}" required></label>
    </div>
    <label>Cho khối<select id="log-block" name="blockId">${blockOptions()}</select></label>
    <div class="row"><button class="button">Ghi vào nhật ký</button></div>
    <p class="timers">Hoặc bấm giờ làm luôn: ${[15, 25, 45].map((minutes) => html`<button type="button" class="link" data-click="timer.start" data-minutes="${minutes}">${minutes} phút</button>`)}</p>
  </form>`;

const GOAL = 80;
/** Con số thấp thì phải nói luôn làm thế nào cho nó cao lên. */
function goalLine() {
  const { thesis, today } = state;
  const need = sessionsForGoal(thesis, today, GOAL);
  if (need === null) return `Từ giờ có làm cả bảy ngày mỗi tuần vẫn khó kịp. Bỏ bớt khối, hoặc bàn với thầy cô để lùi hạn.`;
  return `Muốn chắc trên ${GOAL}% thì từ giờ mỗi tuần làm đều ${need} buổi.`;
}

/** Chỉ hiện khi còn việc và còn ngày để làm. */
const restPart = () => state.summary.chance > 0 && state.summary.chance < 100 && html`
  <h3><label for="rest">${ui.rest ? `Nếu nghỉ thêm ${ui.rest} ngày thì khả năng kịp là ${state.summary.chanceAfter(ui.rest)}%` : 'Kéo thử xem nghỉ thêm vài ngày thì sao'}</label></h3>
  <input id="rest" type="range" min="0" max="28" value="${ui.rest}" data-input="rest.change">
  <p>${goalLine()}</p>`;

function offPart() {
  const { daysOff } = state.thesis;
  const holiday = HOLIDAYS.find(({ from, reason }) => from > state.today && from < state.thesis.dates.submit && !daysOff.some((off) => off.reason === reason));
  return html`<details id="off"><summary>Ngày nghỉ có lý do${daysOff.length > 0 && ` (${daysOff.length})`}</summary>
    <p>Ngày ốm, ngày thi, Tết khai ở đây thì không bị tính là lười, và được trừ ra khi tính khả năng nộp kịp.</p>
    ${daysOff.length > 0 && html`<ul class="plain">${daysOff.map((off) => html`<li>${off.reason}, ${shortDay(off.from)}${off.to !== off.from && ` tới ${shortDay(off.to)}`}
      <button type="button" class="cross" data-click="off.remove" data-id="${off.id}" aria-label="Bỏ ngày nghỉ: ${off.reason}">×</button></li>`)}</ul>`}
    ${holiday && html`<p><button type="button" class="link" data-click="off.holiday" data-from="${holiday.from}" data-to="${holiday.to}" data-reason="${holiday.reason}">Thêm ${holiday.reason}, ${shortDay(holiday.from)} tới ${shortDay(holiday.to)}</button></p>`}
    <form class="stack" data-submit="off.add">
      <div class="fields">
        <label>Từ ngày<input id="off-from" name="from" type="date" value="${state.today}" required></label>
        <label>Tới ngày<input id="off-to" name="to" type="date" value="${state.today}"></label>
      </div>
      <label>Lý do<input id="off-reason" name="reason" maxlength="80" required placeholder="Ví dụ: thi cuối kỳ"></label>
      <div class="row"><button class="link">Thêm ngày nghỉ</button></div>
    </form></details>`;
}

function watchPart() {
  const { watchFolder } = state.thesis;
  const { git, writing, problem, needsYes } = state.seen;
  const reading = watchFolder && !problem && !needsYes;
  return html`<details id="watch"><summary>Tự đọc tiến độ trên máy${reading && ' (đang bật)'}</summary>
    <p>Chọn thư mục bạn đang viết khóa luận. Có commit Git hay sửa file Word, LaTeX, PowerPoint là app tự ghi vào nhịp làm. App chỉ đọc, không gửi đi đâu. Google Docs và Overleaf thì app không đọc được.</p>
    ${!canWatch() && html`<p>Trình duyệt này chưa cho đọc thư mục. Muốn dùng thì mở app bằng Chrome hoặc Edge trên máy tính.</p>`}
    ${problem && html`<p class="wrong">${problem}</p>`}
    ${needsYes && html`<p>Mỗi lần mở lại trang, trình duyệt cần bạn đồng ý cho đọc thư mục “${watchFolder}”. <button type="button" class="link" data-click="watch.allow">Cho đọc tiếp</button></p>`}
    ${reading && html`<dl class="pairs">
      <dt>Thư mục</dt><dd>${watchFolder}</dd>
      <dt>Git</dt><dd>${git ? `${git.days} ngày có commit trong 60 ngày${git.last ? `, lần cuối ${shortDay(git.last)}` : ''}` : 'Thư mục này chưa dùng Git'}</dd>
      <dt>File viết</dt><dd>${writing ? `${number(writing.words)} chữ trong ${writing.count} file, sửa lần cuối ${shortDay(writing.last)}` : 'Chưa thấy file nào'}</dd></dl>`}
    ${canWatch() && html`<div class="row"><button type="button" class="${watchFolder ? 'link' : 'button'}" data-click="watch.choose">${watchFolder ? 'Chọn thư mục khác' : 'Chọn thư mục'}</button>
      ${watchFolder && html`<button type="button" class="link" data-click="watch.stop">Thôi theo dõi</button>`}</div>`}
  </details>`;
}

function remindPart() {
  const { voice, remindAfter, remindAt } = state.settings;
  return html`<details id="remind"><summary>Lời nhắc</summary>
    <fieldset><legend>Giọng của cô</legend><div class="choices">${Object.entries(VOICES).map(([key, { name }]) => html`<label><input type="radio" name="voice" value="${key}" data-change="remind.voice" data-key="voice-${key}" ${voice === key && 'checked'}>${name}</label>`)}</div></fieldset>
    <form class="stack" data-submit="remind.after">
      <label>Bỏ trống mấy ngày thì cô nhắc khi bạn mở app<input id="remind-after" name="remindAfter" type="number" min="1" max="14" value="${remindAfter}" required></label>
      <div class="row"><button class="link">Lưu</button><button type="button" class="link" data-click="remind.try">Xem cô nhắc thử</button></div>
    </form>
    <h3>Nhắc cả khi không mở app</h3>
    <p>Trang web đang tắt thì không tự gọi bạn được. App đưa một file lịch, bạn mở nó trên điện thoại hoặc đưa vào Google Lịch, tới giờ lịch sẽ nhắc mỗi ngày cho tới ngày nộp.</p>
    <form class="stack" data-submit="remind.calendar">
      <label>Giờ nhắc<input id="remind-at" name="remindAt" type="time" value="${remindAt}" required></label>
      <div class="row"><button class="button">Tải file lịch</button></div>
    </form>
  </details>`;
}

export const rhythmPage = {
  grade: () => (ui.rest && state.summary.chance ? { value: `${state.summary.chanceAfter(ui.rest)}%`, label: `nếu nghỉ thêm ${ui.rest} ngày` } : null),
  remark: (tone) => pageRemark('rhythm', tone),

  left: () => html`
    <h2>28 ngày qua, có làm ${state.summary.rhythm.active} ngày</h2>
    ${dayChart(state.summary.rhythm, ui.day)}
    ${ruler(state.summary, state.thesis.daysOff)}
    ${diary(state.summary.rhythm)}`,

  side: () => html`${logForm()}${restPart()}${offPart()}${watchPart()}${remindPart()}`,

  actions: {
    'day.pick'({ data }) {
      ui.day = ui.day === data.day ? null : data.day;
      changed();
    },
    'rest.change'({ target }) {
      ui.rest = Number(target.value);
      changed();
    },
    'log.add': ({ values, form }) => act('log.add', values, { form, done: 'Đã ghi vào nhật ký.', undo: true }),
    'log.remove': ({ data }) => act('log.remove', { entryId: data.id }, { done: 'Đã xóa một dòng nhật ký.', undo: true }),
    'off.add': ({ values, form }) => act('dayOff.add', values, { form, done: 'Đã ghi ngày nghỉ.', undo: true }),
    'off.holiday': ({ data }) => act('dayOff.add', { from: data.from, to: data.to, reason: data.reason }, { done: `Đã thêm ${data.reason}.`, undo: true }),
    'off.remove': ({ data }) => act('dayOff.remove', { id: data.id }, { done: 'Đã bỏ ngày nghỉ.', undo: true }),
    async 'watch.choose'() {
      const folder = await library.folders.choose(state.thesis.id);
      if (!folder) return;
      await act('thesis.watch', { folder: folder.name });
      await loadTraces();
    },
    async 'watch.allow'() {
      if (await library.folders.allow(state.thesis.id)) await loadTraces();
    },
    async 'watch.stop'() {
      await library.folders.forget(state.thesis.id);
      await act('thesis.watch', { folder: '' }, { done: 'App không theo dõi thư mục đó nữa.' });
      await loadTraces();
    },
    'remind.voice': ({ target }) => saveSettings({ voice: target.value }),
    async 'remind.after'({ values }) {
      await saveSettings(values);
      say(`Được. Bỏ trống ${values.remindAfter} ngày là cô nhắc.`);
    },
    async 'remind.calendar'({ values }) {
      const { id, dates } = state.thesis;
      if (dates.submit <= state.today) throw new Error('Đã tới ngày nộp quyển nên không cần lịch nhắc nữa.');
      await saveSettings(values);
      const link = `${location.origin}${location.pathname}`;
      const file = calendarFile({ id, today: state.today, until: dates.submit, at: values.remindAt, link });
      download(new Blob([file], { type: 'text/calendar' }), 'Nhac lam khoa luan.ics');
      say('Đã tải file lịch. Mở nó ra rồi bấm thêm vào lịch là xong.');
    },
    'remind.try': showNag,
  },
};

/** Tờ giấy nhắc ở góc màn hình. */
export function showNag() {
  const urgent = state.summary.steps[0]?.block.id ?? '';
  showNote(nagLine(state.summary, state.settings.voice), [
    { label: 'Làm 15 phút thôi', click: 'nag.work', data: { minutes: 15, block: urgent } },
    { label: 'Hôm nay nghỉ có lý do', click: 'nag.off' },
  ]);
}
