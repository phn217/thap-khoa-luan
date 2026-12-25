/** Hộp thoại dùng chung. Mỗi lúc chỉ mở một hộp. */
import { fill, html } from '../lib/html.js';
import { changed, hush } from '../state.js';

const dialog = document.querySelector('#dialog');
const body = document.querySelector('#dialog-body');

export function openDialog(title, content) {
  hush();
  fill(body, html`<div class="dialog-head"><h2>${title}</h2><button type="button" class="link" data-click="dialog.close">Đóng</button></div>${content}`, { fresh: true });
  if (!dialog.open) dialog.showModal();
  body.querySelector('input, textarea')?.focus(); // mở ra là gõ được luôn
}

export const closeDialog = () => dialog.close();
/** Trang phía sau bị che mờ, nên lúc hộp đang mở thì câu báo phải hiện ngay trong hộp. */
export const isDialogOpen = () => dialog.open;
dialog.addEventListener('close', changed);

export const dialogActions = { 'dialog.close': closeDialog };
