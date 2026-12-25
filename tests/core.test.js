import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { applyAction } from '../src/core/actions/index.js';
import { newBlock, withTop } from '../src/core/create.js';
import { addDays, daysBetween, isDay, shortDay } from '../src/core/dates.js';
import { chanceOnTime, sessionsForGoal } from '../src/core/forecast.js';
import { cleanTower, readJson } from '../src/core/imports.js';
import { layoutTower } from '../src/core/layout.js';
import { passesSelfCheck } from '../src/core/practice.js';
import { rhythmOf } from '../src/core/rhythm.js';
import { crackedIds, nextSteps, solidityOf } from '../src/core/strength.js';
import { TOP, fallenWith, towerOf } from '../src/core/tower.js';
import { TODAY, seeded, smallThesis } from './helpers.js';

const act = (thesis, type, payload) => applyAction(thesis, type, payload, TODAY).thesis;
const blockOf = (thesis, id) => thesis.blocks.find((block) => block.id === id);

describe('ngày tháng', () => {
  it('cộng ngày qua cuối tháng và cuối năm', () => {
    assert.equal(addDays('2026-12-31', 1), '2027-01-01');
    assert.equal(daysBetween('2026-12-25', '2027-06-01'), 158);
    assert.equal(shortDay('2027-02-06'), '6/2');
  });
  it('từ chối ngày không có thật', () => {
    assert.equal(isDay('2027-02-30'), false);
    assert.equal(isDay('25/12/2026'), false);
    assert.equal(isDay('2028-02-29'), true);
  });
});

describe('tháp', () => {
  it('rút một khối nền thì mọi thứ đứng trên nó sập, thứ khác còn nguyên', () => {
    const blocks = towerOf(smallThesis());
    assert.deepEqual(fallenWith(blocks, 'data'), ['model', 'score', 'better', TOP]);
    assert.deepEqual(fallenWith(blocks, 'survey'), ['better', TOP]);
    assert.deepEqual(fallenWith(blocks, TOP), []);
  });
  it('đỉnh tháp tự đứng lên khối chưa đỡ ai', () => {
    assert.deepEqual(towerOf(smallThesis()).at(-1).needs, ['better']);
  });
  it('không cho hai khối đỡ vòng lẫn nhau', () => {
    const edit = { blockId: 'data', name: 'Dữ liệu', kind: 'data', sessions: 4, needs: ['score'], holds: ['model'] };
    assert.throws(() => act(smallThesis(), 'block.edit', edit), /đỡ vòng/);
  });
  it('xóa khối ở giữa thì khối trên hạ xuống khối dưới, không bị lơ lửng', () => {
    const after = act(smallThesis(), 'block.remove', { blockId: 'model' });
    assert.deepEqual(blockOf(after, 'score').needs, ['data']);
  });
  it('thêm khối vào giữa bằng cách chọn cả khối dưới lẫn khối trên', () => {
    const { thesis, result } = applyAction(smallThesis(), 'block.add', { name: 'Nhãn', kind: 'data', sessions: 2, needs: ['data'], holds: ['model'] }, TODAY);
    assert.ok(blockOf(thesis, 'model').needs.includes(result.blockId));
    assert.equal(thesis.blocks.at(-1).id, TOP);
  });
  it('thao tác không sửa bản cũ', () => {
    const before = smallThesis();
    act(before, 'block.remove', { blockId: 'model' });
    assert.ok(blockOf(before, 'model'));
  });
});

describe('xếp hình tháp', () => {
  const random = seeded(12);
  const towers = Array.from({ length: 400 }, () => {
    const count = 3 + Math.floor(random() * 14);
    const blocks = Array.from({ length: count }, (_, i) => {
      const needs = i < 2 ? [] : Array.from({ length: Math.floor(random() * 4) }, () => `b${Math.floor(random() * i)}`);
      return newBlock({ id: `b${i}`, name: `Khối ${i}`, kind: 'data', needs: [...new Set(needs)] });
    });
    return towerOf({ blocks: withTop(blocks) });
  });

  const sameHeight = (a, b) => a.level < b.level + b.rise && b.level < a.level + a.rise;

  it('không khối nào chồng nhau hay tràn ra ngoài', () => {
    for (const blocks of towers) {
      const { width, boxes } = layoutTower(blocks);
      const all = Object.values(boxes);
      assert.equal(all.length, blocks.length);
      for (const box of all) {
        assert.ok(box.x >= -0.01 && box.x + box.width <= width + 0.01, 'tràn ra ngoài');
        assert.ok(box.width > 40, `khối quá hẹp: ${box.width}`);
        const clash = all.some((other) => other !== box && sameHeight(other, box) && other.x < box.x + box.width - 0.01 && box.x < other.x + other.width - 0.01);
        assert.equal(clash, false, 'hai khối chồng nhau');
      }
    }
  });
  it('khối trên luôn tựa lên một khối đỡ nó', () => {
    for (const blocks of towers) {
      const { boxes } = layoutTower(blocks);
      for (const block of blocks) {
        const box = boxes[block.id];
        if (box.level === 0) continue;
        const touch = (other) => Math.min(other.x + other.width, box.x + box.width) - Math.max(other.x, box.x);
        const under = block.needs.map((need) => boxes[need]).filter((other) => other.level === box.level - 1);
        assert.ok(under.some((other) => touch(other) >= 20), `${block.id} lơ lửng`);
      }
    }
  });
});

describe('khối đỡ ở xa', () => {
  it('được kéo cao lên cho chạm khối nó đỡ', () => {
    const block = (id, ...needs) => newBlock({ id, name: id, kind: 'data', needs });
    const blocks = towerOf({ blocks: withTop([block('a'), block('b'), block('c', 'a'), block('d', 'c', 'b')]) });
    assert.equal(layoutTower(blocks).boxes.b.rise, 2);
    assert.equal(layoutTower(blocks).boxes.a.rise, 1);
  });
});

describe('độ vững và việc nên làm', () => {
  it('xong mà chưa có bằng chứng thì chưa tính là vững hẳn', () => {
    const done = act(smallThesis(), 'block.percent', { blockId: 'data', percent: 100 });
    assert.equal(solidityOf(done, blockOf(done, 'data')), 0.9);
    const proven = act(done, 'block.proof', { blockId: 'data', proof: 'Đã thu 3.000 tin' });
    assert.equal(solidityOf(proven, blockOf(proven, 'data')), 1);
  });
  it('chỉ nhắc khối mà phần bên dưới đã xong', () => {
    const start = smallThesis();
    assert.deepEqual(nextSteps(start, towerOf(start)).map((step) => step.block.id), ['data', 'people']);
    const later = act(act(start, 'block.percent', { blockId: 'data', percent: 100 }), 'block.proof', { blockId: 'data', proof: 'có' });
    assert.deepEqual(nextSteps(later, towerOf(later)).map((step) => step.block.id), ['people', 'model']);
  });
  it('trả lời trượt thì khối nứt và quay lại danh sách, trả lời lại đúng thì lành', () => {
    const answer = (passed) => ({ questionId: 'data/q1', blockId: 'data', level: 2, passed, answer: '...', remark: '' });
    let thesis = act(act(smallThesis(), 'block.percent', { blockId: 'data', percent: 100 }), 'block.proof', { blockId: 'data', proof: 'có' });
    thesis = act(thesis, 'practice.record', answer(false));
    assert.deepEqual([...crackedIds(thesis)], ['data']);
    assert.equal(nextSteps(thesis, towerOf(thesis))[0].block.id, 'data');
    assert.equal(crackedIds(act(thesis, 'practice.record', answer(true))).size, 0);
  });
  it('tự chấm: hai phần ba số ý là qua', () => {
    const question = { points: ['a', 'b', 'c'] };
    assert.equal(passesSelfCheck(question, 1), false);
    assert.equal(passesSelfCheck(question, 2), true);
  });
});

describe('nhịp làm', () => {
  it('đánh dấu việc thì hôm đó được tính là có làm, bỏ dấu thì thôi', () => {
    let thesis = act(smallThesis(), 'task.add', { blockId: 'data', text: 'Thu dữ liệu' });
    const taskId = blockOf(thesis, 'data').tasks[0].id;
    thesis = act(thesis, 'task.toggle', { blockId: 'data', taskId });
    assert.equal(rhythmOf(thesis, [], TODAY).idle, 0);
    assert.equal(rhythmOf(act(thesis, 'task.toggle', { blockId: 'data', taskId }), [], TODAY).days.at(-1).units, 0);
  });
  it('ngày nghỉ có lý do không bị tính là lười', () => {
    const thesis = act(smallThesis(), 'log.add', { text: 'Đọc bài', minutes: 50, on: '2026-12-18' });
    assert.equal(rhythmOf(thesis, [], TODAY).idle, 7);
    const sick = act(thesis, 'dayOff.add', { from: '2026-12-20', to: '2026-12-23', reason: 'Ốm' });
    assert.equal(rhythmOf(sick, [], TODAY).idle, 3);
  });
  it('dấu vết từ Git cũng được tính', () => {
    const rhythm = rhythmOf(smallThesis(), [{ day: '2026-12-24', text: 'commit', units: 1, source: 'git' }], TODAY);
    assert.equal(rhythm.idle, 1);
    assert.equal(rhythm.active, 1);
  });
  it('không cho ghi việc của ngày chưa tới', () => {
    assert.throws(() => act(smallThesis(), 'log.add', { text: 'Tương lai', on: '2026-12-26' }), /chưa tới/);
  });
});

describe('khả năng nộp kịp', () => {
  const thesis = smallThesis();
  const chance = (rest, from = thesis) => chanceOnTime(from, 0.35, TODAY, rest);
  it('chạy lại ra đúng con số cũ', () => assert.equal(chance(0), chance(0)));
  it('nghỉ càng nhiều thì khả năng không bao giờ tăng', () => {
    const values = [0, 3, 7, 14, 28, 60, 90, 120].map((rest) => chance(rest));
    assert.deepEqual(values, values.toSorted((a, b) => b - a));
    assert.ok(values[0] > values.at(-1));
  });
  it('làm xong thêm một khối thì khả năng không bao giờ giảm', () => {
    for (const { id } of thesis.blocks.filter((block) => block.tasks.length === 0)) {
      assert.ok(chance(60, act(thesis, 'block.percent', { blockId: id, percent: 100 })) >= chance(60));
    }
  });
  it('tới đúng ngày nộp mà chưa xong thì là 0, qua ngày đó thì thôi không tính', () => {
    assert.equal(chanceOnTime(thesis, 0.5, '2027-06-01'), 0);
    assert.equal(chanceOnTime(thesis, 0.5, '2027-06-02'), null);
  });
  it('tháp chưa có khối nào thì chưa tính', () => {
    assert.equal(chance(0, { ...thesis, blocks: withTop([]) }), null);
  });
  it('số buổi mỗi tuần để đạt mục tiêu là số nhỏ nhất đủ đạt', () => {
    const need = sessionsForGoal(thesis, TODAY, 80);
    assert.ok(chanceOnTime(thesis, need / 7, TODAY) >= 80);
    assert.ok(need === 1 || chanceOnTime(thesis, (need - 1) / 7, TODAY) < 80);
    assert.equal(sessionsForGoal(thesis, '2027-05-25', 80), null);
  });
});

describe('đọc tháp do AI viết', () => {
  it('bỏ mối nối vòng, mối nối tới khối không có thật và loại khối lạ', () => {
    const blocks = cleanTower({
      blocks: [
        { id: 'a', name: 'Dữ liệu', kind: 'data', needs: ['c', 'khong-co'], sessions: 999 },
        { id: 'b', name: 'Mô hình', kind: 'phep-la', needs: ['a'] },
        { id: 'c', name: 'Kết quả', kind: 'result', needs: ['b'], tasks: ['Đo', '', 5] },
      ],
    });
    assert.equal(blocks.length, 3);
    assert.equal(blocks[1].kind, 'method');
    assert.equal(blocks[0].sessions, 40);
    assert.doesNotThrow(() => applyAction(smallThesis(), 'tower.replace', { blocks }, TODAY));
  });
  it('đọc được JSON dù AI viết thêm chữ xung quanh', () => {
    assert.deepEqual(readJson('Đây nhé:\n```json\n{"blocks": []}\n```\nXong.'), { blocks: [] });
    assert.throws(() => readJson('xin lỗi, tôi không làm được'), /thiếu hoặc sai dạng/);
  });
});
