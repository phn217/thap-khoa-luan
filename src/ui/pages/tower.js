/** Trang Tháp: đã có gì, còn thiếu gì, xem từng khối, đánh dấu việc xong, ghi bằng chứng, rút thử. */
import { latestDocuments } from '../../core/documents.js';
import { pageRemark, pulledRemark } from '../../core/mentor.js';
import { hasProof, progressOf } from '../../core/strength.js';
import { fallenWith } from '../../core/tower.js';
import { blockFormActions } from '../components/block-form.js';
import { takeFiles, uploadFiles } from '../components/files.js';
import { evidence, findingsPart } from '../components/findings.js';
import { isReading, readIfAllowed } from '../components/reader.js';
import { fileSize, number, percent } from '../lib/format.js';
import { html } from '../lib/html.js';
import { act, changed, state } from '../state.js';

const ui = { selected: null, pulled: null };

export function pickBlock(id) {
  ui.selected = id;
  ui.pulled = null;
  changed();
}

/** Chỗ tải tài liệu ngay trên trang Tháp. */
const uploadLink = (text) => html`<label class="link file">${text}<input type="file" multiple data-change="tower.upload"></label>`;

/** Khối đang xem. Chưa chọn thì lấy khối gấp nhất. */
function current() {
  const { blocks, steps } = state.summary;
  return blocks.find((block) => block.id === ui.selected) ?? steps[0]?.block ?? blocks.at(-1);
}

function statusOf(block) {
  const progress = progressOf(block);
  if (progress === 0) return 'Chưa làm.';
  if (progress < 1) return `Đang làm, xong ${percent(progress)}.`;
  return hasProof(state.thesis, block) ? 'Xong và có bằng chứng.' : 'Xong, nhưng chưa có bằng chứng.';
}

const taskList = (block) => html`
  <ul class="tasks">${block.tasks.map((task) => html`<li>
    <label><input type="checkbox" data-change="task.toggle" data-block="${block.id}" data-task="${task.id}" data-key="task-${task.id}" ${task.done && 'checked'}><span>${task.text}</span></label>
    <button type="button" class="cross" data-click="task.remove" data-block="${block.id}" data-task="${task.id}" aria-label="Bỏ việc: ${task.text}">×</button>
    ${task.done ? evidence(task) : task.note && html`<small>${task.note}</small>`}
  </li>`)}</ul>`;

const slider = (block) => html`
  <label for="percent-${block.id}">Đã xong <output>${block.percent}</output>%</label>
  <input id="percent-${block.id}" type="range" min="0" max="100" step="5" value="${block.percent}" data-input="percent.show" data-change="percent.save" data-block="${block.id}">`;

function proofPart(block) {
  const papers = latestDocuments(state.thesis).filter((document) => document.blockIds.includes(block.id));
  return html`
    <h3><label for="proof-${block.id}">Bằng chứng</label></h3>
    <input id="proof-${block.id}" value="${block.proof}" maxlength="300" data-change="proof.save" data-block="${block.id}" placeholder="Cô hỏi thì đưa gì ra? Con số, kết quả, người đã xem…">
    ${papers.length > 0 && html`<ul class="papers">${papers.map((paper) => html`<li><button type="button" class="link" data-click="file.open" data-id="${paper.id}">${paper.name}</button>
      <small>${paper.words ? `${number(paper.words)} chữ` : fileSize(paper.size)}</small></li>`)}</ul>`}
    <label class="link file">Đính tài liệu<input type="file" multiple data-change="proof.upload" data-block="${block.id}"></label>`;
}

function blockPart(block) {
  const { blocks } = state.summary;
  const pulled = ui.pulled === block.id;
  const above = fallenWith(blocks, block.id);
  const nameOf = (id) => blocks.find((each) => each.id === id).name;
  return html`
    <h2>${block.name}</h2>
    ${block.why && html`<p>${block.why}</p>`}
    <p><b>${statusOf(block)}</b> ${above.length > 0 && !pulled && html`Đang đỡ <b>${above.length} khối</b> phía trên.`}</p>
    ${pulled && above.length > 0 && html`<p><b>Sập theo:</b> ${above.map(nameOf).join(', ')}.</p>`}
    <div class="row">
      <button type="button" class="button" data-click="tower.pull" data-key="pull">${pulled ? 'Dựng lại' : 'Rút thử khối này'}</button>
      ${!pulled && html`<button type="button" class="link" data-click="practice.start" data-block="${block.id}">Để cô hỏi chỗ này</button>
      <button type="button" class="link" data-click="block.open" data-block="${block.id}">Sửa khối</button>`}
    </div>
    ${!pulled && html`
      <h3>Việc cần làm</h3>
      ${block.tasks.length ? taskList(block) : slider(block)}
      <form class="line" data-submit="task.add" data-block="${block.id}">
        <input id="task-${block.id}" name="text" maxlength="160" required aria-label="Tên việc mới" placeholder="${block.tasks.length ? 'Thêm một việc' : 'Hoặc chia thành từng việc nhỏ'}"><button class="link">Thêm</button>
      </form>
      ${proofPart(block)}`}`;
}

const stepsPart = (steps) => html`
  <h3>Nên làm trước</h3>
  ${steps.length ? html`<ol class="steps-first">${steps.map(({ block, holds, reason }) => html`<li><button type="button" data-click="tower.pick" data-block="${block.id}">${block.name}<small>${reason}${holds > 0 && ` Đang đỡ ${holds} khối.`}</small></button></li>`)}</ol>`
    : html`<p>Không còn khối nào hở. Giờ là lúc vào phòng hỏi.</p>`}`;

/** Hôm nay cô vừa đọc tài liệu thì phiếu ghi lời cô nói về tài liệu đó. */
const verdictToday = () => state.thesis.documents.findLast(({ reading }) => reading?.day === state.today)?.reading.verdict;

export const towerPage = {
  remark: (tone) => (ui.pulled ? pulledRemark(state.summary.blocks, ui.pulled) : verdictToday() || pageRemark('tower', tone)),
  tower: () => ({ selected: current().id, pulled: ui.pulled }),
  onPick: pickBlock,

  left() {
    if (ui.pulled || state.thesis.blocks.length === 1) return null;
    return html`${findingsPart(state.summary.blocks)}
      <p class="upload-line">Vừa viết thêm được gì? ${uploadLink('Tải bản mới lên')} để cô đọc và đánh dấu giúp.</p>`;
  },

  side() {
    if (state.thesis.blocks.length === 1) {
      if (isReading()) return html`<h2>Cô đang đọc tài liệu</h2><p>Đọc xong thì các khối tự xếp lên đây, có thể mất vài phút. Bạn cứ xem trang khác trong lúc chờ.</p>`;
      return html`<h2>Tháp còn trống</h2>
        <p>Mỗi khối là một điều phải đúng thì khóa luận mới đứng được: dữ liệu, cách làm, kết quả, kết luận.</p>
        <p>Có đề cương hay báo cáo rồi thì tải lên, cô đọc rồi dựng tháp giúp.</p>
        <div class="row"><label class="button file">Tải tài liệu lên<input type="file" multiple data-change="tower.upload"></label>
        <button type="button" class="link" data-click="block.open">Tự thêm khối đầu tiên</button></div>`;
    }
    return html`${blockPart(current())}${stepsPart(state.summary.steps)}`;
  },

  actions: {
    ...blockFormActions(pickBlock),
    'tower.pick': ({ data }) => pickBlock(data.block),
    'tower.pull'() {
      const { id } = current();
      ui.selected = id;
      ui.pulled = ui.pulled === id ? null : id;
      changed();
    },
    'task.add': ({ data, values, form }) => act('task.add', { blockId: data.block, text: values.text }, { form }),
    'task.toggle': ({ data }) => {
      ui.selected = data.block;
      return act('task.toggle', { blockId: data.block, taskId: data.task });
    },
    'task.remove': ({ data }) => act('task.remove', { blockId: data.block, taskId: data.task }, { done: 'Đã bỏ một việc.', undo: true }),
    'percent.show': ({ target }) => (target.previousElementSibling.querySelector('output').textContent = target.value),
    'percent.save': ({ data, target }) => {
      ui.selected = data.block;
      return act('block.percent', { blockId: data.block, percent: target.value });
    },
    'proof.save': ({ data, target }) => act('block.proof', { blockId: data.block, proof: target.value }),
    'proof.upload': async ({ data, target }) => readIfAllowed(await uploadFiles(takeFiles(target), [data.block])),
    'tower.upload': async ({ target }) => readIfAllowed(await uploadFiles(takeFiles(target))),
  },
};
