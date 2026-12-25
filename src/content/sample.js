/** Đề tài ví dụ để xem thử app: bốn tuần có làm, rồi bảy ngày gần đây bỏ trống. */
import { newId, newTask, newThesis } from '../core/create.js';
import { addDays } from '../core/dates.js';

const OUTLINE = `ĐỀ CƯƠNG KHÓA LUẬN (ví dụ)
Tên đề tài: Phát hiện tin tuyển dụng lừa đảo nhắm vào sinh viên

1. Lý do chọn đề tài
Nhiều sinh viên tìm việc làm thêm trên mạng xã hội gặp tin tuyển dụng yêu cầu đóng tiền cọc, gửi ảnh căn cước hoặc làm nhiệm vụ rồi chuyển khoản. Các bộ lọc hiện có phần lớn học từ tin tiếng Anh, chưa quen cách viết của tin tiếng Việt.

2. Mục tiêu
Xây dựng một mô hình phân loại tin tuyển dụng tiếng Việt thành hai nhóm, đáng tin và đáng ngờ, kèm lý do dễ hiểu để người đọc tự quyết định.

3. Dữ liệu
Thu khoảng 3.000 tin tuyển dụng công khai. Ba người gán nhãn độc lập theo cùng một bản hướng dẫn, chỗ nào lệch thì họp lại chốt. Chia dữ liệu theo thời gian đăng để tránh học thuộc tin trùng.

4. Phương pháp
Bắt đầu bằng cách đơn giản là đếm từ khóa để làm mốc so sánh. Sau đó huấn luyện mô hình học sâu có sẵn cho tiếng Việt. Báo cáo precision, recall và F1 của riêng nhóm tin đáng ngờ.

5. Đánh giá với người dùng
Mời 30 sinh viên đang tìm việc dùng thử. Đo tỉ lệ nhận ra tin đáng ngờ trước và sau khi có công cụ, kèm phiếu hỏi về mức dễ hiểu của lời giải thích.

6. Kết quả dự kiến
Mô hình bắt được phần lớn tin đáng ngờ với ít báo nhầm. Người dùng thấy lời giải thích có ích.

7. Giới hạn
Kẻ lừa đảo có thể đổi cách viết. Mô hình cần được cập nhật định kỳ.
`;

const GUIDE = `HƯỚNG DẪN GÁN NHÃN (ví dụ)

Đáng ngờ khi có ít nhất một dấu hiệu:
- Đòi đóng tiền cọc, phí hồ sơ, phí đồng phục trước khi nhận việc.
- Đòi ảnh căn cước hoặc tài khoản ngân hàng ngay từ tin đầu.
- Lương cao bất thường mà không nói rõ công việc.
- Không có tên công ty hoặc địa chỉ kiểm tra được.

Khi phân vân: ghi chữ "?" và để lại lý do, cả nhóm bàn vào thứ sáu.
Mỗi người gán riêng, không xem nhãn của người khác.
`;

const MACHINE = `BIÊN BẢN CHẠY THỬ (ví dụ)

Máy: phòng thực hành của khoa.
Việc: huấn luyện bản nhỏ trên 500 tin.
Kết quả: mất 40 phút, không bị tràn bộ nhớ.
Kết luận: đủ để chạy bản đầy đủ qua đêm.
`;

const done = (text) => newTask(text, true);

const BLOCKS = [
  { id: 'sources', kind: 'idea', name: 'Trích dẫn có thật', sessions: 3, percent: 100, why: 'Phần tổng quan đứng trên khối này.', proof: '18 nguồn, tra được cả 18.' },
  { id: 'posts', kind: 'data', name: '3.000 tin tuyển dụng', sessions: 8, percent: 100, why: 'Không có tin thật thì không có gì để dạy máy.', proof: 'Đã thu 3.000 tin, có ghi nguồn và ngày đăng.' },
  { id: 'labels', kind: 'data', name: 'Ba người gán nhãn', sessions: 9, why: 'Nhãn sai thì mọi con số phía trên đều sai.', tasks: [done('Viết hướng dẫn gán nhãn'), done('Gán 1.200 tin đầu'), 'Gán nốt 1.800 tin', 'Họp chốt các tin lệch nhau', 'Tính độ đồng thuận'] },
  { id: 'machine', kind: 'system', name: 'Máy đủ mạnh', sessions: 1, percent: 100, why: 'Không chạy nổi mô hình thì dừng ở ý tưởng.' },
  { id: 'users', kind: 'people', name: '30 người dùng thử', sessions: 5, why: 'Không ai dùng thử thì không nói được là có ích.', tasks: ['Viết lời mời', 'Hẹn lịch 30 người', 'Chuẩn bị phòng'] },
  { id: 'reading', kind: 'idea', name: 'Đọc nghiên cứu trước', needs: ['sources'], sessions: 6, percent: 100, why: 'Cho biết người ta đã làm tới đâu.', proof: 'Tóm tắt 18 bài, đã gửi giảng viên hướng dẫn.' },
  { id: 'baseline', kind: 'method', name: 'Cách đơn giản để so', needs: ['posts', 'labels'], sessions: 3, why: 'Cho biết mô hình của bạn hơn được bao nhiêu.', tasks: ['Đếm từ khóa làm mốc', 'Ghi lại kết quả'] },
  { id: 'model', kind: 'method', name: 'Mô hình chính', needs: ['labels', 'machine'], sessions: 11, percent: 30, why: 'Phần kỹ thuật của khóa luận.' },
  { id: 'form', kind: 'measure', name: 'Phiếu hỏi', needs: ['users'], sessions: 3, why: 'Biến cảm nhận của người dùng thành số đo.', tasks: ['Soạn phiếu', 'Hỏi thử ba người'] },
  { id: 'gap', kind: 'idea', name: 'Chỗ chưa ai làm', needs: ['reading'], sessions: 2, percent: 100, why: 'Lý do đề tài này đáng làm.', proof: 'Ba bài gần nhất đều dùng tin tiếng Anh.' },
  { id: 'score', kind: 'result', name: 'Bắt đúng 9 trên 10 tin lừa đảo', needs: ['baseline', 'model'], sessions: 8, why: 'Kết quả chính của khóa luận. Mới là mục tiêu, chưa có số đo.' },
  { id: 'useful', kind: 'result', name: 'Người dùng thấy có ích', needs: ['form'], sessions: 4, why: 'Kết quả thứ hai.' },
  { id: 'better', kind: 'claim', name: 'Cách này tốt hơn cách cũ', needs: ['gap', 'score'], sessions: 4, why: 'Kết luận thứ nhất.' },
  { id: 'real', kind: 'claim', name: 'Sinh viên dùng được ngoài đời', needs: ['score', 'useful'], sessions: 4, why: 'Kết luận thứ hai.' },
];

/** Cách hôm nay mấy ngày, làm mấy phút, làm gì. */
const DIARY = [
  [24, 75, 'Thu 800 tin đầu tiên', 'posts'],
  [23, 125, 'Thu thêm tin và lọc trùng', 'posts'],
  [22, 50, 'Đọc hai bài về lọc tin lừa đảo', 'reading'],
  [20, 100, 'Thu đủ 3.000 tin', 'posts'],
  [19, 150, 'Tóm tắt các bài đã đọc', 'reading'],
  [17, 75, 'Viết hướng dẫn gán nhãn', 'labels'],
  [16, 175, 'Gán 700 tin cùng hai bạn', 'labels'],
  [15, 100, 'Gán thêm 500 tin', 'labels'],
  [13, 125, 'Dựng bản đầu của mô hình', 'model'],
  [12, 50, 'Chạy thử trên máy của khoa', 'machine'],
  [10, 75, 'Sửa lỗi đọc dữ liệu', 'model'],
  [9, 25, 'Kiểm tra lại danh sách nguồn', 'sources'],
  [7, 50, 'Viết nháp chương 1', 'gap'],
];

export function sampleThesis(today) {
  const thesis = newThesis({
    title: 'Ví dụ: phát hiện tin tuyển dụng lừa đảo nhắm vào sinh viên',
    today: addDays(today, -40),
    dates: { proposal: addDays(today, 21), submit: addDays(today, 158), defense: addDays(today, 172) },
    daysPerWeek: 4,
    blocks: BLOCKS.map((block) => ({
      why: '', needs: [], percent: 0, proof: '', ...block,
      tasks: (block.tasks ?? []).map((task) => (typeof task === 'string' ? newTask(task) : { ...task, id: newId() })),
    })),
  });
  thesis.log = DIARY.map(([ago, minutes, text, blockId]) => ({ id: newId(), day: addDays(today, -ago), minutes, text, blockId, source: 'manual' }));
  return thesis;
}

/**
 * Bản đọc soạn sẵn cho đề tài ví dụ, viết đúng dạng AI trả về, để xem thử được cả khi chưa nối AI.
 * b3 là khối thứ ba trong BLOCKS, t1 là việc đầu tiên tính từ khối đầu.
 */
export const SAMPLE_READING = {
  about: 'Đề cương, hướng dẫn gán nhãn và biên bản chạy thử của đề tài ví dụ.',
  verdict: 'Hướng dẫn gán nhãn của em rõ. Nhưng chưa ai đo ba người gán có giống nhau không, cô sẽ hỏi chỗ đó đầu tiên.',
  blocks: [
    { id: 'b3', tasks: [
      { id: 't1', done: true, quote: 'Đòi đóng tiền cọc, phí hồ sơ, phí đồng phục trước khi nhận việc' },
      { id: 't4', done: false, note: 'Hướng dẫn có hẹn bàn vào thứ sáu, chưa thấy biên bản buổi nào.' },
      { id: 't5', done: false, note: 'Chưa có con số nào cho biết ba người gán giống nhau tới đâu.' },
    ] },
    { id: 'b5', tasks: [{ id: 't6', done: false, note: 'Đề cương nói mời 30 sinh viên, chưa có danh sách.' }] },
    { id: 'b9', tasks: [{ id: 't11', done: false, note: 'Mới nói sẽ hỏi về mức dễ hiểu, chưa có câu hỏi nào.' }] },
  ],
};

/** Tài liệu đi kèm đề tài ví dụ. */
export const sampleFiles = (today) => [
  { name: 'Đề cương (ví dụ).md', text: OUTLINE, blockIds: [], addedOn: addDays(today, -24) },
  { name: 'Hướng dẫn gán nhãn (ví dụ).md', text: GUIDE, blockIds: ['labels'], addedOn: addDays(today, -17) },
  { name: 'Biên bản chạy thử (ví dụ).txt', text: MACHINE, blockIds: ['machine'], addedOn: addDays(today, -12) },
];
