import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readGit } from '../src/readers/folder/git.js';
import { readWriting } from '../src/readers/folder/writing.js';
import { readText } from '../src/readers/text.js';
import { TODAY, makeDocx, makePdf, makeZip } from './helpers.js';

const bufferOf = (bytes) => new Uint8Array(typeof bytes === 'string' ? Buffer.from(bytes) : bytes).buffer;
const read = (name, bytes) => readText(name, bufferOf(bytes));

/** Thư mục giả, cùng cách dùng với thư mục mà trình duyệt đưa cho app. */
const folder = (name, inside) => ({
  kind: 'directory',
  name,
  async *entries() {
    for (const item of inside) yield [item.name, item];
  },
  async getDirectoryHandle(wanted) {
    return inside.find((item) => item.kind === 'directory' && item.name === wanted) ?? Promise.reject(new Error('NotFoundError'));
  },
  async getFileHandle(wanted) {
    return inside.find((item) => item.kind === 'file' && item.name === wanted) ?? Promise.reject(new Error('NotFoundError'));
  },
});
const file = (name, text, day = TODAY) => ({ kind: 'file', name, getFile: async () => new File([text], name, { lastModified: Date.parse(`${day}T10:00:00`) }) });

describe('đọc chữ trong tài liệu', () => {
  it('Word: giữ đoạn, đổi mã đặc biệt, bỏ chữ đã xóa và mã mục lục', async () => {
    assert.equal(await read('a.docx', makeDocx(['Chương 1. Mở đầu', 'Số liệu &amp; hình &#7845;y'])), 'Chương 1. Mở đầu\nSố liệu & hình ấy');
    const body = '<w:p><w:r><w:instrText>TOC \\o</w:instrText><w:delText xml:space="preserve">cũ</w:delText><w:t>mới</w:t><w:tab/><w:t>tinh</w:t><w:br/><w:t>dòng hai</w:t></w:r></w:p>';
    assert.equal(await read('b.docx', makeZip({ 'word/document.xml': body })), 'mới tinh\ndòng hai');
  });
  it('PowerPoint: đúng thứ tự trang, trang 10 đứng sau trang 2', async () => {
    const slide = (text) => `<p:sld><a:p><a:r><a:t>${text}</a:t></a:r></a:p></p:sld>`;
    const text = await read('a.pptx', makeZip({ 'ppt/slides/slide10.xml': slide('mười'), 'ppt/slides/slide2.xml': slide('hai'), 'ppt/slides/slide1.xml': slide('một') }));
    assert.equal(text, 'một\fhai\fmười');
  });
  it('Excel: mỗi hàng một dòng, lấy đúng chữ dùng chung', async () => {
    const sheet = '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>1</v></c><c r="B1" t="s"><v>0</v></c></row><row r="2"><c r="A2" t="inlineStr"><is><t>Trực tiếp</t></is></c><c r="B2"/><c r="C2"><v>0.412</v></c></row></sheetData></worksheet>';
    const text = await read('a.xlsx', makeZip({ 'xl/sharedStrings.xml': '<sst><si><t>Recall</t></si><si><r><t>Mô </t></r><r><t>hình</t></r></si></sst>', 'xl/worksheets/sheet1.xml': sheet }));
    assert.equal(text, 'Mô hình | Recall\nTrực tiếp | | 0.412');
  });
  it('PDF: giữ ranh giới giữa các trang', async () => {
    assert.equal(await read('a.pdf', makePdf(['Page one says hello', 'Page two says bye'])), 'Page one says hello\fPage two says bye');
  });
  it('văn bản thường: gộp khoảng trắng thừa, chuẩn hóa dấu tiếng Việt', async () => {
    assert.equal(await read('a.md', 'a  b\r\n\r\n\r\n\r\nc'), 'a b\n\nc');
    assert.equal(await read('a.txt', 'tiếng Việt'.normalize('NFD')), 'tiếng Việt'.normalize('NFC'));
  });
  it('ảnh, file lạ, file hỏng hoặc trống thì trả về null chứ không báo lỗi', async (test) => {
    test.mock.method(console, 'warn', () => {});
    for (const name of ['anh.png', 'nen.rar', 'khong-duoi', 'constructor', '.toString']) assert.equal(await read(name, 'abc'), null, name);
    for (const name of ['hong.docx', 'hong.pptx', 'hong.xlsx', 'hong.pdf']) assert.equal(await read(name, 'không phải zip'), null, name);
    assert.equal(await read('trong.txt', '  \n '), null);
  });
});

describe('đọc dấu vết trong thư mục', () => {
  const seconds = (day, hour = 9) => Math.floor(Date.parse(`${day}T${String(hour).padStart(2, '0')}:00:00`) / 1000);
  const row = (day, text, kind = 'commit') => `${'0'.repeat(40)} ${'1'.repeat(40)} Tên Tôi <toi@example.com> ${seconds(day)} +0700\t${kind}: ${text}`;
  const project = (rows) => folder('KhoaLuan', [folder('.git', [folder('logs', [file('HEAD', `${rows.join('\n')}\n`)])])]);

  it('đếm commit theo ngày, bỏ qua việc khác và ngày quá xa', async () => {
    const git = await readGit(project([row('2026-09-01', 'xưa rồi'), row('2026-12-20', 'Thêm bảng', 'commit (initial)'), row('2026-12-22', 'main', 'checkout'), row('2026-12-24', 'Sửa một'), row('2026-12-24', 'Sửa hai')]), TODAY, 60);
    assert.deepEqual([git.days, git.last], [2, '2026-12-24']);
    assert.deepEqual(git.traces.map(({ day, text, units }) => [day, text, units]), [['2026-12-20', 'Commit: Thêm bảng', 1], ['2026-12-24', '2 commit, gần nhất: Sửa hai', 2]]);
  });
  it('thư mục không dùng Git thì trả về null', async () => {
    assert.equal(await readGit(folder('KhoaLuan', []), TODAY, 60), null);
  });
  it('theo dõi số chữ thêm được giữa hai lần xem', async () => {
    const at = (text, day) => folder('KhoaLuan', [file('chuong1.md', text, day), folder('node_modules', [file('doc.md', 'bỏ qua')]), folder('hinh', [file('ghi-chu.tex', 'ba chữ đây')]), file('~$tam.docx', 'x')]);
    const first = await readWriting(at('một hai ba', '2026-12-20'));
    assert.deepEqual([first.result.count, first.result.words, first.result.last], [2, 6, TODAY]);
    const second = await readWriting(at('một hai ba bốn năm', '2026-12-24'), first.seen);
    assert.deepEqual(second.result.traces.map(({ day, text }) => [day, text]), [['2026-12-20', 'Có sửa chuong1.md'], [TODAY, 'Có sửa ghi-chu.tex'], ['2026-12-24', 'chuong1.md: +2 chữ']]);
    const third = await readWriting(at('một hai ba bốn năm', '2026-12-24'), second.seen);
    assert.equal(third.result.traces.length, 3, 'không đổi gì thì không ghi thêm');
  });
});
