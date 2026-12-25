import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { calendarFile } from '../src/core/calendar.js';
import { addDays, dayOf } from '../src/core/dates.js';
import { countWords } from '../src/core/documents.js';
import { readText } from '../src/readers/text.js';
import { safeName } from '../src/storage/documents.js';
import { createLibrary } from '../src/storage/library.js';
import { makeDocx, makeZip, memoryShelf } from './helpers.js';

const NEW = { title: 'Đề tài thử', dates: { submit: addDays(dayOf(), 90) }, daysPerWeek: 5, template: 'data' };
const fileOf = (name, content) => new File([content], name);

let shelf;
let library;
beforeEach(() => {
  shelf = memoryShelf();
  library = createLibrary(shelf, { readText });
});

describe('đề tài', () => {
  it('tạo xong thì hiện ở trang đầu, có đủ khối của mẫu', async () => {
    const { id } = await library.create(NEW);
    const { theses, settings } = await library.home();
    assert.deepEqual(theses.map(({ title }) => title), ['Đề tài thử']);
    assert.ok(theses[0].blocks > 10);
    assert.equal(settings.voice, 'thang');
    assert.equal((await library.open(id)).title, 'Đề tài thử');
  });
  it('thiếu tên hoặc sai ngày thì báo, không lưu gì', async () => {
    await assert.rejects(library.create({ ...NEW, title: ' ' }), /chưa điền tên đề tài/);
    await assert.rejects(library.create({ ...NEW, dates: { submit: 'mai' } }), /chưa đúng dạng ngày/);
    assert.equal((await library.home()).theses.length, 0);
  });
  it('bỏ rồi lấy lại được, quá 30 ngày thì xóa hẳn cùng mọi file', async () => {
    const { id } = await library.create(NEW);
    await library.addDocument(id, fileOf('a.txt', 'nội dung'));
    await library.remove(id);
    assert.deepEqual([(await library.home()).theses.length, (await library.home()).removed.length], [0, 1]);
    await library.restore(id);
    assert.equal((await library.home()).theses.length, 1);
    await library.remove(id);
    await shelf.change('theses', id, (record) => ({ ...record, removedOn: addDays(dayOf(), -31) }));
    assert.equal((await library.home()).removed.length, 0);
    assert.deepEqual(await shelf.keys('files', ''), []);
  });
  it('đề tài ví dụ có sẵn tài liệu, câu trích và lời cô', async () => {
    const { id } = await library.createSample();
    const thesis = await library.open(id);
    assert.equal(thesis.documents.length, 3);
    assert.equal(thesis.blocks.length, 15);
    const labels = thesis.blocks.find(({ id: block }) => block === 'labels');
    assert.ok(thesis.documents.some((document) => document.id === labels.tasks[0].seen.documentId));
    assert.ok(thesis.documents.every(({ reading }) => reading.verdict));
  });
});

describe('sửa và hoàn tác', () => {
  it('hoàn tác từng bước một, hết bước thì báo', async () => {
    const { id, blocks } = await library.create(NEW);
    await library.act(id, 'block.proof', { blockId: blocks[0].id, proof: 'một' });
    await library.act(id, 'block.proof', { blockId: blocks[0].id, proof: 'hai' });
    assert.equal((await library.undo(id)).blocks[0].proof, 'một');
    assert.equal((await library.undo(id)).blocks[0].proof, '');
    await assert.rejects(library.undo(id), /Không còn gì để hoàn tác/);
  });
  it('hoàn tác không xóa nhật ký dùng AI', async () => {
    const { id, blocks } = await library.create(NEW);
    await library.act(id, 'block.proof', { blockId: blocks[0].id, proof: 'một' });
    await library.act(id, 'ai.log', { purpose: 'Đọc', sent: 10, model: 'thử' }, { undoable: false });
    const after = await library.undo(id);
    assert.deepEqual([after.blocks[0].proof, after.aiLog.length], ['', 1]);
  });
  it('thao tác sai thì bản đang lưu còn nguyên', async () => {
    const { id } = await library.create(NEW);
    const before = await library.open(id);
    await assert.rejects(library.act(id, 'block.remove', { blockId: 'thesis' }), /không xóa được/);
    assert.deepEqual(await library.open(id), before);
  });
  it('mỗi ngày giữ một bản, quay về được mà không mất tài liệu mới', async () => {
    const { id, blocks } = await library.create(NEW);
    await library.act(id, 'block.proof', { blockId: blocks[0].id, proof: 'sai bét' });
    await library.addDocument(id, fileOf('moi.txt', 'tài liệu mới'));
    assert.deepEqual(await library.history(id), [dayOf()]);
    const back = await library.goBack(id, dayOf());
    assert.deepEqual([back.blocks[0].proof, back.documents.map(({ name }) => name)], ['', ['moi.txt']]);
  });
  it('chỉ giữ bản lưu của 14 ngày gần nhất', async () => {
    const { id, blocks } = await library.create(NEW);
    for (let ago = 20; ago > 0; ago--) await shelf.put('history', `${id}/${addDays(dayOf(), -ago)}`, {});
    await library.act(id, 'block.proof', { blockId: blocks[0].id, proof: 'một' });
    const days = await library.history(id);
    assert.deepEqual([days.length, days[0]], [14, dayOf()]);
  });
});

describe('tài liệu', () => {
  let id;
  beforeEach(async () => ({ id } = await library.create(NEW)));

  it('cất nguyên file và đọc được chữ bên trong', async () => {
    const bytes = makeDocx(['Chương một', 'Dữ liệu gồm ba nghìn tin']);
    const { thesis, documentId } = await library.addDocument(id, fileOf('Đề cương.docx', bytes));
    assert.deepEqual([thesis.documents[0].name, thesis.documents[0].words], ['Đề cương.docx', 8]);
    assert.deepEqual(Buffer.from(await (await library.file(id, documentId)).arrayBuffer()), bytes);
    assert.equal(await library.text(id, documentId), 'Chương một\nDữ liệu gồm ba nghìn tin');
  });
  it('tải lại file giống hệt thì không lưu thêm, sửa rồi thì thành bản mới', async () => {
    const first = await library.addDocument(id, fileOf('a.txt', 'một hai'));
    const again = await library.addDocument(id, fileOf('a.txt', 'một hai'));
    assert.deepEqual([again.same, again.documentId], [true, first.documentId]);
    const changed = await library.addDocument(id, fileOf('a.txt', 'một hai ba'));
    assert.deepEqual([changed.same, changed.thesis.documents.length], [false, 2]);
  });
  it('file rỗng, quá lớn hoặc không tên thì báo', async () => {
    await assert.rejects(library.addDocument(id, fileOf('a.txt', '')), /rỗng/);
    await assert.rejects(library.addDocument(id, { name: 'to.pdf', size: 101 * 1024 * 1024 }), /lớn hơn 100 MB/);
    await assert.rejects(library.addDocument(id, fileOf('///', 'x')), /chưa có tên/);
  });
  it('xóa tài liệu thì vẫn hoàn tác được, mở app lần sau mới dọn file', async () => {
    const { documentId } = await library.addDocument(id, fileOf('a.txt', 'một'));
    await library.act(id, 'document.remove', { documentId });
    assert.ok(await library.file(id, documentId));
    await library.tidyUp();
    await assert.rejects(library.file(id, documentId), /không còn trong trình duyệt/);
  });
  it('tên file lạ được dọn, giữ dấu tiếng Việt và đuôi file', () => {
    assert.equal(safeName('  Báo   cáo<1>: "cuối".pdf '), 'Báo cáo 1 cuối .pdf');
    assert.equal(safeName(`${'a'.repeat(300)}.docx`).length, 120);
    assert.ok(safeName(`${'a'.repeat(300)}.docx`).endsWith('.docx'));
  });
  it('đếm chữ thì bỏ qua dấu câu đứng một mình', () => {
    assert.equal(countWords('một – hai, ba ... 4'), 4);
    assert.equal(countWords(null), 0);
  });
});

describe('bản sao mang sang máy khác', () => {
  it('mang đủ đề tài, file, phần chữ và cài đặt, nhưng không có khóa AI', async () => {
    const { id } = await library.createSample();
    const { documentId } = await library.addDocument(id, fileOf('Ảnh có dấu.png', new Uint8Array([1, 2, 3, 250])));
    await library.settings.change({ voice: 'khia' });
    const blob = await library.pack();
    assert.equal((await library.settings.read()).savedOn, dayOf());

    const other = createLibrary(memoryShelf(), { readText });
    const { backup, clashes } = await other.inspectBackup(blob);
    assert.deepEqual(clashes, []);
    assert.equal(await other.bringIn(backup), id);
    assert.deepEqual(await other.open(id), await library.open(id));
    assert.deepEqual([...new Uint8Array(await (await other.file(id, documentId)).arrayBuffer())], [1, 2, 3, 250]);
    const [first] = (await library.open(id)).documents;
    assert.equal(await other.text(id, first.id), await library.text(id, first.id));
    assert.equal((await other.settings.read()).voice, 'khia');
  });
  it('trùng đề tài thì báo trước, mở rồi vẫn hoàn tác được', async () => {
    const { id, blocks } = await library.create(NEW);
    const blob = await library.pack();
    await library.act(id, 'block.proof', { blockId: blocks[0].id, proof: 'viết sau khi lưu bản sao' });
    const { backup, clashes } = await library.inspectBackup(blob);
    assert.deepEqual(clashes, [{ id, title: 'Đề tài thử' }]);
    await library.bringIn(backup);
    assert.equal((await library.open(id)).blocks[0].proof, '');
    assert.equal((await library.undo(id)).blocks[0].proof, 'viết sau khi lưu bản sao');
  });
  it('đề tài bị sửa hỏng thì từ chối, không đưa vào', async () => {
    const thesis = await library.create(NEW);
    for (const spoil of [{ blocks: [{ id: 'x' }] }, { id: '../../x' }, { dates: {} }, { documents: 'x' }]) {
      const list = { app: 'thap-khoa-luan', version: 1, theses: [{ ...thesis, ...spoil }] };
      await assert.rejects(library.inspectBackup(new Blob([makeZip({ 'thap-khoa-luan.json': JSON.stringify(list) })])), /không phải bản sao/, JSON.stringify(spoil));
    }
  });
  it('file lạ thì từ chối bằng câu dễ hiểu', async () => {
    for (const blob of [new Blob(['xin chào']), new Blob([makeDocx(['một file Word'])]), new Blob([])]) {
      await assert.rejects(library.inspectBackup(blob), /không phải bản sao của Tháp Khóa Luận/);
    }
  });
});

describe('cài đặt', () => {
  it('chỉ nhận giá trị đúng, bỏ qua tên lạ', async () => {
    assert.equal((await library.settings.change({ remindAfter: '5', la: 1 })).remindAfter, 5);
    assert.equal((await library.settings.read()).la, undefined);
    await assert.rejects(library.settings.change({ voice: 'constructor' }), /Chưa có giọng/);
    await assert.rejects(library.settings.change({ remindAt: '25:00' }), /Giờ nhắc/);
    await assert.rejects(library.settings.change({ remindAfter: 0 }), /từ 1 tới 14/);
  });
});

describe('file lịch nhắc', () => {
  const calendar = calendarFile({ id: 'kl-1', today: '2026-12-25', until: '2027-06-01', at: '23:50', link: 'https://example.github.io/thap-khoa-luan/' });
  it('nhắc mỗi ngày từ mai tới ngày nộp', () => {
    assert.match(calendar, /DTSTART:20261226T235000\r\n/);
    assert.match(calendar, /RRULE:FREQ=DAILY;UNTIL=20270601T235900\r\n/);
    assert.match(calendar, /DTEND:20261226T235900\r\n/, 'không tràn sang ngày hôm sau');
  });
  it('đúng khuôn: mở đóng đủ cặp, không dòng nào quá 75 byte', () => {
    const rows = calendar.split('\r\n');
    assert.ok(rows.every((row) => Buffer.byteLength(row) <= 75));
    for (const part of ['VCALENDAR', 'VEVENT', 'VALARM']) assert.ok(rows.includes(`BEGIN:${part}`) && rows.includes(`END:${part}`));
  });
});
