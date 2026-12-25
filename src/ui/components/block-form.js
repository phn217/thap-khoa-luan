/** Hộp thoại thêm khối và sửa khối. */
import { KINDS } from '../../content/kinds.js';
import { TOP, fallenWith } from '../../core/tower.js';
import { html } from '../lib/html.js';
import { act, state } from '../state.js';
import { closeDialog, openDialog } from './dialog.js';

const choices = (name, blocks, chosen) =>
  html`<div class="checks">${blocks.map(
    (block) => html`<label><input type="checkbox" name="${name}" value="${block.id}" ${chosen.includes(block.id) && 'checked'}>${block.name}</label>`,
  )}</div>`;

function form(block, { needs, holds }) {
  const isTop = block?.id === TOP;
  return html`<form class="stack" data-submit="block.save" data-block="${block?.id}">
    <label>Tên khối<input name="name" value="${block?.name}" maxlength="60" required placeholder="Ví dụ: Ba người gán nhãn"></label>
    ${!isTop && html`<label>Loại<select name="kind" required>
      ${!block && html`<option value="">Chọn loại khối</option>`}
      ${Object.entries(KINDS).filter(([kind]) => kind !== 'thesis').map(
        ([kind, { name, hint }]) => html`<option value="${kind}" ${block?.kind === kind && 'selected'}>${name} (${hint.toLowerCase()})</option>`,
      )}</select></label>`}
    <label>Khối này sập thì mất gì?<input name="why" value="${block?.why}" maxlength="200" placeholder="Một câu ngắn"></label>
    <label>Cần chừng mấy buổi, mỗi buổi hai ba tiếng<input name="sessions" type="number" min="0" max="100" value="${block?.sessions ?? 3}" required></label>
    ${!isTop && needs.length > 0 && html`<fieldset><legend>Đứng lên những khối nào?</legend>${choices('needs', needs, block?.needs ?? [])}</fieldset>`}
    ${!isTop && holds.length > 0 && html`<fieldset><legend>Đỡ những khối nào?</legend>
      ${choices('holds', holds, state.thesis.blocks.filter((other) => block && other.needs.includes(block.id)).map((other) => other.id))}
      <p class="small">Không chọn khối nào thì nó đỡ thẳng quyển khóa luận.</p></fieldset>`}
    <div class="row">
      <button class="button">${block ? 'Lưu khối' : 'Thêm vào tháp'}</button>
      ${block && !isTop && html`<button type="button" class="link" data-click="block.remove" data-block="${block.id}">Bỏ khối này</button>`}
    </div>
  </form>`;
}

function openBlockForm(blockId = null) {
  const { blocks } = state.thesis;
  const block = blocks.find((each) => each.id === blockId) ?? null;
  const others = blocks.filter((each) => each.id !== TOP && each.id !== blockId);
  // Khối đang đứng trên khối này thì không thể quay xuống đỡ nó, và ngược lại.
  const above = block ? fallenWith(blocks, block.id) : [];
  const below = block ? others.filter((each) => fallenWith(blocks, each.id).includes(block.id)).map((each) => each.id) : [];
  openDialog(block ? 'Sửa khối' : 'Thêm khối', form(block, {
    needs: others.filter((each) => !above.includes(each.id)),
    holds: others.filter((each) => !below.includes(each.id)),
  }));
}

/** @param pick chọn khối vừa thêm để hiện bên cạnh tháp */
export const blockFormActions = (pick) => ({
  'block.open': ({ data }) => openBlockForm(data.block ?? null),

  async 'block.save'({ data, values, list }) {
    const payload = { ...values, needs: list('needs'), holds: list('holds') };
    const { blockId } = await act(data.block ? 'block.edit' : 'block.add', { ...payload, blockId: data.block });
    closeDialog();
    pick(data.block ?? blockId);
  },

  async 'block.remove'({ data }) {
    const { name } = state.thesis.blocks.find((block) => block.id === data.block);
    closeDialog();
    pick(TOP);
    await act('block.remove', { blockId: data.block }, { done: `Đã bỏ khối “${name}”.`, undo: true });
  },
});
