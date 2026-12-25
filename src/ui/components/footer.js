/** Chân trang: dữ liệu đang nằm ở đâu, lưu bản sao, và AI đã nối chưa. */
import { shortDay } from '../../core/dates.js';
import { html } from '../lib/html.js';
import { state } from '../state.js';

const lastCopy = () => (state.settings.savedOn ? `Bản sao gần nhất: ${shortDay(state.settings.savedOn)}.` : 'Bạn chưa lưu bản sao nào.');

export const footer = () => html`
  <p>Đề tài và tài liệu nằm trong trình duyệt này, không gửi lên máy chủ nào. Chỉ khi nhờ AI thì phần chữ của tài liệu mới được gửi cho Google.
    ${state.theses.length > 0 && html`Xóa dữ liệu duyệt web là mất hết, nên thỉnh thoảng lưu một bản sao về máy. ${lastCopy()}`}</p>
  <div class="row">
    ${state.theses.length > 0 && html`<button type="button" class="link" data-click="copy.save">Lưu bản sao</button>`}
    <label class="link file">Mở bản sao<input type="file" accept=".zip" data-change="copy.pick"></label>
    ${state.thesis && html`<button type="button" class="link" data-click="history.open">Quay về bản cũ</button>`}
    <button type="button" class="link" data-click="ai.open">${state.ai ? 'AI đang nối' : 'Nối AI'}</button>
  </div>`;
