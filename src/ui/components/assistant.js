/** Nhờ AI làm một việc. Đã nối khóa thì app tự hỏi, chưa nối thì chép câu lệnh sang AI khác rồi dán kết quả về. */
import { askGemini } from '../../assistant/gemini.js';
import { JOBS } from '../../assistant/jobs.js';
import { html } from '../lib/html.js';
import { library, receive, say, state, waitFor } from '../state.js';
import { closeDialog, openDialog } from './dialog.js';

const PASTED = 'AI khác, bạn tự dán';
let pasting = null; // { thesisId, job, finish } việc đang chờ dán kết quả

/** Phần chữ của các tài liệu. File không có chữ thì bỏ qua. */
export async function papersOf(documentIds) {
  const { id: thesisId, documents } = state.thesis;
  const wanted = documents.filter((document) => documentIds.includes(document.id));
  const papers = await Promise.all(wanted.map(async ({ id, name }) => ({ id, name, text: await library.text(thesisId, id) })));
  return papers.filter(({ text }) => text);
}

/** Lần nhờ nào cũng ghi vào nhật ký dùng AI, kể cả khi câu trả lời không dùng được. */
async function note(thesisId, { purpose, prompt }, model) {
  const { thesis } = await library.act(thesisId, 'ai.log', { purpose, sent: prompt.length, model }, { undoable: false });
  receive(thesis);
}

/**
 * @param name tên việc trong assistant/jobs.js
 * @param waiting câu hiện trong lúc chờ, bỏ trống nếu trang đã tự báo
 * @returns {{ thesisId: string, result: object, model: string }}
 */
export async function askAI(name, input, waiting) {
  const { thesis, ai } = state;
  const job = JOBS[name](thesis, input);
  const asking = askGemini(ai, job);
  const { text, model } = await (waiting ? waitFor(waiting, asking) : asking);
  await note(thesis.id, job, model);
  return { thesisId: thesis.id, result: job.finish(text), model };
}

/** @param finish nhận { thesisId, result, model } khi bạn dán xong */
export function openPaste(name, input, finish) {
  const { thesis } = state;
  const job = JOBS[name](thesis, { ...input, attached: true });
  pasting = { thesisId: thesis.id, job, finish };
  const files = input.documents.map((document) => `“${document.name}”`).join(', ');
  openDialog('Nhờ AI khác', html`<form class="stack" data-submit="assistant.paste">
    <p>Dùng ChatGPT, Gemini, Copilot hay AI nào bạn đang có đều được.</p>
    <ol class="steps">
      ${files && html`<li>Mở AI đó, đính kèm file ${files}.</li>`}
      <li>Chép câu lệnh rồi dán vào ${files ? 'cùng tin nhắn' : 'AI đó'}. <button type="button" class="link" data-click="assistant.copy">Chép câu lệnh</button></li>
      <li><label for="pasted">Dán toàn bộ câu trả lời vào đây</label><textarea id="pasted" name="text" rows="6" required></textarea></li>
    </ol>
    <div class="row"><button class="button">Dùng câu trả lời này</button></div></form>`);
}

export const assistantActions = {
  async 'assistant.copy'() {
    await navigator.clipboard.writeText(pasting.job.prompt);
    say('Đã chép câu lệnh.');
  },
  async 'assistant.paste'({ values }) {
    const { thesisId, job, finish } = pasting;
    const result = job.finish(values.text);
    await note(thesisId, job, PASTED);
    closeDialog();
    await finish({ thesisId, result, model: PASTED });
  },
};
