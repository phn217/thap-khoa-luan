import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { KINDS } from '../src/content/kinds.js';
import { QUESTIONS } from '../src/content/questions/index.js';
import { sampleThesis } from '../src/content/sample.js';
import { TEMPLATES, guessTemplate } from '../src/content/templates.js';
import { REMARKS, VOICES } from '../src/content/voices.js';
import { newBlock, withTop } from '../src/core/create.js';
import { addDays } from '../src/core/dates.js';
import { nagLine, pageRemark, pulledRemark } from '../src/core/mentor.js';
import { LEVELS, planSession } from '../src/core/practice.js';
import { summarize } from '../src/core/summary.js';
import { TOP, fallenWith, hasLoop, towerOf } from '../src/core/tower.js';
import { TODAY, smallThesis } from './helpers.js';

const noHoles = (text) => assert.doesNotMatch(text, /[{}]|undefined|NaN|null/, text);

describe('mẫu tháp', () => {
  for (const [key, template] of Object.entries(TEMPLATES)) {
    it(`${template.name}: khối nào cũng nối đúng và đỡ được một điều gì đó`, () => {
      const ids = new Set(template.blocks.map((block) => block.id));
      assert.equal(ids.size, template.blocks.length, 'trùng id');
      for (const block of template.blocks) {
        assert.ok(Object.hasOwn(KINDS, block.kind), `${key}/${block.id}: loại lạ`);
        assert.ok(block.needs.every((need) => ids.has(need)), `${key}/${block.id}: đứng lên khối không có thật`);
        assert.ok(block.tasks.length > 0 && block.sessions > 0 && block.why);
      }
      const blocks = towerOf({ blocks: withTop(template.blocks.map(newBlock)) });
      assert.equal(hasLoop(blocks), false);
      for (const block of blocks) assert.ok(block.id === TOP || fallenWith(blocks, block.id).includes(TOP));
      for (const kind of ['claim', 'result']) assert.ok(blocks.some((block) => block.kind === kind));
    });
  }
  it('đoán đúng mẫu từ vài câu đề cương', () => {
    assert.equal(guessTemplate('Huấn luyện mô hình học sâu để phân loại ảnh, dataset 5.000 mẫu').key, 'data');
    assert.equal(guessTemplate('Xây dựng website quản lý thư viện, giao diện React, cơ sở dữ liệu').key, 'software');
    assert.equal(guessTemplate('Khảo sát ý định mua hàng, thang đo Likert, chạy SPSS').key, 'survey');
    assert.equal(guessTemplate('Đề xuất thuật toán tối ưu, đo hiệu năng và độ phức tạp').key, 'algorithm');
  });
});

describe('ngân hàng câu hỏi', () => {
  it('loại khối nào cũng có câu cho cả năm bậc', () => {
    for (const kind of Object.keys(KINDS)) {
      for (const level of LEVELS.keys()) {
        assert.ok(QUESTIONS.some((question) => question.kind === kind && question.level === level + 1), `${kind} bậc ${level + 1}`);
      }
    }
  });
  it('câu nào cũng đủ ý chính và ba lớp giải thích, không trùng mã', () => {
    assert.equal(new Set(QUESTIONS.map((question) => question.id)).size, QUESTIONS.length);
    for (const question of QUESTIONS) {
      assert.ok(question.points.length >= 2, question.id);
      for (const part of ['ask', 'easy', 'term', 'council']) assert.ok(question[part].length > 10, `${question.id}.${part}`);
    }
  });
  it('một buổi hỏi có năm câu từ dễ tới khó, không còn chỗ trống trong câu', () => {
    const thesis = smallThesis();
    const session = planSession(thesis, towerOf(thesis), QUESTIONS);
    assert.deepEqual(session.map((question) => question.level), [1, 2, 3, 4, 5]);
    session.forEach((question) => noHoles(JSON.stringify([question.ask, question.points, question.council])));
    assert.ok(new Set(session.map((question) => question.blockId)).size >= 4, 'nên hỏi nhiều khối khác nhau');
  });
  it('buổi sau: câu trượt hỏi lại trước, câu đã qua thì đổi câu khác', () => {
    const thesis = smallThesis();
    const plan = () => planSession(thesis, towerOf(thesis), QUESTIONS).map((question) => question.id);
    const [first, second] = plan();
    const record = (questionId, passed) => ({ id: questionId, day: TODAY, questionId, blockId: 'data', level: 1, passed });
    thesis.practice = [record(first, true), record(second, false)];
    const next = plan();
    assert.notEqual(next[0], first);
    assert.equal(next[1], second);
  });
  it('câu soạn riêng được hỏi trước ở bậc nào cũng vậy', () => {
    const own = LEVELS.map((_, i) => ({ id: `rieng-${i}`, blockId: 'survey', level: i + 1, ask: 'Câu riêng', points: ['ý'], easy: '', term: '', council: '' }));
    const thesis = smallThesis({ questions: own });
    assert.deepEqual(planSession(thesis, towerOf(thesis), QUESTIONS).map((question) => question.id), own.map((question) => question.id));
  });
  it('hỏi riêng một khối thì cả năm câu đều về khối đó', () => {
    const thesis = smallThesis();
    const session = planSession(thesis, towerOf(thesis), QUESTIONS, 'model');
    assert.deepEqual([...new Set(session.map((question) => question.blockId))], ['model']);
  });
});

describe('lời của cô', () => {
  const sample = sampleThesis(TODAY);
  const summary = summarize(sample, [], TODAY);
  it('đề tài ví dụ: trống 7 ngày, có việc nên làm, còn 158 ngày', () => {
    assert.equal(summary.rhythm.idle, 7);
    assert.equal(summary.rhythm.active, 13);
    assert.deepEqual(summary.steps.map((step) => step.block.id), ['users', 'labels', 'machine']);
    assert.equal(summary.deadlines.find((deadline) => deadline.key === 'submit').daysLeft, 158);
  });
  const finished = smallThesis();
  finished.blocks = finished.blocks.map((block) => ({ ...block, tasks: [], percent: 100, proof: 'Có biên bản' }));
  it('câu nhắc của cả ba giọng đều điền đủ chỗ trống, từ hôm nay tới sau ngày bảo vệ', () => {
    for (const thesis of [sample, smallThesis(), finished]) {
      for (let i = 0; i < 180; i += 3) {
        const day = summarize(thesis, [], addDays(TODAY, i));
        for (const voice of Object.keys(VOICES)) noHoles(nagLine(day, voice));
      }
    }
  });
  it('xong hết việc thì không nhắc tên khối nào nữa', () => {
    for (const today of [TODAY, '2027-06-14', '2027-07-01']) {
      for (const voice of Object.keys(VOICES)) assert.doesNotMatch(nagLine(summarize(finished, [], today), voice), /“/);
    }
  });
  it('qua hết các mốc thì cô thôi nhắc', () => {
    const after = summarize(sample, [], '2027-07-01');
    for (const page of ['tower', 'rhythm', 'documents']) {
      assert.equal(pageRemark(page, { summary: after, thesis: sample, voice: 'khia', remindAfter: 3 }), REMARKS.over);
    }
  });
  it('lời phê trang nào cũng có chữ', () => {
    for (const thesis of [sample, smallThesis(), smallThesis({ blocks: withTop([]) })]) {
      for (const page of ['tower', 'rhythm', 'documents']) {
        noHoles(pageRemark(page, { summary: summarize(thesis, [], TODAY), thesis, voice: 'thang', remindAfter: 3 }));
      }
    }
    noHoles(pulledRemark(summary.blocks, 'labels'));
    assert.match(pulledRemark(summary.blocks, TOP), /không đỡ/);
    assert.ok(Object.values(REMARKS).every(Boolean));
  });
});
