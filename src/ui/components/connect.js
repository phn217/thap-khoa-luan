/** Nối AI: hướng dẫn tạo khóa miễn phí của Google, thử khóa, và gỡ khóa. */
import { forgetConnection, saveConnection } from '../../assistant/connection.js';
import { connectGemini } from '../../assistant/gemini.js';
import { html } from '../lib/html.js';
import { saveSettings, say, set, state, waitFor } from '../state.js';
import { closeDialog, openDialog } from './dialog.js';

const KEY_PAGE = 'https://aistudio.google.com/apikey';
let afterwards = null; // việc làm tiếp khi nối xong

const autoRead = () => html`<label class="choice"><input type="checkbox" data-change="ai.auto" ${state.settings.autoRead && 'checked'}><span>Tải tài liệu lên là cô đọc luôn</span></label>`;

const privacy = html`<p class="small">Khóa chỉ nằm trong trình duyệt này. Mỗi lần cô đọc, phần chữ của tài liệu được gửi thẳng cho Google, sau khi app che email, số điện thoại và mã số sinh viên.
  Ở mức miễn phí, Google được dùng nội dung đó để cải thiện sản phẩm và có thể có người đọc, nên đừng tải lên thứ cần giữ kín.</p>`;

const keyForm = html`<form class="stack" data-submit="ai.connect">
  <ol class="steps">
    <li>Mở <a href="${KEY_PAGE}" target="_blank" rel="noreferrer">trang tạo khóa của Google</a> rồi đăng nhập bằng tài khoản Google. Mức miễn phí là đủ.</li>
    <li>Bấm “Create API key”, rồi chép dãy chữ vừa hiện ra.</li>
    <li><label for="ai-key">Dán khóa vào đây</label><input id="ai-key" name="key" type="password" autocomplete="off" spellcheck="false" required></li>
  </ol>
  <div class="row"><button class="button">Nối AI</button></div></form>`;

/** @param then việc làm tiếp khi nối xong, ví dụ đọc file vừa tải lên */
export function openConnect(then = null) {
  afterwards = then;
  if (state.ai) {
    return openDialog('AI đang nối', html`<p>Cô Hạnh đang đọc và chấm bằng Gemini (${state.ai.models[0].name}). Model này hết lượt thì app tự đổi sang model kế tiếp.</p>${autoRead()}${privacy}
      <details id="new-key"><summary>Đổi khóa khác</summary>${keyForm}</details>
      <div class="row"><button type="button" class="link" data-click="ai.forget">Gỡ khóa khỏi trình duyệt này</button></div>`);
  }
  openDialog('Nối AI để cô đọc được tài liệu', html`<p>Nối một lần là xong, chừng hai phút. Từ đó tải tài liệu lên thì cô tự đọc, đánh dấu việc đã có và chỉ ra việc còn thiếu.</p>${keyForm}${autoRead()}${privacy}`);
}

export const connectActions = {
  'ai.auto': ({ target }) => saveSettings({ autoRead: target.checked }),
  async 'ai.connect'({ values }) {
    const connection = await waitFor('Đang thử khóa với Google', connectGemini(values.key));
    saveConnection(connection);
    set({ ai: connection });
    const next = afterwards;
    closeDialog();
    say('Đã nối AI.');
    await next?.();
  },
  'ai.forget'() {
    forgetConnection();
    set({ ai: null });
    closeDialog();
    say('Đã gỡ khóa. Muốn khóa hết dùng được hẳn thì xóa nó ở Google AI Studio.');
  },
};
