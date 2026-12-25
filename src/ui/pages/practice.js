/** Trang Phòng hỏi: cô Hạnh hỏi năm câu từ dễ tới khó, chấm, và giải thích chỗ chưa hiểu. */
import { QUESTIONS } from '../../content/questions/index.js';
import { practiceRemark, verdictLine } from '../../core/mentor.js';
import { latestDocuments } from '../../core/documents.js';
import { LEVELS, passesSelfCheck, planSession } from '../../core/practice.js';
import { askAI, openPaste, papersOf } from '../components/assistant.js';
import { teacher } from '../components/teacher.js';
import { html } from '../lib/html.js';
import { act, changed, library, receive, say, state } from '../state.js';

/**
 * stage: 'intro' chưa bắt đầu, 'asking' chờ trả lời, 'waiting' cô đang đọc, 'checking' tự đối chiếu,
 *        'judged' đã chấm, 'over' hết buổi.
 */
const START = { stage: 'intro', questions: [], at: 0, draft: '', results: [], reply: null, explained: false, passed: false, remark: '' };
const ui = { ...START, blockId: null };

const question = () => ui.questions[ui.at];
const blockName = (id) => state.thesis.blocks.find((block) => block.id === id)?.name ?? 'khối đã bỏ';
const asksBack = (text) => /\?\s*$|là gì|nghĩa là|chưa hiểu|không hiểu|giải thích|sao cô/i.test(text);

function update(changes) {
  Object.assign(ui, changes);
  changed();
}

/** Sang câu mới thì con trỏ đứng sẵn trong ô trả lời. */
const focusAnswer = () => document.querySelector('#answer').focus({ preventScroll: true });

function begin(blockId = null) {
  const { thesis, summary } = state;
  update({ ...START, stage: 'asking', blockId, questions: planSession(thesis, summary.blocks, QUESTIONS, blockId), remark: practiceRemark('practiceStart') });
}

/** Ghi kết quả vào khóa luận. Trượt thì khối đó nứt trên tháp. */
async function judge(passed, remark) {
  const { id, blockId, level } = question();
  await act('practice.record', { questionId: id, blockId, level, passed, answer: ui.draft, remark });
  const results = [...ui.results];
  results[ui.at] = passed;
  update({ stage: 'judged', passed, remark, results, explained: !passed });
}

async function askTeacher(said) {
  update({ stage: 'waiting', remark: 'Để cô đọc đã…' });
  const asked = question();
  let reply;
  try {
    ({ result: reply } = await askAI('reply', { question: asked, said }));
  } catch (error) {
    // AI bận hay hết lượt thì buổi hỏi vẫn đi tiếp bằng cách tự đối chiếu.
    if (question() === asked) update({ stage: 'checking', remark: practiceRemark('practiceCheck') });
    throw error;
  }
  if (question() !== asked) return; // trong lúc chờ đã mở buổi hỏi khác
  ui.reply = reply;
  if (reply.type === 'question') update({ stage: 'asking', explained: true, remark: reply.remark, draft: '' });
  else await judge(reply.passed, reply.remark);
}

/** Nhờ AI đọc tháp và tài liệu rồi soạn câu hỏi riêng cho đề tài. */
async function compose() {
  const documents = await papersOf(latestDocuments(state.thesis).map(({ id }) => id));
  const keep = async ({ thesisId, result: questions }) => {
    const { thesis, result } = await library.act(thesisId, 'questions.add', { questions });
    receive(thesis);
    say(`Đã có thêm ${result.added} câu hỏi riêng cho “${thesis.title}”. Vào buổi hỏi là gặp.`);
  };
  if (!state.ai) return openPaste('questions', { documents }, keep);
  await keep(await askAI('questions', { documents }, 'Cô đang soạn câu hỏi riêng cho đề tài, thường mất một phút'));
}

const ladder = () => html`<ol class="ladder" aria-label="Độ khó">${LEVELS.map((name, i) => {
  const at = ui.questions.findIndex((each) => each.level === i + 1);
  const result = ui.results[at];
  const here = at === ui.at && ui.stage !== 'over';
  return html`<li style="--step:${i}" class="${result === true && 'passed'} ${result === false && 'failed'}" ${here && html`aria-current="step"`}>${name}</li>`;
})}</ol>`;

function explanation() {
  const { easy, term, council } = ui.reply?.easy ? ui.reply : question();
  return html`<dl class="explain">
    <dt>Nói dễ hiểu</dt><dd>${easy}</dd>
    ${term && html`<dt>Nói đúng thuật ngữ</dt><dd>${term}</dd>`}
    ${council && html`<dt>Nói trước hội đồng</dt><dd>${council}</dd>`}</dl>`;
}

const explainButton = () => html`<button type="button" class="link" data-click="practice.explain" data-key="explain">${ui.explained ? 'Em hiểu rồi' : 'Em chưa hiểu, giải thích giúp em'}</button>`;

function answerPart() {
  const waiting = ui.stage === 'waiting';
  return html`<form data-submit="practice.send">
    <textarea id="answer" name="said" rows="5" data-input="practice.type" ${(ui.stage !== 'asking') && 'readonly'} placeholder="Trả lời, hoặc hỏi lại cô chỗ em chưa hiểu">${ui.draft}</textarea>
    ${(ui.stage === 'asking' || waiting) && html`<div class="row"><button class="button" ${waiting && 'disabled'}>${waiting ? 'Cô đang đọc…' : 'Gửi cô'}</button>${explainButton()}</div>`}</form>`;
}

const checkPart = () => html`<form class="stack" data-submit="practice.check">
  <fieldset><legend>Em đã nói được những ý nào?</legend><div class="checks">${question().points.map((point, i) => html`<label><input type="checkbox" name="said" value="${i}">${point}</label>`)}</div></fieldset>
  <div class="row"><button class="button">Chấm theo các ý này</button>${explainButton()}</div></form>`;

function judgedPart() {
  const next = ui.at + 1 < ui.questions.length ? 'Câu khó hơn' : 'Xem kết quả buổi này';
  return html`<div class="row">
    ${ui.passed ? html`<button type="button" class="button" data-click="practice.next" data-key="next">${next}</button>`
      : html`<button type="button" class="button" data-click="practice.again" data-key="again">Trả lời lại</button><button type="button" class="link" data-click="practice.next" data-key="next">Bỏ qua, ${next.toLowerCase()}</button>`}
    ${explainButton()}</div>`;
}

function questionPart() {
  const { ask, blockId, level } = question();
  return html`${ladder()}
    <h2><label for="answer">${ask}</label></h2>
    <p class="small">Bậc ${level}, hỏi về “${blockName(blockId)}”.</p>
    ${answerPart()}
    ${ui.stage === 'checking' && checkPart()}
    ${ui.explained && explanation()}
    ${ui.stage === 'judged' && judgedPart()}`;
}

function introPart() {
  const { practice, questions } = state.thesis;
  const chosen = ui.blockId && html` <button type="button" class="link" data-click="practice.start" data-block="${ui.blockId}">Chỉ hỏi về “${blockName(ui.blockId)}”</button>`;
  return html`
    <h2>Tập bảo vệ với cô Hạnh</h2>
    <p>Mỗi buổi năm câu, từ kể lại cho tới câu xoáy. Cô nhắm vào những khối yếu mà đỡ nhiều khối khác. Trượt câu nào thì khối đó nứt, trả lời lại được thì lành.</p>
    <div class="row"><button type="button" class="button" data-click="practice.start">Vào phòng hỏi</button>${chosen}</div>
    ${!ui.blockId && html`<p class="small">Muốn cô hỏi riêng một khối thì bấm vào khối đó trên tháp.</p>`}
    <h3>Câu hỏi riêng cho đề tài này</h3>
    <p>${questions.length ? `Đang có ${questions.length} câu soạn riêng, buổi nào cũng được ưu tiên hỏi trước.` : 'Hiện cô hỏi bằng 45 câu soạn sẵn. Để cô đọc tháp và tài liệu của bạn thì sẽ hỏi trúng chi tiết hơn.'}</p>
    <div class="row"><button type="button" class="link" data-click="practice.compose">${questions.length ? 'Soạn thêm 10 câu' : 'Nhờ cô soạn 10 câu'}</button></div>
    <p class="small">${state.ai ? 'Trong buổi hỏi, AI đóng vai cô để chấm từng câu, mỗi câu chừng 10 giây. Câu trả lời của bạn được gửi cho Google.' : html`Chưa nối AI thì bạn vẫn tập được: trả lời xong thì tự đối chiếu với các ý chính. <button type="button" class="link" data-click="ai.open">Nối AI để cô chấm</button>`}</p>
    ${practice.length > 0 && html`<h3>Đã tập</h3><p>${practice.length} câu, qua ${practice.filter((each) => each.passed).length} câu. ${state.summary.cracks.size > 0 && `Đang nứt: ${[...state.summary.cracks].map(blockName).join(', ')}.`}</p>`}`;
}

function overPart() {
  const missed = ui.questions.filter((_, i) => ui.results[i] !== true).map((each) => blockName(each.blockId));
  return html`${ladder()}
    <h2>${missed.length ? 'Cần tập lại' : 'Qua cả năm bậc'}</h2>
    ${missed.length > 0 && html`<p>${[...new Set(missed)].join(', ')}. Khối nào trả lời hỏng thì đã nứt trên tháp và nằm đầu danh sách việc nên làm.</p>`}
    <div class="row"><button type="button" class="button" data-click="practice.start">Buổi mới</button><a class="link" href="#/tower">Về tháp</a></div>`;
}

const PARTS = { intro: introPart, over: overPart };

export const practicePage = {
  grade() {
    if (ui.stage !== 'intro') return { value: `${ui.results.filter(Boolean).length}/${ui.questions.length}`, label: 'bậc đã qua' };
    const { practice } = state.thesis;
    if (practice.length === 0) return { value: 'Chưa', label: 'tập câu nào' };
    return { value: `${practice.filter((each) => each.passed).length}/${practice.length}`, label: 'câu đã qua' };
  },
  remark: () => (ui.stage === 'intro' ? practiceRemark('practiceStart') : ui.remark),
  tower() {
    const asked = question()?.blockId;
    if (ui.stage === 'intro' || ui.stage === 'over') return { selected: ui.blockId };
    return ui.stage === 'judged' && ui.passed ? { selected: asked } : { asked };
  },
  onPick: (id) => ui.stage === 'intro' && update({ blockId: id }),
  side: () => html`<div class="who">${teacher}<p><b>Cô Hạnh</b>26 năm chấm khóa luận</p></div>${(PARTS[ui.stage] ?? questionPart)()}`,

  /** Đổi đề tài hoặc sửa tháp giữa buổi thì câu đang hỏi có thể không còn đúng nữa. */
  check() {
    const known = new Set(state.thesis.blocks.map((block) => block.id));
    if (ui.questions.some((each) => !known.has(each.blockId))) Object.assign(ui, START, { blockId: null });
    if (ui.blockId && !known.has(ui.blockId)) ui.blockId = null;
  },

  actions: {
    'practice.start'({ data }) {
      begin(data.block ?? null);
      location.hash = '#/practice';
    },
    'practice.compose': compose,
    'practice.type': ({ target }) => (ui.draft = target.value),
    async 'practice.send'() {
      const said = ui.draft.trim();
      if (!said) return update({ remark: 'Em chưa viết gì. Không biết thì cứ hỏi lại cô.' });
      if (state.ai) return askTeacher(said);
      if (asksBack(said)) return update({ explained: true, remark: practiceRemark('practiceExplain') });
      update({ stage: 'checking', remark: practiceRemark('practiceCheck') });
    },
    'practice.check'({ list }) {
      const said = list('said').map(Number);
      const missing = question().points.find((_, i) => !said.includes(i));
      const passed = passesSelfCheck(question(), said.length);
      return judge(passed, verdictLine(passed, missing, state.thesis.practice.length));
    },
    'practice.explain': () => update({ explained: !ui.explained, remark: ui.explained || ui.stage === 'judged' ? ui.remark : practiceRemark('practiceExplain') }),
    'practice.again'() {
      update({ stage: 'asking', reply: null, remark: 'Nói lại đi em. Lần này nói thẳng vào ý còn thiếu.' });
      focusAnswer();
    },
    'practice.next'() {
      const { results, questions, at } = ui;
      if (at + 1 < questions.length) {
        update({ at: at + 1, stage: 'asking', draft: '', reply: null, explained: false, remark: practiceRemark('practiceNext') });
        return focusAnswer();
      }
      const count = results.filter(Boolean).length;
      update({ stage: 'over', remark: count === questions.length ? practiceRemark('practicePerfect') : practiceRemark('practiceEnd', { count, total: questions.length }) });
    },
  },
};
