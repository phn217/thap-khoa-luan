/** Lưu bản sao về máy, mở bản sao từ máy khác, và quay về bản lưu của một ngày trước. */
import { shortDay } from '../../core/dates.js';
import { html } from '../lib/html.js';
import { library, loadHome, openThesis, receive, say, state, waitFor } from '../state.js';
import { closeDialog, openDialog } from './dialog.js';
import { download } from './open-file.js';

let waiting = null; // { backup, clashes } bản sao đang chờ bạn đồng ý

async function giveBack(replaced) {
  await Promise.all(replaced.map(({ id }) => library.undo(id)));
  await loadHome();
  await openThesis(state.thesis.id);
}

async function bringIn({ backup, clashes }) {
  const id = await waitFor('Đang mở bản sao', library.bringIn(backup));
  waiting = null;
  await loadHome();
  closeDialog();
  if (id) await openThesis(id);
  location.hash = id ? '#/tower' : '#/start';
  say(`Đã mở bản sao, gồm ${backup.theses.length} đề tài.`, { undo: clashes.length > 0 && (() => giveBack(clashes)) });
}

/** Đề tài nào đang có ở đây thì hỏi trước khi thay. */
async function openCopy(file) {
  waiting = await library.inspectBackup(file);
  const { backup, clashes } = waiting;
  if (clashes.length === 0) return bringIn(waiting);
  openDialog('Thay bản đang có?', html`<p>Bản sao ${backup.savedOn ? `ngày ${shortDay(backup.savedOn)} ` : ''}có đề tài trùng với trình duyệt này: ${clashes.map(({ title }) => `“${title}”`).join(', ')}.</p>
    <p>Mở bản sao thì những thay đổi mới hơn ở đây bị thay. Mở nhầm thì bấm “Hoàn tác” ngay sau đó.</p>
    <div class="row"><button type="button" class="button" data-click="copy.bring">Thay bằng bản sao</button><button type="button" class="link" data-click="dialog.close">Giữ bản ở đây</button></div>`);
}

export const copyActions = {
  async 'copy.save'() {
    const blob = await waitFor('Đang gói bản sao', library.pack());
    download(blob, `Thap Khoa Luan ${state.today}.zip`);
    await loadHome();
    say('Đã tải bản sao về máy. Sang máy khác thì mở trang này rồi bấm “Mở bản sao”.');
  },
  async 'copy.pick'({ target }) {
    const [file] = target.files;
    target.value = '';
    if (file) await openCopy(file);
  },
  'copy.bring': () => bringIn(waiting),

  async 'history.open'() {
    const days = await library.history(state.thesis.id);
    openDialog('Quay về bản cũ', html`<p>Mỗi ngày có sửa, app giữ lại bản trước lần sửa đầu tiên, trong 14 ngày gần nhất. Tài liệu đã tải lên thì vẫn còn đủ.</p>
      ${days.length ? html`<ul class="plain">${days.map((day) => html`<li><button type="button" class="link" data-click="history.back" data-day="${day}">Bản đầu ngày ${shortDay(day)}</button></li>`)}</ul>` : html`<p>Chưa có bản nào.</p>`}`);
  },
  async 'history.back'({ data }) {
    receive(await library.goBack(state.thesis.id, data.day));
    closeDialog();
    say(`Đã quay về bản đầu ngày ${shortDay(data.day)}.`, { undo: true });
  },
};
