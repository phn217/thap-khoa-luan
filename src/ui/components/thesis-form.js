/** Các ô nhập thông tin chung của đề tài, dùng khi tạo mới và khi sửa. */
import { html } from '../lib/html.js';
import { act, state } from '../state.js';
import { closeDialog, openDialog } from './dialog.js';

export const thesisFields = (thesis) => html`
  <label>Tên đề tài<input id="thesis-title" name="title" value="${thesis?.title}" maxlength="160" required placeholder="Chưa chốt cũng được, sau này sửa"></label>
  <div class="fields pairs-of-two">
    <label>Nộp đề cương<input id="thesis-proposal" name="proposal" type="date" value="${thesis?.dates.proposal}"></label>
    <label>Nộp quyển<input id="thesis-submit" name="submit" type="date" value="${thesis?.dates.submit}" required></label>
    <label>Bảo vệ<input id="thesis-defense" name="defense" type="date" value="${thesis?.dates.defense}"></label>
    <label>Buổi làm mỗi tuần<input id="thesis-pace" name="daysPerWeek" type="number" min="1" max="7" value="${thesis?.daysPerWeek ?? 5}" required></label>
  </div>
  <p class="small">Chỉ ngày nộp quyển là bắt buộc, chưa biết chính xác thì điền ngày gần đúng. Một buổi là chừng hai ba tiếng.</p>`;

export const thesisValues = ({ title, proposal, submit, defense, daysPerWeek }) => ({ title, dates: { proposal, submit, defense }, daysPerWeek });

export const thesisFormActions = {
  'thesis.open': () =>
    openDialog('Thông tin đề tài', html`<form class="stack" data-submit="thesis.save">${thesisFields(state.thesis)}<div class="row"><button class="button">Lưu</button></div></form>`),
  async 'thesis.save'({ values }) {
    await act('thesis.edit', thesisValues(values), { done: 'Đã lưu thông tin đề tài.' });
    closeDialog();
  },
};
