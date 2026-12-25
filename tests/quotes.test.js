import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PAGE_BREAK, findQuote, indexText, numbersMatch } from '../src/core/quotes.js';

const PAGES = [
  'MỤC LỤC\nChương 1. Mở đầu 1\nChương 2. Dữ liệu 7',
  'Chương 2. Dữ liệu\nNhóm thu thập 12.480 lượt ghé thăm từ 312 người dùng trong hai năm.\nSau khi lọc còn 9.036 lượt.',
  'Chương 3. Kết quả\nMô hình đạt Recall@10 là 0,412, cao hơn 0,287 của cách đếm độ phổ biến. Kết quả này lặp lại được với ba hạt giống khác nhau.',
];
const index = indexText(PAGES.join(PAGE_BREAK));

describe('dò câu trích', () => {
  it('thấy câu chép nguyên văn và nói đúng số trang', () => {
    assert.deepEqual(findQuote('Nhóm thu thập 12.480 lượt ghé thăm từ 312 người dùng', index), { page: 2 });
    assert.deepEqual(findQuote('Kết quả này lặp lại được với ba hạt giống', index), { page: 3 });
  });
  it('bỏ qua chữ hoa, dấu câu, chỗ ngắt dòng và dấu cách rơi giữa chữ', () => {
    assert.deepEqual(findQuote('từ 312 NGƯỜI DÙNG trong hai năm; sau khi lọc, còn 9.036 lượt', index), { page: 2 });
    const split = indexText('Nhóm thu th ập dữ li ệu công khai t ừ trang du l ịch');
    assert.deepEqual(findQuote('Nhóm thu thập dữ liệu công khai từ trang du lịch', split), { page: null });
  });
  it('vẫn nhận ra khi AI chép sai một hai chữ', () => {
    assert.deepEqual(findQuote('Mô hình đạt Recall@10 là 0,412 và cao hơn 0,287 của cách đếm độ phổ biến', index), { page: 3 });
  });
  it('chép sai con số thì không tính, dù các chữ khác đều đúng', () => {
    assert.equal(findQuote('Mô hình đạt Recall@10 là 0,512 và cao hơn 0,287 của cách đếm độ phổ biến', index), null);
  });
  it('nhận ra câu vắt qua hai trang', () => {
    const two = indexText(`Phần cuối trang nói rằng mô hình được huấn luyện trong${PAGE_BREAK}tám giờ trên một máy chủ có sẵn của khoa`);
    assert.deepEqual(findQuote('mô hình được huấn luyện trong tám giờ trên một máy chủ', two), { page: 1 });
  });
  it('không nhận câu AI tự nghĩ ra, dù cùng đề tài', () => {
    assert.equal(findQuote('Ba chuyên gia du lịch đã chấm thử năm mươi gợi ý và đồng ý với phần lớn', index), null);
    assert.equal(findQuote('Mô hình đạt Recall@20 là 0,655 trên tập dữ liệu Đà Nẵng', index), null);
  });
  it('câu quá ngắn hoặc bỏ trống thì không tính', () => {
    for (const quote of ['Dữ liệu', '', null, undefined, 42]) assert.equal(findQuote(quote, index), null);
  });
  it('tài liệu một trang thì không bịa số trang', () => {
    assert.deepEqual(findQuote('đủ để chạy bản đầy đủ qua đêm', indexText('Kết luận: đủ để chạy bản đầy đủ qua đêm.')), { page: null });
  });
  it('dò 200 câu trong tài liệu 300 trang mất chưa tới hai giây', () => {
    const long = indexText(Array.from({ length: 300 }, (_, i) => `Trang ${i} ${'nội dung của một trang viết khá dài '.repeat(45)} mốc số ${i} của bản thảo này`).join(PAGE_BREAK));
    const from = performance.now();
    for (let i = 0; i < 200; i++) findQuote(`nội dung của một trang nào đó không có thật ở bản thảo số ${i}`, long);
    assert.ok(performance.now() - from < 2000);
  });
});

describe('con số trong bằng chứng', () => {
  it('phải có thật trong tài liệu', () => {
    const text = PAGES.join('\n');
    assert.equal(numbersMatch('Recall@10 đạt 0,412', text), true);
    assert.equal(numbersMatch('Recall@10 đạt 0,512', text), false);
    assert.equal(numbersMatch('Có bảng so sánh', text), true);
  });
});
