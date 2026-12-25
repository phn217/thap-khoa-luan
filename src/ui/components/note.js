/** Tờ giấy nhắc màu vàng ở góc màn hình, có cô Hạnh đứng trên. */
import { fill, html } from '../lib/html.js';
import { teacher } from './teacher.js';

const note = document.querySelector('#note');

/** @param buttons danh sách { label, click, data } */
export function showNote(text, buttons) {
  const button = ({ label, click, data = {} }) =>
    html`<button type="button" class="link" data-click="${click}" ${Object.entries(data).map(([name, value]) => html`data-${name}="${value}" `)}>${label}</button>`;
  fill(note, html`${teacher}<p>${text}</p><div class="row">${buttons.map(button)}</div>`);
  note.hidden = false;
}

const hideNote = () => (note.hidden = true);

// Bấm nút nào thì tờ giấy cũng đã làm xong việc của nó.
note.addEventListener('click', (event) => event.target.closest('button') && hideNote());

export const noteActions = { 'note.close': hideNote };
