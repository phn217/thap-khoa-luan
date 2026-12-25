import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SAMPLE_READING, sampleFiles, sampleThesis } from '../src/content/sample.js';
import { TEMPLATES } from '../src/content/templates.js';
import { applyAction } from '../src/core/actions/index.js';
import { newBlock, newThesis } from '../src/core/create.js';
import { cleanTower } from '../src/core/imports.js';
import { PAGE_BREAK } from '../src/core/quotes.js';
import { cleanReading, findings, isPlaceholder, shortNames } from '../src/core/reading.js';
import { hasProof, progressOf } from '../src/core/strength.js';
import { TOP, hasLoop, towerOf } from '../src/core/tower.js';
import { TODAY, smallThesis } from './helpers.js';

const TEXT = [
  'Báo cáo môn học về gợi ý điểm du lịch',
  'Nhóm thu thập 12.480 lượt ghé thăm từ 312 người dùng trong hai năm. Sau khi lọc còn 9.036 lượt.',
  'Mô hình đạt Recall@10 là 0,412, cao hơn 0,287 của cách đếm độ phổ biến.',
].join(PAGE_BREAK);
const PAPER = { id: 'bao-cao', text: TEXT };
const COLLECTED = 'Nhóm thu thập 12.480 lượt ghé thăm từ 312 người dùng';

const withPaper = (thesis) => applyAction(thesis, 'document.add', { document: { id: PAPER.id, name: 'bao-cao.pdf', size: 10, words: 40, print: 'x' } }, TODAY).thesis;
const templateThesis = () => withPaper(newThesis({ title: 'Đề tài', today: TODAY, dates: { submit: '2027-06-01' }, blocks: cleanTower(TEMPLATES.data.blocks).map(newBlock) }));
const emptyThesis = () => withPaper(newThesis({ title: 'Đề tài', today: TODAY, dates: { submit: '2027-06-01' } }));

/** Đi đúng đường của app: dọn câu trả lời rồi đưa vào tháp. */
function read(thesis, raw) {
  const reading = cleanReading(raw, shortNames(thesis), [PAPER]);
  return { reading, ...applyAction(thesis, 'reading.apply', { reading, documentIds: [PAPER.id], model: 'thử' }, TODAY) };
}
const named = (thesis, name) => thesis.blocks.find((block) => block.name === name);

const NEW_TOWER = {
  about: 'Báo cáo môn học.',
  title: 'Gợi ý điểm du lịch',
  verdict: 'Có số đo rồi. Thiếu người dùng thật.',
  blocks: [
    { id: 'n1', level: 1, name: '12.480 lượt ghé thăm', kind: 'data', why: 'Không có thì không dạy được máy.', needs: [], sessions: 6, proof: '12.480 lượt từ 312 người', tasks: [
      { id: '', text: 'Thu dữ liệu ghé thăm', done: true, quote: COLLECTED },
      { id: '', text: 'Xin phép dùng dữ liệu', done: false, note: 'Chưa nói nguồn cho phép dùng tới đâu.' },
    ] },
    { id: 'n2', level: 2, name: 'Mô hình gợi ý', kind: 'method', why: 'Phần kỹ thuật.', needs: ['n1', 'n4'], sessions: 8, proof: '', tasks: [{ id: '', text: 'Huấn luyện mô hình', done: true, quote: 'Mô hình đạt Recall@10 là 0,412' }] },
    { id: 'n3', level: 3, name: 'Hơn cách đếm phổ biến', kind: 'result', why: 'Kết quả chính.', needs: ['n2'], sessions: 4, proof: 'Recall@10 0,412 so với 0,555', tasks: [{ id: '', text: 'Kiểm định chênh lệch', done: true, quote: 'Kiểm định t cho p nhỏ hơn 0,01 trên năm lần chạy' }] },
    { id: 'n4', level: 4, name: 'Khách du lịch dùng được', kind: 'claim', why: 'Kết luận.', needs: ['n3'], sessions: 3, proof: '', tasks: [{ id: '', text: 'Mời người dùng thử', done: false, note: 'Chưa có ai ngoài nhóm dùng thử.' }] },
  ],
};

describe('nhận ra khối mẫu', () => {
  it('khối app dựng sẵn mà chưa ai đụng tới thì được viết lại', () => {
    const thesis = templateThesis();
    assert.ok(thesis.blocks.filter((block) => block.id !== TOP).every((block) => isPlaceholder(thesis, block)));
    assert.equal(isPlaceholder(thesis, thesis.blocks.at(-1)), false, 'đỉnh tháp luôn giữ');
  });
  it('đã đánh dấu, ghi bằng chứng, sửa tên hoặc gắn tài liệu thì là khối của bạn', () => {
    const thesis = templateThesis();
    const [first, second, third, fourth] = thesis.blocks;
    const touched = [
      [first, 'task.toggle', { blockId: first.id, taskId: first.tasks[0].id }],
      [second, 'block.proof', { blockId: second.id, proof: 'có rồi' }],
      [third, 'block.edit', { ...third, blockId: third.id, name: 'Tên của tôi', holds: [] }],
      [fourth, 'document.attach', { documentId: PAPER.id, blockIds: [fourth.id] }],
    ];
    for (const [block, type, payload] of touched) {
      const after = applyAction(thesis, type, payload, TODAY).thesis;
      assert.equal(isPlaceholder(after, after.blocks.find(({ id }) => id === block.id)), false, type);
    }
  });
});

describe('đưa bản đọc vào tháp', () => {
  it('tháp trống thì dựng nguyên tháp mới từ tài liệu', () => {
    const { thesis, result } = read(emptyThesis(), NEW_TOWER);
    assert.deepEqual(thesis.blocks.map((block) => block.name), ['12.480 lượt ghé thăm', 'Mô hình gợi ý', 'Hơn cách đếm phổ biến', 'Khách du lịch dùng được', 'Khóa luận đứng vững']);
    assert.deepEqual(named(thesis, 'Mô hình gợi ý').needs, [named(thesis, '12.480 lượt ghé thăm').id], 'mối nối ngược từ tầng 2 lên tầng 4 phải bị bỏ');
    assert.deepEqual(named(thesis, 'Khách du lịch dùng được').needs, [named(thesis, 'Hơn cách đếm phổ biến').id]);
    assert.deepEqual([result.hasCount, result.unsure], [2, 1]);
  });
  it('AI không ghi tầng mà nối vòng thì vẫn gỡ được vòng', () => {
    const raw = structuredClone(NEW_TOWER);
    for (const block of raw.blocks) delete block.level;
    assert.equal(hasLoop(read(emptyThesis(), raw).thesis.blocks), false);
  });
  it('khối mẫu được thay hết bằng khối của đề tài', () => {
    const before = templateThesis();
    const { thesis } = read(before, NEW_TOWER);
    assert.equal(thesis.blocks.length, 5);
    assert.ok(before.blocks.slice(0, -1).every(({ name }) => !named(thesis, name)));
  });
  it('khối mẫu còn dùng được thì giữ mã, đổi tên và việc', () => {
    const before = templateThesis();
    const raw = structuredClone(NEW_TOWER);
    raw.blocks[0].id = 'b1';
    raw.blocks[0].tasks[0].id = 't1';
    raw.blocks[1].needs = ['b1'];
    const { thesis } = read(before, raw);
    const block = thesis.blocks.find(({ id }) => id === before.blocks[0].id);
    assert.equal(block.name, '12.480 lượt ghé thăm');
    assert.deepEqual(block.tasks.map(({ text }) => text), ['Thu dữ liệu ghé thăm', 'Xin phép dùng dữ liệu'], 'chữ mẫu cũ phải nhường chỗ cho chữ mới');
    assert.deepEqual(named(thesis, 'Mô hình gợi ý').needs, [block.id]);
  });
  it('AI để trống mã khối mới thì khối đó vẫn được thêm', () => {
    const raw = structuredClone(NEW_TOWER);
    raw.blocks[0].id = '';
    raw.blocks[3].id = '';
    raw.blocks[1].needs = ['n1', ''];
    const { thesis } = read(emptyThesis(), raw);
    assert.deepEqual(thesis.blocks.map((block) => block.name).slice(0, -1), NEW_TOWER.blocks.map((block) => block.name));
    assert.deepEqual(named(thesis, 'Mô hình gợi ý').needs, [named(thesis, '12.480 lượt ghé thăm').id]);
  });
  it('AI đặt trùng mã cho hai khối khác nhau thì giữ cả hai, trùng cả tên thì giữ một', () => {
    const raw = structuredClone(NEW_TOWER);
    raw.blocks[3].id = 'n1';
    raw.blocks.push({ ...raw.blocks[0], id: 'n9' });
    const { thesis } = read(emptyThesis(), raw);
    assert.deepEqual(thesis.blocks.map((block) => block.name).slice(0, -1), NEW_TOWER.blocks.map((block) => block.name));
  });
  it('việc đã xong có câu trích và số trang, việc thiếu có lời ghi', () => {
    const { thesis } = read(emptyThesis(), NEW_TOWER);
    const [collected, permission] = named(thesis, '12.480 lượt ghé thăm').tasks;
    assert.deepEqual([collected.done, collected.seen], [true, { documentId: PAPER.id, page: 2, quote: COLLECTED }]);
    assert.deepEqual([permission.done, permission.note], [false, 'Chưa nói nguồn cho phép dùng tới đâu.']);
  });
  it('AI nói xong mà câu trích không có trong file thì không đánh dấu', () => {
    const { thesis, reading } = read(emptyThesis(), NEW_TOWER);
    const [test] = named(thesis, 'Hơn cách đếm phổ biến').tasks;
    assert.equal(test.done, false);
    assert.match(test.note, /không tìm thấy câu trích/);
    assert.equal(reading.unsure, 1);
  });
  it('bằng chứng có con số không nằm trong file thì bỏ', () => {
    const { thesis } = read(emptyThesis(), NEW_TOWER);
    assert.equal(named(thesis, 'Hơn cách đếm phổ biến').proof, '');
    assert.equal(named(thesis, '12.480 lượt ghé thăm').proof, '12.480 lượt từ 312 người');
  });
  it('tài liệu tự gắn vào khối mà nó chứng minh, và nhớ lời cô', () => {
    const { thesis } = read(emptyThesis(), NEW_TOWER);
    const [document] = thesis.documents;
    assert.deepEqual(document.blockIds.map((id) => thesis.blocks.find((block) => block.id === id).name), ['12.480 lượt ghé thăm', 'Mô hình gợi ý']);
    assert.equal(document.reading.verdict, NEW_TOWER.verdict);
    assert.ok(hasProof(thesis, named(thesis, 'Mô hình gợi ý')));
  });
});

describe('khối bạn tự làm thì AI không được đè', () => {
  const mine = () => {
    let thesis = withPaper(smallThesis());
    for (const text of ['Thu dữ liệu', 'Dọn dữ liệu', 'Chia tập']) thesis = applyAction(thesis, 'task.add', { blockId: 'data', text }, TODAY).thesis;
    const [, cleaned] = thesis.blocks[0].tasks;
    return applyAction(thesis, 'task.toggle', { blockId: 'data', taskId: cleaned.id }, TODAY).thesis;
  };
  const advice = (tasks) => ({ blocks: [{ id: 'b1', name: 'Tên AI đặt', kind: 'idea', why: 'Lý do của AI', needs: ['b5'], sessions: 40, proof: '12.480 lượt', tasks }] });

  it('giữ tên, loại, số buổi, mối nối và dấu đã đánh', () => {
    const before = mine();
    const { thesis } = read(before, advice([{ id: 't2', done: false, note: 'AI không thấy' }]));
    const [was, now] = [before.blocks[0], thesis.blocks[0]];
    for (const field of ['name', 'kind', 'why', 'sessions', 'needs']) assert.deepEqual(now[field], was[field], field);
    assert.deepEqual([now.tasks[1].done, now.tasks[1].note], [true, undefined]);
    assert.equal(thesis.blocks.length, before.blocks.length);
    assert.equal(now.proof, '12.480 lượt', 'chỗ còn trống thì điền giúp');
  });
  it('đánh dấu việc cũ khi có câu trích, thêm việc còn thiếu', () => {
    const { thesis, result } = read(mine(), advice([
      { id: 't1', done: true, quote: COLLECTED },
      { id: 't3', done: false, note: 'Chưa nói chia thế nào.' },
      { id: '', text: 'Xin phép dùng dữ liệu', done: false, note: 'Chưa thấy.' },
      { id: '', text: 'Dọn dữ liệu', done: false, note: 'Trùng tên với việc đã có.' },
    ]));
    const { tasks } = thesis.blocks[0];
    assert.deepEqual(tasks.map(({ text, done }) => [text, done]), [['Thu dữ liệu', true], ['Dọn dữ liệu', true], ['Chia tập', false], ['Xin phép dùng dữ liệu', false]]);
    assert.equal(tasks[0].seen.page, 2);
    assert.equal(tasks[2].note, 'Chưa nói chia thế nào.');
    assert.equal(result.ticked, 1);
  });
  it('khối đã kéo lên 100% thì không bị đẩy việc mới vào', () => {
    const done = applyAction(withPaper(smallThesis()), 'block.percent', { blockId: 'data', percent: 100 }, TODAY).thesis;
    const { thesis } = read(done, advice([{ id: '', text: 'Việc AI nghĩ thêm', done: false, note: '' }]));
    assert.equal(progressOf(thesis.blocks[0]), 1);
    assert.equal(thesis.blocks[0].tasks.length, 0);
  });
  it('đọc lại lần nữa thì không sinh ra khối trùng', () => {
    const once = read(emptyThesis(), NEW_TOWER).thesis;
    const again = structuredClone(NEW_TOWER);
    again.blocks.forEach((block, i) => (block.id = `b${i + 1}`));
    again.blocks[1].needs = ['b1'];
    again.blocks[2].needs = ['b2'];
    again.blocks[3].needs = ['b3'];
    const twice = read(once, again).thesis;
    assert.deepEqual(twice.blocks.map(({ name, tasks }) => [name, tasks.length]), once.blocks.map(({ name, tasks }) => [name, tasks.length]));
  });
  it('AI quên mã, chỉ chép lại tên khối cũ thì vẫn nhận ra', () => {
    const once = read(emptyThesis(), NEW_TOWER).thesis;
    const again = structuredClone(NEW_TOWER); // mã n1, n2… như thể toàn khối mới
    again.blocks[0].name = '12.480 LƯỢT ghé thăm.';
    const twice = read(once, again).thesis;
    assert.deepEqual(twice.blocks.map(({ name, tasks }) => [name, tasks.length]), once.blocks.map(({ name, tasks }) => [name, tasks.length]));
  });
  it('tự bỏ dấu một việc thì câu trích cũ cũng thôi làm chứng', () => {
    const { thesis } = read(emptyThesis(), NEW_TOWER);
    const block = named(thesis, 'Mô hình gợi ý');
    const after = applyAction(thesis, 'task.toggle', { blockId: block.id, taskId: block.tasks[0].id }, TODAY).thesis;
    assert.equal(named(after, 'Mô hình gợi ý').tasks[0].seen, undefined);
  });
  it('xóa tài liệu thì câu trích lấy từ đó cũng đi theo', () => {
    const { thesis } = read(emptyThesis(), NEW_TOWER);
    const after = applyAction(thesis, 'document.remove', { documentId: PAPER.id }, TODAY).thesis;
    assert.ok(after.blocks.flatMap((block) => block.tasks).every((task) => !task.seen));
  });
});

describe('câu trả lời hỏng của AI', () => {
  it('không có khối nào thì báo, không đụng vào tháp', () => {
    for (const raw of [null, {}, [], { blocks: 'x' }, { blocks: [{ id: 'b99' }] }, { blocks: [null, 5] }]) {
      assert.throws(() => cleanReading(raw, shortNames(smallThesis()), [PAPER]), /không có khối nào/);
    }
  });
  it('thiếu phần, sai kiểu, trùng mã hoặc quá nhiều khối thì vẫn dùng được phần đúng', () => {
    const blocks = [
      { id: 'n1', name: 'Một', kind: 'lạ', needs: 'n2', sessions: 'nhiều', tasks: 'không có' },
      { id: 'n1', name: 'Trùng mã' },
      { id: 'n2', name: 'Hai', needs: ['n2', 'n9', null], tasks: [null, {}, { text: 'Việc', done: 'true', quote: COLLECTED }] },
      ...Array.from({ length: 60 }, (_, i) => ({ id: `x${i}`, name: `Khối ${i}`, needs: ['n2'] })),
    ];
    const { thesis } = read(emptyThesis(), { blocks });
    assert.ok(thesis.blocks.length <= 25);
    const [one, two] = ['Một', 'Hai'].map((name) => named(thesis, name));
    assert.deepEqual(named(thesis, 'Khối 0').needs, [two.id], 'mã app tự đặt cho khối trùng không được cướp mã của khối sau');
    assert.deepEqual([one.kind, one.sessions, one.needs, one.tasks], ['method', 3, [], []]);
    assert.deepEqual([two.needs, two.tasks.map(({ text, done }) => [text, done])], [[], [['Việc', false]]]);
  });
  it('AI chỉ trả về vài khối thì không vứt khối mẫu nào', () => {
    const { thesis } = read(templateThesis(), { blocks: NEW_TOWER.blocks.slice(0, 2) });
    assert.equal(thesis.blocks.length, TEMPLATES.data.blocks.length + 1 + 2);
  });
  it('đỉnh tháp luôn còn, luôn đứng cuối, không khối nào đứng lên nó', () => {
    const raw = structuredClone(NEW_TOWER);
    raw.blocks.push({ id: 'b0', name: 'Đổi tên đỉnh', needs: ['n1'], tasks: [{ id: '', text: 'Viết chương 1', done: false }] });
    raw.blocks[0].needs = ['b0'];
    const { thesis } = read(emptyThesis(), raw);
    const top = thesis.blocks.at(-1);
    assert.deepEqual([top.id, top.name], [TOP, 'Khóa luận đứng vững']);
    assert.ok(thesis.blocks.every((block) => !block.needs.includes(TOP)));
    assert.deepEqual(towerOf(thesis).at(-1).needs, [named(thesis, 'Khách du lịch dùng được').id]);
  });
});

describe('bảng đã có, còn thiếu', () => {
  it('đếm từng việc, khối không chia việc thì tính là một', () => {
    const { thesis } = read(emptyThesis(), NEW_TOWER);
    const { has, lacks, hasCount, lackCount } = findings(thesis.blocks);
    assert.deepEqual([hasCount, lackCount], [2, 7]);
    assert.deepEqual(has.map(({ block }) => block.name), ['12.480 lượt ghé thăm', 'Mô hình gợi ý']);
    assert.equal(lacks.at(-1).block.id, TOP);
    const done = applyAction(smallThesis(), 'block.percent', { blockId: 'data', percent: 100 }, TODAY).thesis;
    assert.equal(findings(done.blocks).hasCount, 1);
  });
});

describe('đề tài ví dụ', () => {
  it('bản đọc soạn sẵn khớp với tài liệu ví dụ và không làm mất khối nào', () => {
    const thesis = sampleThesis(TODAY);
    const papers = sampleFiles(TODAY).map(({ text }, i) => ({ id: `f${i}`, text }));
    const reading = cleanReading(SAMPLE_READING, shortNames(thesis), papers);
    assert.equal(reading.unsure, 0);
    const after = applyAction(thesis, 'reading.apply', { reading, documentIds: [], model: 'thử' }, TODAY).thesis;
    assert.deepEqual(after.blocks.map(({ name, tasks }) => [name, tasks.length]), thesis.blocks.map(({ name, tasks }) => [name, tasks.length]));
    assert.equal(named(after, 'Ba người gán nhãn').tasks[0].seen.documentId, 'f1');
    assert.match(named(after, 'Phiếu hỏi').tasks[0].note, /chưa có câu hỏi/);
  });
});
