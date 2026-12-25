/** Hai cột dưới tháp: đã có gì, còn thiếu gì. Việc đã có thì kèm chỗ tìm thấy trong tài liệu. */
import { findings } from '../../core/reading.js';
import { html } from '../lib/html.js';

const placeOf = (page) => (page ? `Trang ${page}` : 'Mở file');

/** Câu trích làm chứng cho một việc. Bấm vào là mở file ngay trang đó. */
export const evidence = ({ seen }) =>
  seen && html`<button type="button" class="evidence" data-click="file.open" data-id="${seen.documentId}" data-page="${seen.page}">“${seen.quote}” <b>${placeOf(seen.page)}</b></button>`;

const pageLink = ({ seen }) =>
  seen && html` <button type="button" class="page-link" data-click="file.open" data-id="${seen.documentId}" data-page="${seen.page}" title="“${seen.quote}”">${placeOf(seen.page)}</button>`;

const row = ({ block, tasks }, taskRow, whole) => html`<li><button type="button" class="link" data-click="tower.pick" data-block="${block.id}">${block.name}</button>
  ${tasks.length ? html`<ul>${tasks.map(taskRow)}</ul>` : html`<p>${whole(block)}</p>`}</li>`;

const hasRow = (item) => row(item, (task) => html`<li>${task.text}${pageLink(task)}</li>`, ({ proof }) => proof || 'Xong cả khối, chưa ghi bằng chứng.');
const lackRow = (item) => row(item, ({ text, note }) => html`<li>${text}${note && html`<small>${note}</small>`}</li>`, ({ percent }) => (percent ? `Mới xong ${percent}%.` : 'Chưa bắt đầu.'));

export function findingsPart(blocks) {
  const { has, lacks, hasCount, lackCount } = findings(blocks);
  if (hasCount === 0) return null;
  return html`<div class="findings">
    <section><h2>Đã có ${hasCount} việc</h2><ul>${has.map(hasRow)}</ul></section>
    <section><h2>Còn thiếu ${lackCount} việc</h2>${lacks.length ? html`<ul>${lacks.map(lackRow)}</ul>` : html`<p>Không còn việc nào hở. Vào phòng hỏi thử sức đi.</p>`}</section></div>`;
}
